import express from "express";
import cors from "cors";
import crypto from "node:crypto";
import pg from "pg";

/**
 * DomControl API для Render + Neon PostgreSQL.
 * Локальная SQLite-версия остаётся в server.mjs.
 */
const DATABASE_URL = process.env.DATABASE_URL;
const USE_MEMORY_DB = process.env.DC_PG_MEM === "1";
if (!DATABASE_URL && !USE_MEMORY_DB) {
  console.error("DATABASE_URL не задан. Укажите строку подключения Neon.");
  process.exit(1);
}

const PORT = Number(process.env.PORT || 8787);
const SECRET = process.env.DC_SECRET || crypto.randomBytes(48).toString("hex");
if (!process.env.DC_SECRET) {
  console.warn("DC_SECRET не задан: после перезапуска сервера все токены станут недействительными.");
}

let pool;
if (USE_MEMORY_DB) {
  const { newDb } = await import("pg-mem");
  const memory = newDb();
  const adapter = memory.adapters.createPg();
  pool = new adapter.Pool();
  console.log("Используется pg-mem для локального теста PostgreSQL API");
} else {
  pool = new pg.Pool({
    connectionString: DATABASE_URL,
    ssl: process.env.PGSSLMODE === "disable" ? false : { rejectUnauthorized: false },
    max: 10,
  });
}

const hash = (password, salt) => crypto.scryptSync(password, salt, 64).toString("hex");
const tokenFor = (user) => {
  const body = Buffer.from(
    JSON.stringify({ id: user.id, exp: Date.now() + 1000 * 60 * 60 * 24 * 30 })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", SECRET).update(body).digest("base64url");
  return `${body}.${sig}`;
};
const verifyToken = (token) => {
  if (!token || !token.includes(".")) return null;
  const [body, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", SECRET).update(body).digest("base64url");
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString());
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload.id;
  } catch {
    return null;
  }
};

async function initDb() {
  const schema = `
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
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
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
      photos JSONB DEFAULT '[]'::jsonb,
      comments JSONB DEFAULT '[]'::jsonb,
      history JSONB DEFAULT '[]'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS bills (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      complex_id TEXT,
      apartment TEXT DEFAULT '',
      resident_name TEXT DEFAULT '',
      period TEXT NOT NULL,
      period_key TEXT NOT NULL,
      amount NUMERIC NOT NULL,
      paid BOOLEAN NOT NULL DEFAULT false,
      paid_date TEXT,
      method TEXT,
      services JSONB DEFAULT '[]'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      apartment TEXT DEFAULT '',
      resident TEXT DEFAULT '',
      complex_id TEXT,
      type TEXT NOT NULL DEFAULT 'payment',
      amount NUMERIC NOT NULL,
      date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'paid',
      period TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS meters (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      period TEXT NOT NULL,
      cold NUMERIC,
      hot NUMERIC,
      power NUMERIC,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      UNIQUE (user_id, period)
    );
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      title TEXT NOT NULL,
      text TEXT DEFAULT '',
      kind TEXT DEFAULT 'info',
      read BOOLEAN NOT NULL DEFAULT false,
      target TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS feedback (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      author_name TEXT DEFAULT '',
      contact TEXT DEFAULT '',
      kind TEXT DEFAULT 'other',
      text TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `;
  for (const statement of schema.split(";").map((item) => item.trim()).filter(Boolean)) {
    await pool.query(statement);
  }
}

async function seed() {
  const count = (await pool.query("SELECT COUNT(*)::int AS n FROM users")).rows[0].n;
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
  for (const [id, email, password, first, last, phone, role, complex, apt, position] of accounts) {
    const salt = crypto.randomBytes(16).toString("hex");
    await pool.query(
      `INSERT INTO users (id,email,password_hash,salt,first_name,last_name,phone,role,complex_id,apartment,position)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT (id) DO NOTHING`,
      [id, email, hash(password, salt), salt, first, last, phone, role, complex, apt, position]
    );
  }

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

  const now = new Date();
  const amounts = [42650, 42410, 42170];
  for (let offset = 0; offset < 3; offset++) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const amount = amounts[offset];
    await pool.query(
      `INSERT INTO bills (id,user_id,complex_id,apartment,resident_name,period,period_key,amount,paid,paid_date,method,services)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT (id) DO NOTHING`,
      [
        `СЧ-24-115-${key}`, "res-1", "comfort", "24-115", "Айгерим Садыкова",
        `${months[date.getMonth()]} ${date.getFullYear()}`, key, amount,
        offset !== 0,
        offset === 0 ? null : new Date(date.getFullYear(), date.getMonth(), 10).toLocaleDateString("ru-RU"),
        offset === 0 ? null : "Банковская карта",
        JSON.stringify(services(amount)),
      ]
    );
  }

  const reqs = [
    ["DC-2481", "res-1", "Айгерим Садыкова", "+7 707 123 45 67", "comfort", "24-115", "пр. Кабанбай батыра, 11", "Сантехника", "Протечка под раковиной", "При использовании воды под раковиной появилась протечка. Вода скапливается на полу.", "critical", "new", "emp-1", "Данияр Нуртаев", "Сегодня, 12:00", '["photo-1","photo-2"]', '[{"id":"h1","date":"09:42","user":"Айгерим Садыкова","action":"Заявка создана через мобильное приложение"}]'],
    ["DC-2480", "u-2", "Марат Алимов", "+7 701 667 10 20", "north", "52", "ул. Сыганак, 12", "Электрика", "Не работает свет в коридоре", "Освещение на этаже не включается.", "high", "inProgress", "emp-2", "Арман Ибраев", "Сегодня, 16:00", "[]", '[{"id":"h2","date":"09:25","user":"Айдана Сеитова","action":"Назначен Арман Ибраев"}]'],
    ["DC-2479", "u-3", "Дана Жумабаева", "+7 775 450 21 09", "altyn", "107", "пр. Туран, 46", "Лифты", "Посторонний шум при движении", "Лифт издаёт сильный шум между 5 и 6 этажами.", "high", "assigned", null, "ТОО «LiftPro»", "Сегодня, 18:00", '["photo-3"]', "[]"],
    ["DC-2478", "u-4", "Ерлан Омаров", "+7 777 510 23 81", "city", "31", "ул. Алматы, 8", "Отопление", "Низкая температура батарей", "Батареи едва тёплые второй день.", "medium", "waitingMaterials", "emp-3", "Руслан Касымов", "14 фев, 12:00", "[]", "[]"],
  ];
  for (const r of reqs) {
    await pool.query(
      `INSERT INTO requests (id,resident_id,resident_name,resident_phone,complex_id,apartment,address,category,title,description,priority,status,assignee_id,assignee_name,due_at,photos,history)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) ON CONFLICT (id) DO NOTHING`,
      [...r.slice(0, 15), JSON.stringify(JSON.parse(r[15])), JSON.stringify(JSON.parse(r[16]))]
    );
  }

  const notifs = [
    ["n1", "res-1", "Новая заявка", "DC-2481 · Триумф Астаны, кв. 24-115", "request", false, "requests"],
    ["n2", "res-1", "Платёж принят", "Квартира 24-115 · 42 650 ₸", "payment", false, "finance"],
    ["n3", "res-1", "Новое объявление", "Плановое отключение воды 15 февраля", "announcement", true, "announcements"],
  ];
  for (const n of notifs) {
    await pool.query(
      `INSERT INTO notifications (id,user_id,title,text,kind,read,target)
       VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (id) DO NOTHING`,
      n
    );
  }

  await pool.query(
    `INSERT INTO payments (id,user_id,apartment,resident,complex_id,type,amount,date,status,period)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT (id) DO NOTHING`,
    ["TX-10421", "res-1", "24-115", "Айгерим Садыкова", "comfort", "payment", 42650, new Date().toLocaleDateString("ru-RU"), "paid", `${months[now.getMonth()]} ${now.getFullYear()}`]
  );
}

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

async function auth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : req.query.token;
    const userId = verifyToken(token);
    if (!userId) return res.status(401).json({ error: "Требуется вход" });
    const result = await pool.query("SELECT * FROM users WHERE id = $1", [userId]);
    if (!result.rows[0]) return res.status(401).json({ error: "Пользователь не найден" });
    req.user = result.rows[0];
    next();
  } catch (error) {
    next(error);
  }
}

const publicUser = (u) => ({
  id: u.id, email: u.email, firstName: u.first_name, lastName: u.last_name,
  phone: u.phone, role: u.role, complexId: u.complex_id ?? undefined,
  apartment: u.apartment ?? undefined, position: u.position,
});

function requestDto(row) {
  return {
    id: row.id, createdAt: row.created_at, complexId: row.complex_id, address: row.address,
    apartment: row.apartment, residentId: row.resident_id, residentName: row.resident_name,
    residentPhone: row.resident_phone, category: row.category, title: row.title,
    description: row.description, priority: row.priority, assigneeId: row.assignee_id ?? undefined,
    assigneeName: row.assignee_name, status: row.status, dueAt: row.due_at,
    photos: row.photos ?? [], comments: row.comments ?? [], history: row.history ?? [],
  };
}
const billDto = (row) => ({
  id: row.id, resident: row.resident_name, apartment: row.apartment, complexId: row.complex_id,
  period: row.period, periodKey: row.period_key, amount: Number(row.amount), paid: row.paid,
  paidDate: row.paid_date ?? undefined, method: row.method ?? undefined,
  services: row.services ?? [],
});
const paymentDto = (row) => ({
  id: row.id, apartmentId: row.apartment, resident: row.resident, complexId: row.complex_id,
  type: row.type, amount: Number(row.amount), date: row.date, status: row.status, period: row.period,
});
const meterDto = (row) => ({
  id: row.id, month: row.period, cold: row.cold === null ? null : Number(row.cold),
  hot: row.hot === null ? null : Number(row.hot), power: row.power === null ? null : Number(row.power),
  created_at: row.created_at,
});
const notificationDto = (row) => ({
  id: row.id, type: row.kind, title: row.title, text: row.text,
  date: row.created_at, read: row.read, target: row.target ?? undefined,
});

async function bootstrap(user) {
  let requests;
  let bills;
  let payments;
  if (user.role === "resident") {
    requests = (await pool.query("SELECT * FROM requests WHERE resident_id = $1 ORDER BY created_at DESC", [user.id])).rows;
    bills = (await pool.query("SELECT * FROM bills WHERE user_id = $1 ORDER BY period_key DESC", [user.id])).rows;
    payments = (await pool.query("SELECT * FROM payments WHERE user_id = $1 ORDER BY created_at DESC", [user.id])).rows;
  } else if (user.complex_id) {
    requests = (await pool.query("SELECT * FROM requests WHERE complex_id = $1 ORDER BY created_at DESC", [user.complex_id])).rows;
    bills = (await pool.query("SELECT * FROM bills WHERE complex_id = $1 ORDER BY period_key DESC", [user.complex_id])).rows;
    payments = (await pool.query("SELECT * FROM payments WHERE complex_id = $1 ORDER BY created_at DESC", [user.complex_id])).rows;
  } else {
    requests = (await pool.query("SELECT * FROM requests ORDER BY created_at DESC")).rows;
    bills = (await pool.query("SELECT * FROM bills ORDER BY period_key DESC")).rows;
    payments = (await pool.query("SELECT * FROM payments ORDER BY created_at DESC")).rows;
  }
  const meters = user.role === "resident"
    ? (await pool.query("SELECT * FROM meters WHERE user_id = $1 ORDER BY period DESC", [user.id])).rows
    : [];
  const notifications = (await pool.query("SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC", [user.id])).rows;
  return {
    user: publicUser(user),
    requests: requests.map(requestDto),
    bills: bills.map(billDto),
    payments: payments.map(paymentDto),
    meters: meters.map(meterDto),
    notifications: notifications.map(notificationDto),
  };
}

app.get("/api/health", async (_req, res) => {
  await pool.query("SELECT 1");
  res.json({ ok: true, service: "DomControl API (PostgreSQL)", time: new Date().toISOString() });
});

app.post("/api/auth/login", async (req, res) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const password = String(req.body?.password ?? "");
  const result = await pool.query("SELECT * FROM users WHERE lower(email) = $1", [email]);
  const user = result.rows[0];
  if (!user || hash(password, user.salt) !== user.password_hash) {
    return res.status(401).json({ error: "Неверная почта или пароль" });
  }
  res.json({ token: tokenFor(user), user: publicUser(user) });
});

app.post("/api/auth/register", async (req, res) => {
  const body = req.body ?? {};
  const email = String(body.email ?? "").trim().toLowerCase();
  if (!email || !body.password || String(body.password).length < 6) {
    return res.status(400).json({ error: "Заполните почту и пароль (минимум 6 символов)" });
  }
  const exists = await pool.query("SELECT id FROM users WHERE lower(email) = $1", [email]);
  if (exists.rows[0]) return res.status(409).json({ error: "Аккаунт с такой почтой уже существует" });
  const salt = crypto.randomBytes(16).toString("hex");
  const id = `res-${crypto.randomUUID()}`;
  const result = await pool.query(
    `INSERT INTO users (id,email,password_hash,salt,first_name,last_name,phone,role,complex_id,apartment,position)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
    [id, email, hash(String(body.password), salt), salt, String(body.firstName ?? ""), String(body.lastName ?? ""),
      String(body.phone ?? ""), "resident", body.complexId ?? "comfort", body.apartment ?? "", `Житель · кв. ${body.apartment ?? ""}`]
  );
  res.json({ token: tokenFor(result.rows[0]), user: publicUser(result.rows[0]) });
});

app.get("/api/me", auth, (req, res) => res.json({ user: publicUser(req.user) }));

app.post("/api/residents", auth, async (req, res) => {
  if (req.user.role === "resident") return res.status(403).json({ error: "Нет доступа" });
  const body = req.body ?? {};
  const email = String(body.email ?? "").trim().toLowerCase();
  if (!email || !body.password) return res.status(400).json({ error: "Укажите почту и пароль" });
  const exists = await pool.query("SELECT id FROM users WHERE lower(email) = $1", [email]);
  if (exists.rows[0]) return res.status(409).json({ error: "Аккаунт с такой почтой уже существует" });
  const salt = crypto.randomBytes(16).toString("hex");
  const id = `res-${crypto.randomUUID()}`;
  const result = await pool.query(
    `INSERT INTO users (id,email,password_hash,salt,first_name,last_name,phone,role,complex_id,apartment,position)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
    [id, email, hash(String(body.password), salt), salt, String(body.firstName ?? ""), String(body.lastName ?? ""),
      String(body.phone ?? ""), "resident", body.complexId ?? "comfort", body.apartment ?? "", `Житель · кв. ${body.apartment ?? ""}`]
  );
  res.json({ user: publicUser(result.rows[0]) });
});

app.get("/api/bootstrap", auth, async (req, res) => res.json(await bootstrap(req.user)));

app.get("/api/events", (req, res) => {
  const userId = verifyToken(req.query.token);
  if (!userId) return res.status(401).end();
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();
  res.write("event: ready\ndata: ok\n\n");
  sseClients.add(res);
  const timer = setInterval(() => res.write(": ping\n\n"), 25000);
  req.on("close", () => {
    clearInterval(timer);
    sseClients.delete(res);
  });
});

app.post("/api/requests", auth, async (req, res) => {
  const body = req.body ?? {};
  const isStaff = req.user.role !== "resident";
  const id = `DC-${Date.now().toString().slice(-6)}`;
  const history = [{ id: crypto.randomUUID(), date: "Только что", user: isStaff ? req.user.first_name : `${req.user.first_name} ${req.user.last_name}`, action: "Заявка создана" }];
  const result = await pool.query(
    `INSERT INTO requests
      (id,number,resident_id,resident_name,resident_phone,complex_id,apartment,address,category,title,description,priority,status,assignee_id,assignee_name,due_at,photos,comments,history)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19) RETURNING *`,
    [id, id, body.residentId ?? req.user.id, body.residentName ?? `${req.user.first_name} ${req.user.last_name}`,
      body.residentPhone ?? req.user.phone, body.complexId ?? req.user.complex_id, body.apartment ?? req.user.apartment,
      body.address ?? "", body.category ?? "Другое", body.title ?? "Заявка", body.description ?? "",
      body.priority ?? "medium", body.status ?? "new", body.assigneeId ?? null, body.assigneeName ?? "",
      body.dueAt ?? "Сегодня", JSON.stringify(body.photos ?? []), "[]", JSON.stringify(history)]
  );
  await pool.query(
    `INSERT INTO notifications (id,user_id,title,text,kind,read,target) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [crypto.randomUUID(), body.residentId ?? req.user.id, "Новая заявка", `${id} · ${body.title ?? ""}`, "request", false, "requests"]
  );
  broadcast();
  res.json({ request: requestDto(result.rows[0]) });
});

app.patch("/api/requests/:id", auth, async (req, res) => {
  const body = req.body ?? {};
  const current = (await pool.query("SELECT * FROM requests WHERE id = $1", [req.params.id])).rows[0];
  if (!current) return res.status(404).json({ error: "Заявка не найдена" });
  const conditions = [];
  const values = [];
  let i = 1;
  const map = { status: "status", priority: "priority", assigneeId: "assignee_id", assigneeName: "assignee_name", dueAt: "due_at", title: "title", description: "description" };
  for (const [key, column] of Object.entries(map)) {
    if (body[key] !== undefined) {
      conditions.push(`${column} = $${i++}`);
      values.push(body[key]);
    }
  }
  if (body.action) {
    const history = current.history ?? [];
    history.unshift({ id: crypto.randomUUID(), date: "Только что", user: `${req.user.first_name} ${req.user.last_name}`, action: body.action });
    conditions.push(`history = $${i++}`);
    values.push(JSON.stringify(history));
  }
  if (!conditions.length) return res.json({ request: requestDto(current) });
  conditions.push("updated_at = now()");
  values.push(req.params.id);
  const result = await pool.query(`UPDATE requests SET ${conditions.join(", ")} WHERE id = $${i} RETURNING *`, values);
  broadcast();
  res.json({ request: requestDto(result.rows[0]) });
});

app.post("/api/bills/:id/pay", auth, async (req, res) => {
  const bill = (await pool.query("SELECT * FROM bills WHERE id = $1", [req.params.id])).rows[0];
  if (!bill) return res.status(404).json({ error: "Счёт не найден" });
  if (req.user.role === "resident" && bill.user_id !== req.user.id) {
    return res.status(403).json({ error: "Нет доступа" });
  }
  const paidDate = new Date().toLocaleDateString("ru-RU");
  const method = String(req.body?.method ?? "Банковская карта");
  const result = await pool.query("UPDATE bills SET paid = true, paid_date = $1, method = $2 WHERE id = $3 RETURNING *", [paidDate, method, bill.id]);
  await pool.query(
    `INSERT INTO payments (id,user_id,apartment,resident,complex_id,type,amount,date,status,period)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [`TX-${crypto.randomUUID().slice(0, 8).toUpperCase()}`, bill.user_id, bill.apartment, bill.resident_name, bill.complex_id, "payment", bill.amount, paidDate, "paid", bill.period]
  );
  await pool.query(
    `INSERT INTO notifications (id,user_id,title,text,kind,read,target) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [crypto.randomUUID(), bill.user_id, "Платёж принят", `${bill.period} · ${Number(bill.amount).toLocaleString("ru-RU")} ₸`, "payment", false, "finance"]
  );
  broadcast();
  res.json({ bill: billDto(result.rows[0]) });
});

app.post("/api/meters", auth, async (req, res) => {
  const body = req.body ?? {};
  const period = String(body.month ?? body.period ?? "");
  if (!period) return res.status(400).json({ error: "Не указан месяц" });
  const result = await pool.query(
    `INSERT INTO meters (id,user_id,period,cold,hot,power) VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (user_id,period) DO UPDATE SET cold = excluded.cold, hot = excluded.hot, power = excluded.power
     RETURNING *`,
    [`${req.user.id}-${period}`, req.user.id, period, body.cold ?? null, body.hot ?? null, body.power ?? null]
  );
  broadcast();
  res.json({ meter: meterDto(result.rows[0]) });
});

app.patch("/api/notifications/:id/read", auth, async (req, res) => {
  if (req.params.id === "all") {
    await pool.query("UPDATE notifications SET read = true WHERE user_id = $1", [req.user.id]);
  } else {
    await pool.query("UPDATE notifications SET read = true WHERE id = $1 AND user_id = $2", [req.params.id, req.user.id]);
  }
  broadcast();
  res.json({ ok: true });
});

app.post("/api/feedback", auth, async (req, res) => {
  const body = req.body ?? {};
  await pool.query(
    "INSERT INTO feedback (id,user_id,author_name,contact,kind,text) VALUES ($1,$2,$3,$4,$5,$6)",
    [crypto.randomUUID(), req.user.id, body.author ?? "", body.contact ?? "", body.kind ?? "other", String(body.text ?? "")]
  );
  res.json({ ok: true });
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: "Внутренняя ошибка сервера" });
});

initDb()
  .then(seed)
  .then(() => {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`DomControl API (PostgreSQL): http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Не удалось запустить API:", error);
    process.exit(1);
  });
