import express from "express";
import cors from "cors";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = process.env.DC_DB || path.join(__dirname, "domcontrol.db");
const PORT = Number(process.env.PORT || 8787);
const SECRET_PATH = path.join(__dirname, "secret.txt");
if (!fs.existsSync(SECRET_PATH)) {
  fs.writeFileSync(SECRET_PATH, crypto.randomBytes(48).toString("hex"));
}
const SECRET = process.env.DC_SECRET || fs.readFileSync(SECRET_PATH, "utf8").trim();

const db = new DatabaseSync(DB_PATH);
db.exec(`
PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  first_name TEXT NOT NULL DEFAULT '',
  last_name TEXT NOT NULL DEFAULT '',
  phone TEXT DEFAULT '',
  role TEXT NOT NULL DEFAULT 'resident',
  complex_id TEXT,
  apartment TEXT,
  position TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS requests (
  id TEXT PRIMARY KEY,
  number TEXT,
  resident_id TEXT,
  resident_name TEXT NOT NULL,
  resident_phone TEXT DEFAULT '',
  complex_id TEXT,
  apartment TEXT DEFAULT '',
  address TEXT DEFAULT '',
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  priority TEXT NOT NULL DEFAULT 'medium',
  status TEXT NOT NULL DEFAULT 'new',
  assignee_id TEXT,
  assignee_name TEXT DEFAULT '',
  due_at TEXT DEFAULT '',
  photos TEXT DEFAULT '[]',
  comments TEXT DEFAULT '[]',
  history TEXT DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS bills (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  complex_id TEXT,
  apartment TEXT DEFAULT '',
  resident_name TEXT DEFAULT '',
  period TEXT NOT NULL,
  period_key TEXT NOT NULL,
  amount REAL NOT NULL,
  paid INTEGER NOT NULL DEFAULT 0,
  paid_date TEXT,
  method TEXT,
  services TEXT DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  apartment TEXT DEFAULT '',
  resident TEXT DEFAULT '',
  complex_id TEXT,
  type TEXT NOT NULL DEFAULT 'payment',
  amount REAL NOT NULL,
  date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'paid',
  period TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS meters (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  period TEXT NOT NULL,
  cold REAL,
  hot REAL,
  power REAL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(user_id, period)
);
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  title TEXT NOT NULL,
  text TEXT DEFAULT '',
  kind TEXT DEFAULT 'info',
  read INTEGER NOT NULL DEFAULT 0,
  target TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS feedback (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  author_name TEXT DEFAULT '',
  contact TEXT DEFAULT '',
  kind TEXT DEFAULT 'other',
  text TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`);

const hash = (password, salt) => crypto.scryptSync(password, salt, 64).toString("hex");
const tokenFor = (user) => {
  const body = Buffer.from(JSON.stringify({ id: user.id, exp: Date.now() + 1000 * 60 * 60 * 24 * 30 })).toString("base64url");
  const sig = crypto.createHmac("sha256", SECRET).update(body).digest("base64url");
  return `${body}.${sig}`;
};
const verifyToken = (token) => {
  if (!token || !token.includes(".")) return null;
  const [body, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", SECRET).update(body).digest("base64url");
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString());
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload.id;
  } catch {
    return null;
  }
};

function seed() {
  const count = db.prepare("SELECT COUNT(*) AS n FROM users").get().n;
  if (count > 0) return;
  const accounts = [
    ["u-admin", "admin@domcontrol.kz", "admin1234", "Никита", "Волков", "+7 701 000 00 01", "superadmin", null, null, "Администратор платформы"],
    ["u-director", "director@domcontrol.kz", "demo1234", "Айдана", "Сеитова", "+7 701 000 00 02", "director", null, null, "Руководитель УК"],
    ["u-manager", "manager@domcontrol.kz", "demo1234", "Саян", "Абдрахманов", "+7 701 000 00 03", "manager", "comfort", null, "Управляющий ЖК «Триумф Астаны»"],
    ["u-dispatcher", "dispatcher@domcontrol.kz", "demo1234", "Алина", "Касенова", "+7 701 000 00 04", "dispatcher", "comfort", null, "Диспетчер"],
    ["u-accountant", "accountant@domcontrol.kz", "demo1234", "Мадина", "Орлова", "+7 701 000 00 05", "accountant", "comfort", null, "Бухгалтер"],
    ["emp-1", "technician@domcontrol.kz", "demo1234", "Данияр", "Нуртаев", "+7 701 000 00 06", "technician", "comfort", null, "Сантехник · Триумф Астаны"],
    ["res-1", "resident@domcontrol.kz", "demo1234", "Айгерим", "Садыкова", "+7 707 123 45 67", "resident", "comfort", "24-115", "Житель · кв. 24-115"],
  ];
  const insertUser = db.prepare("INSERT INTO users (id,email,password_hash,salt,first_name,last_name,phone,role,complex_id,apartment,position) VALUES (?,?,?,?,?,?,?,?,?,?,?)");
  for (const [id, email, password, first, last, phone, role, complex, apt, position] of accounts) {
    const salt = crypto.randomBytes(16).toString("hex");
    insertUser.run(id, email, hash(password, salt), salt, first, last, phone, role, complex, apt, position);
  }

  const now = new Date();
  const months = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];
  const services = (total) => {
    const parts = [
      ["maintenance", "Содержание и ремонт", "Уборка, охрана, текущий ремонт дома", 0.34],
      ["heating", "Отопление", "Тепло в квартире и подъезде", 0.27],
      ["cold", "Холодная вода", "По счётчику или нормативу", 0.13],
      ["hot", "Горячая вода", "Подогрев и подача воды", 0.1],
      ["power", "Электроэнергия", "Свет в квартире и на ОДН", 0.1],
      ["garbage", "Вывоз мусора", "Твёрдые коммунальные отходы", 0.06],
    ];
    const rows = parts.map(([id, name, hint, share]) => ({ id, name, hint, amount: Math.round((total * share) / 10) * 10 }));
    const diff = total - rows.reduce((s, r) => s + r.amount, 0);
    rows[rows.length - 1].amount += diff;
    return rows;
  };
  const insertBill = db.prepare("INSERT INTO bills (id,user_id,complex_id,apartment,resident_name,period,period_key,amount,paid,paid_date,method,services) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)");
  const amounts = [42650, 42410, 42170];
  for (let offset = 0; offset < 3; offset++) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const amount = amounts[offset];
    insertBill.run(
      `СЧ-24-115-${key}`, "res-1", "comfort", "24-115", "Айгерим Садыкова",
      `${months[date.getMonth()]} ${date.getFullYear()}`, key, amount,
      offset === 0 ? 0 : 1,
      offset === 0 ? null : new Date(date.getFullYear(), date.getMonth(), 10).toLocaleDateString("ru-RU"),
      offset === 0 ? null : "Банковская карта",
      JSON.stringify(services(amount))
    );
  }

  const reqs = [
    ["DC-2481", "res-1", "Айгерим Садыкова", "+7 707 123 45 67", "comfort", "24-115", "пр. Кабанбай батыра, 11", "Сантехника", "Протечка под раковиной", "При использовании воды под раковиной появилась протечка. Вода скапливается на полу.", "critical", "new", "emp-1", "Данияр Нуртаев", "Сегодня, 12:00", '["photo-1","photo-2"]', '[{"id":"h1","date":"09:42","user":"Айгерим Садыкова","action":"Заявка создана через мобильное приложение"}]'],
    ["DC-2480", "u-2", "Марат Алимов", "+7 701 667 10 20", "north", "52", "ул. Сыганак, 12", "Электрика", "Не работает свет в коридоре", "Освещение на этаже не включается.", "high", "inProgress", "emp-2", "Арман Ибраев", "Сегодня, 16:00", "[]", '[{"id":"h2","date":"09:25","user":"Айдана Сеитова","action":"Назначен Арман Ибраев"}]'],
    ["DC-2479", "u-3", "Дана Жумабаева", "+7 775 450 21 09", "altyn", "107", "пр. Туран, 46", "Лифты", "Посторонний шум при движении", "Лифт издаёт сильный шум между 5 и 6 этажами.", "high", "assigned", null, "ТОО «LiftPro»", "Сегодня, 18:00", '["photo-3"]', "[]"],
    ["DC-2478", "u-4", "Ерлан Омаров", "+7 777 510 23 81", "city", "31", "ул. Алматы, 8", "Отопление", "Низкая температура батарей", "Батареи едва тёплые второй день.", "medium", "waitingMaterials", "emp-3", "Руслан Касымов", "14 фев, 12:00", "[]", "[]"],
  ];
  const insertReq = db.prepare("INSERT INTO requests (id,resident_id,resident_name,resident_phone,complex_id,apartment,address,category,title,description,priority,status,assignee_id,assignee_name,due_at,photos,history) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)");
  for (const r of reqs) insertReq.run(...r);

  const insertNotif = db.prepare("INSERT INTO notifications (id,user_id,title,text,kind,read,target) VALUES (?,?,?,?,?,?,?)");
  insertNotif.run("n1", "res-1", "Новая заявка", "DC-2481 · Триумф Астаны, кв. 24-115", "request", 0, "requests");
  insertNotif.run("n2", "res-1", "Платёж принят", "Квартира 24-115 · 42 650 ₸", "payment", 0, "finance");
  insertNotif.run("n3", "res-1", "Новое объявление", "Плановое отключение воды 15 февраля", "announcement", 1, "announcements");

  const insertPay = db.prepare("INSERT INTO payments (id,user_id,apartment,resident,complex_id,type,amount,date,status,period) VALUES (?,?,?,?,?,?,?,?,?,?)");
  insertPay.run("TX-10421", "res-1", "24-115", "Айгерим Садыкова", "comfort", "payment", 42650, new Date().toLocaleDateString("ru-RU"), "paid", `${months[now.getMonth()]} ${now.getFullYear()}`);
}
seed();

const app = express();
app.use(cors({ origin: true, credentials: false }));
app.use(express.json({ limit: "12mb" }));
app.disable("x-powered-by");

const sseClients = new Set();
function broadcast() {
  for (const res of sseClients) {
    try {
      res.write(`event: change\ndata: ${Date.now()}\n\n`);
    } catch {
      sseClients.delete(res);
    }
  }
}

function auth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : req.query.token;
  const userId = verifyToken(token);
  if (!userId) return res.status(401).json({ error: "Требуется вход" });
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(userId);
  if (!user) return res.status(401).json({ error: "Пользователь не найден" });
  req.user = user;
  next();
}

const publicUser = (u) => ({
  id: u.id, email: u.email, firstName: u.first_name, lastName: u.last_name,
  phone: u.phone, role: u.role, complexId: u.complex_id ?? undefined,
  apartment: u.apartment ?? undefined, position: u.position,
});

const parseJson = (value, fallback) => {
  try { return JSON.parse(value ?? ""); } catch { return fallback; }
};

function requestDto(row) {
  return {
    id: row.id, createdAt: row.created_at, complexId: row.complex_id, address: row.address,
    apartment: row.apartment, residentId: row.resident_id, residentName: row.resident_name,
    residentPhone: row.resident_phone, category: row.category, title: row.title,
    description: row.description, priority: row.priority, assigneeId: row.assignee_id ?? undefined,
    assigneeName: row.assignee_name, status: row.status, dueAt: row.due_at,
    photos: parseJson(row.photos, []), comments: parseJson(row.comments, []),
    history: parseJson(row.history, []),
  };
}
const billDto = (row) => ({
  id: row.id, resident: row.resident_name, apartment: row.apartment, complexId: row.complex_id,
  period: row.period, periodKey: row.period_key, amount: row.amount, paid: !!row.paid,
  paidDate: row.paid_date ?? undefined, method: row.method ?? undefined,
  services: parseJson(row.services, []),
});
const paymentDto = (row) => ({
  id: row.id, apartmentId: row.apartment, resident: row.resident, complexId: row.complex_id,
  type: row.type, amount: row.amount, date: row.date, status: row.status, period: row.period,
});
const meterDto = (row) => ({
  id: row.id, month: row.period, cold: row.cold, hot: row.hot, power: row.power, created_at: row.created_at,
});
const notificationDto = (row) => ({
  id: row.id, type: row.kind, title: row.title, text: row.text, date: row.created_at,
  read: !!row.read, target: row.target ?? undefined,
});

function scoped(user, table, residentColumn = "resident_id") {
  if (user.role === "resident") {
    return db.prepare(`SELECT * FROM ${table} WHERE ${residentColumn} = ? ORDER BY created_at DESC`).all(user.id);
  }
  if (user.complex_id) {
    return db.prepare(`SELECT * FROM ${table} WHERE complex_id = ? ORDER BY created_at DESC`).all(user.complex_id);
  }
  return db.prepare(`SELECT * FROM ${table} ORDER BY created_at DESC`).all();
}

function bootstrap(user) {
  let requests;
  if (user.role === "resident") {
    requests = db.prepare("SELECT * FROM requests WHERE resident_id = ? ORDER BY created_at DESC").all(user.id);
  } else if (user.complex_id) {
    requests = db.prepare("SELECT * FROM requests WHERE complex_id = ? ORDER BY created_at DESC").all(user.complex_id);
  } else {
    requests = db.prepare("SELECT * FROM requests ORDER BY created_at DESC").all();
  }
  let bills;
  if (user.role === "resident") {
    bills = db.prepare("SELECT * FROM bills WHERE user_id = ? ORDER BY period_key DESC").all(user.id);
  } else if (user.complex_id) {
    bills = db.prepare("SELECT * FROM bills WHERE complex_id = ? ORDER BY period_key DESC").all(user.complex_id);
  } else {
    bills = db.prepare("SELECT * FROM bills ORDER BY period_key DESC").all();
  }
  const payments = user.role === "resident"
    ? db.prepare("SELECT * FROM payments WHERE user_id = ? ORDER BY created_at DESC").all(user.id)
    : scoped(user, "payments", "user_id");
  const meters = user.role === "resident"
    ? db.prepare("SELECT * FROM meters WHERE user_id = ? ORDER BY period DESC").all(user.id)
    : [];
  const notifications = db.prepare("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC").all(user.id);
  return {
    user: publicUser(user),
    requests: requests.map(requestDto),
    bills: bills.map(billDto),
    payments: payments.map(paymentDto),
    meters: meters.map(meterDto),
    notifications: notifications.map(notificationDto),
  };
}

app.post("/api/auth/login", (req, res) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const password = String(req.body?.password ?? "");
  const user = db.prepare("SELECT * FROM users WHERE lower(email) = ?").get(email);
  if (!user || hash(password, user.salt) !== user.password_hash) {
    return res.status(401).json({ error: "Неверная почта или пароль" });
  }
  res.json({ token: tokenFor(user), user: publicUser(user) });
});

app.post("/api/auth/register", (req, res) => {
  const body = req.body ?? {};
  const email = String(body.email ?? "").trim().toLowerCase();
  if (!email || !body.password || String(body.password).length < 6) {
    return res.status(400).json({ error: "Заполните почту и пароль (минимум 6 символов)" });
  }
  if (db.prepare("SELECT id FROM users WHERE lower(email) = ?").get(email)) {
    return res.status(409).json({ error: "Аккаунт с такой почтой уже существует" });
  }
  const salt = crypto.randomBytes(16).toString("hex");
  const id = `res-${crypto.randomUUID()}`;
  db.prepare(`INSERT INTO users (id,email,password_hash,salt,first_name,last_name,phone,role,complex_id,apartment,position)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(
    id, email, hash(String(body.password), salt), salt,
    String(body.firstName ?? ""), String(body.lastName ?? ""), String(body.phone ?? ""),
    "resident", body.complexId ?? "comfort", body.apartment ?? "", `Житель · кв. ${body.apartment ?? ""}`
  );
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
  res.json({ token: tokenFor(user), user: publicUser(user) });
});

app.get("/api/me", auth, (req, res) => res.json({ user: publicUser(req.user) }));

app.post("/api/residents", auth, (req, res) => {
  if (req.user.role === "resident") return res.status(403).json({ error: "Нет доступа" });
  const body = req.body ?? {};
  const email = String(body.email ?? "").trim().toLowerCase();
  if (!email || !body.password) return res.status(400).json({ error: "Укажите почту и пароль" });
  if (db.prepare("SELECT id FROM users WHERE lower(email) = ?").get(email)) {
    return res.status(409).json({ error: "Аккаунт с такой почтой уже существует" });
  }
  const salt = crypto.randomBytes(16).toString("hex");
  const id = `res-${crypto.randomUUID()}`;
  db.prepare(`INSERT INTO users (id,email,password_hash,salt,first_name,last_name,phone,role,complex_id,apartment,position)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(
    id, email, hash(String(body.password), salt), salt,
    String(body.firstName ?? ""), String(body.lastName ?? ""), String(body.phone ?? ""),
    "resident", body.complexId ?? "comfort", body.apartment ?? "", `Житель · кв. ${body.apartment ?? ""}`
  );
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
  res.json({ user: publicUser(user) });
});

app.get("/api/bootstrap", auth, (req, res) => res.json(bootstrap(req.user)));

app.get("/api/events", (req, res) => {
  const userId = verifyToken(req.query.token);
  if (!userId) return res.status(401).end();
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();
  res.write(`event: ready\ndata: ok\n\n`);
  sseClients.add(res);
  const timer = setInterval(() => res.write(`: ping\n\n`), 25000);
  req.on("close", () => {
    clearInterval(timer);
    sseClients.delete(res);
  });
});

app.post("/api/requests", auth, (req, res) => {
  const body = req.body ?? {};
  const isStaff = req.user.role !== "resident";
  const id = `DC-${Date.now().toString().slice(-6)}`;
  const history = [{ id: crypto.randomUUID(), date: "Только что", user: isStaff ? req.user.first_name : `${req.user.first_name} ${req.user.last_name}`, action: "Заявка создана" }];
  db.prepare(`INSERT INTO requests
    (id,number,resident_id,resident_name,resident_phone,complex_id,apartment,address,category,title,description,priority,status,assignee_id,assignee_name,due_at,photos,comments,history)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
    id, id, body.residentId ?? req.user.id, body.residentName ?? `${req.user.first_name} ${req.user.last_name}`,
    body.residentPhone ?? req.user.phone, body.complexId ?? req.user.complex_id, body.apartment ?? req.user.apartment,
    body.address ?? "", body.category ?? "Другое", body.title ?? "Заявка", body.description ?? "",
    body.priority ?? "medium", body.status ?? "new", body.assigneeId ?? null, body.assigneeName ?? "",
    body.dueAt ?? "Сегодня", JSON.stringify(body.photos ?? []), "[]", JSON.stringify(history)
  );
  db.prepare("INSERT INTO notifications (id,user_id,title,text,kind,read,target) VALUES (?,?,?,?,?,?,?)")
    .run(crypto.randomUUID(), body.residentId ?? req.user.id, "Новая заявка", `${id} · ${body.title ?? ""}`, "request", 0, "requests");
  broadcast();
  res.json({ request: requestDto(db.prepare("SELECT * FROM requests WHERE id = ?").get(id)) });
});

app.patch("/api/requests/:id", auth, (req, res) => {
  const body = req.body ?? {};
  const row = db.prepare("SELECT * FROM requests WHERE id = ?").get(req.params.id);
  if (!row) return res.status(404).json({ error: "Заявка не найдена" });
  const fields = [];
  const values = [];
  const map = { status: "status", priority: "priority", assigneeId: "assignee_id", assigneeName: "assignee_name", dueAt: "due_at", title: "title", description: "description" };
  for (const [key, column] of Object.entries(map)) {
    if (body[key] !== undefined) { fields.push(`${column} = ?`); values.push(body[key]); }
  }
  if (body.action) {
    const history = parseJson(row.history, []);
    history.unshift({ id: crypto.randomUUID(), date: "Только что", user: `${req.user.first_name} ${req.user.last_name}`, action: body.action });
    fields.push("history = ?");
    values.push(JSON.stringify(history));
  }
  if (!fields.length) return res.json({ request: requestDto(row) });
  fields.push("updated_at = datetime('now')");
  db.prepare(`UPDATE requests SET ${fields.join(", ")} WHERE id = ?`).run(...values, req.params.id);
  broadcast();
  res.json({ request: requestDto(db.prepare("SELECT * FROM requests WHERE id = ?").get(req.params.id)) });
});

app.post("/api/bills/:id/pay", auth, (req, res) => {
  const bill = db.prepare("SELECT * FROM bills WHERE id = ?").get(req.params.id);
  if (!bill) return res.status(404).json({ error: "Счёт не найден" });
  if (req.user.role === "resident" && bill.user_id !== req.user.id) {
    return res.status(403).json({ error: "Нет доступа" });
  }
  const paidDate = new Date().toLocaleDateString("ru-RU");
  const method = String(req.body?.method ?? "Банковская карта");
  db.prepare("UPDATE bills SET paid = 1, paid_date = ?, method = ? WHERE id = ?").run(paidDate, method, bill.id);
  const paymentId = `TX-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  db.prepare(`INSERT INTO payments (id,user_id,apartment,resident,complex_id,type,amount,date,status,period)
    VALUES (?,?,?,?,?,?,?,?,?,?)`).run(
    paymentId, bill.user_id, bill.apartment, bill.resident_name, bill.complex_id,
    "payment", bill.amount, paidDate, "paid", bill.period
  );
  db.prepare("INSERT INTO notifications (id,user_id,title,text,kind,read,target) VALUES (?,?,?,?,?,?,?)")
    .run(crypto.randomUUID(), bill.user_id, "Платёж принят", `${bill.period} · ${bill.amount.toLocaleString("ru-RU")} ₸`, "payment", 0, "finance");
  broadcast();
  res.json({ bill: billDto(db.prepare("SELECT * FROM bills WHERE id = ?").get(bill.id)) });
});

app.post("/api/meters", auth, (req, res) => {
  const body = req.body ?? {};
  const period = String(body.month ?? body.period ?? "");
  if (!period) return res.status(400).json({ error: "Не указан месяц" });
  const id = `${req.user.id}-${period}`;
  db.prepare(`INSERT INTO meters (id,user_id,period,cold,hot,power) VALUES (?,?,?,?,?,?)
    ON CONFLICT(user_id,period) DO UPDATE SET cold = excluded.cold, hot = excluded.hot, power = excluded.power`)
    .run(id, req.user.id, period, body.cold ?? null, body.hot ?? null, body.power ?? null);
  broadcast();
  res.json({ meter: meterDto(db.prepare("SELECT * FROM meters WHERE user_id = ? AND period = ?").get(req.user.id, period)) });
});

app.patch("/api/notifications/:id/read", auth, (req, res) => {
  const id = req.params.id;
  if (id === "all") db.prepare("UPDATE notifications SET read = 1 WHERE user_id = ?").run(req.user.id);
  else db.prepare("UPDATE notifications SET read = 1 WHERE id = ? AND user_id = ?").run(id, req.user.id);
  broadcast();
  res.json({ ok: true });
});

app.post("/api/feedback", auth, (req, res) => {
  const body = req.body ?? {};
  db.prepare("INSERT INTO feedback (id,user_id,author_name,contact,kind,text) VALUES (?,?,?,?,?,?)").run(
    crypto.randomUUID(), req.user.id, body.author ?? "", body.contact ?? "", body.kind ?? "other", String(body.text ?? "")
  );
  res.json({ ok: true });
});

app.get("/api/health", (_, res) => res.json({ ok: true, service: "DomControl API", time: new Date().toISOString() }));

app.listen(PORT, "0.0.0.0", () => {
  console.log(`DomControl API: http://localhost:${PORT}`);
  console.log(`DB: ${DB_PATH}`);
});
