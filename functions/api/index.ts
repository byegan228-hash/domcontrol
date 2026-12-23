import { Hono } from "hono";
import { cors } from "hono/cors";
import { streamSSE } from "hono/streaming";
import crypto from "node:crypto";
import pg from "pg";
import { attachDatabasePool } from "@neon/functions";

/**
 * DomControl API на Neon Functions.
 * DATABASE_URL подставляется Neon автоматически.
 * DC_SECRET задаётся в neon.ts и .env.local.
 */
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 5,
});
attachDatabasePool(pool);

const SECRET = process.env.DC_SECRET || "domcontrol-change-this-secret";
const app = new Hono();
app.use(
  "*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PATCH", "OPTIONS"],
  }),
);

const hash = (password: string, salt: string) =>
  crypto.scryptSync(password, salt, 64).toString("hex");

const tokenFor = (user: { id: string }) => {
  const body = Buffer.from(
    JSON.stringify({ id: user.id, exp: Date.now() + 1000 * 60 * 60 * 24 * 30 }),
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", SECRET).update(body).digest("base64url");
  return `${body}.${sig}`;
};

const verifyToken = (token?: string | null) => {
  if (!token || !token.includes(".")) return null;
  const [body, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", SECRET).update(body).digest("base64url");
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString());
    if (!payload.exp || payload.exp < Date.now()) return null;
    return String(payload.id);
  } catch {
    return null;
  }
};

const ready = (async () => {
  // DDL сериализуем advisory-локом: несколько холодных стартов не должны
  // одновременно создавать одни и те же таблицы.
  const client = await pool.connect();
  try {
    // Транзакционная блокировка снимается автоматически при COMMIT/ROLLBACK
    // и при обрыве соединения — не остаётся висеть в пуле.
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(918273645)");
    await client.query(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL,
      salt TEXT NOT NULL, first_name TEXT NOT NULL DEFAULT '', last_name TEXT NOT NULL DEFAULT '',
      phone TEXT DEFAULT '', role TEXT NOT NULL DEFAULT 'resident', complex_id TEXT,
      apartment TEXT, position TEXT DEFAULT '', created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS requests (
      id TEXT PRIMARY KEY, number TEXT, resident_id TEXT, resident_name TEXT NOT NULL,
      resident_phone TEXT DEFAULT '', complex_id TEXT, apartment TEXT DEFAULT '',
      address TEXT DEFAULT '', category TEXT NOT NULL, title TEXT NOT NULL,
      description TEXT DEFAULT '', priority TEXT NOT NULL DEFAULT 'medium',
      status TEXT NOT NULL DEFAULT 'new', assignee_id TEXT, assignee_name TEXT DEFAULT '',
      due_at TEXT DEFAULT '', photos JSONB DEFAULT '[]'::jsonb, comments JSONB DEFAULT '[]'::jsonb,
      history JSONB DEFAULT '[]'::jsonb, created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS bills (
      id TEXT PRIMARY KEY, user_id TEXT, complex_id TEXT, apartment TEXT DEFAULT '',
      resident_name TEXT DEFAULT '', period TEXT NOT NULL, period_key TEXT NOT NULL,
      amount NUMERIC NOT NULL, paid BOOLEAN NOT NULL DEFAULT false, paid_date TEXT,
      method TEXT, services JSONB DEFAULT '[]'::jsonb, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY, user_id TEXT, apartment TEXT DEFAULT '', resident TEXT DEFAULT '',
      complex_id TEXT, type TEXT NOT NULL DEFAULT 'payment', amount NUMERIC NOT NULL,
      date TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'paid', period TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS meters (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL, period TEXT NOT NULL, cold NUMERIC,
      hot NUMERIC, power NUMERIC, created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      UNIQUE (user_id, period)
    );
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY, user_id TEXT, title TEXT NOT NULL, text TEXT DEFAULT '',
      kind TEXT DEFAULT 'info', read BOOLEAN NOT NULL DEFAULT false, target TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS feedback (
      id TEXT PRIMARY KEY, user_id TEXT, author_name TEXT DEFAULT '', contact TEXT DEFAULT '',
      kind TEXT DEFAULT 'other', text TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS parking_spaces (
      id TEXT PRIMARY KEY, complex_id TEXT, number TEXT NOT NULL, apartment TEXT DEFAULT '',
      owner TEXT DEFAULT '', car TEXT DEFAULT '', status TEXT NOT NULL DEFAULT 'free',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS cleaning_tasks (
      id TEXT PRIMARY KEY, complex_id TEXT, zone TEXT NOT NULL, employee TEXT DEFAULT '',
      date TEXT DEFAULT '', time TEXT DEFAULT '', work TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'planned', created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS announcements (
      id TEXT PRIMARY KEY, complex_id TEXT, title TEXT NOT NULL, text TEXT NOT NULL DEFAULT '',
      kind TEXT DEFAULT 'work', published BOOLEAN NOT NULL DEFAULT true,
      author_name TEXT DEFAULT '', created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY, complex_id TEXT, resident_id TEXT,
      title TEXT NOT NULL, subtitle TEXT DEFAULT '',
      resident_title TEXT, resident_subtitle TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    ALTER TABLE conversations ADD COLUMN IF NOT EXISTS is_general BOOLEAN NOT NULL DEFAULT false;
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY, conversation_id TEXT NOT NULL,
      sender_id TEXT, sender_name TEXT DEFAULT '', text TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS messages_conversation_idx
      ON messages (conversation_id, created_at);
    CREATE TABLE IF NOT EXISTS role_permissions (
      role TEXT NOT NULL, permission TEXT NOT NULL,
      allowed BOOLEAN NOT NULL DEFAULT false,
      PRIMARY KEY (role, permission)
    );
    CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY, value TEXT
    );
  `);
  } finally {
    await client.query("COMMIT").catch(async () => {
      await client.query("ROLLBACK").catch(() => undefined);
    });
    client.release();
  }

    // Seed запускается один раз на версию схемы. Повторный прогон при каждом
    // холодном старте замедлял API и мог упираться в лимит соединений.
    const seedVersion = "5";
    const seeded = await pool.query("SELECT value FROM app_meta WHERE key = 'seed_version'");
    if (seeded.rows[0]?.value !== seedVersion) {
      await seed();
      await pool.query(
        `INSERT INTO app_meta (key, value) VALUES ('seed_version', $1)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
        [seedVersion],
      );
    }
})();

const months = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];

async function seed() {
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
      [id, email, hash(password, salt), salt, first, last, phone, role, complex, apt, position],
    );
  }

  const serviceRows = (total: number) => {
    const parts = [
      ["maintenance", "Содержание и ремонт", "Уборка, охрана, текущий ремонт дома", 0.34],
      ["heating", "Отопление", "Тепло в квартире и подъезде", 0.27],
      ["cold", "Холодная вода", "По счётчику или нормативу", 0.13],
      ["hot", "Горячая вода", "Подогрев и подача воды", 0.1],
      ["power", "Электроэнергия", "Свет в квартире и на ОДН", 0.1],
      ["garbage", "Вывоз мусора", "Твёрдые коммунальные отходы", 0.06],
    ];
    const rows = parts.map(([id, name, hint, share]) => ({
      id, name, hint, amount: Math.round((total * Number(share)) / 10) * 10,
    }));
    const diff = total - rows.reduce((sum, row) => sum + row.amount, 0);
    rows[rows.length - 1].amount += diff;
    return rows;
  };

  const now = new Date();
  const amounts = [42650, 42410, 42170];
  for (let offset = 0; offset < 3; offset++) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    await pool.query(
      `INSERT INTO bills (id,user_id,complex_id,apartment,resident_name,period,period_key,amount,paid,paid_date,method,services)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT (id) DO NOTHING`,
      [
        `СЧ-24-115-${key}`, "res-1", "comfort", "24-115", "Айгерим Садыкова",
        `${months[date.getMonth()]} ${date.getFullYear()}`, key, amounts[offset],
        offset !== 0,
        offset === 0 ? null : new Date(date.getFullYear(), date.getMonth(), 10).toLocaleDateString("ru-RU"),
        offset === 0 ? null : "Банковская карта",
        JSON.stringify(serviceRows(amounts[offset])),
      ],
    );
  }

  const reqs = [
    ["DC-2481", "res-1", "Айгерим Садыкова", "+7 707 123 45 67", "comfort", "24-115", "пр. Кабанбай батыра, 11", "Сантехника", "Протечка под раковиной", "При использовании воды под раковиной появилась протечка.", "critical", "new", "emp-1", "Данияр Нуртаев", "Сегодня, 12:00", '["photo-1","photo-2"]', '[{"id":"h1","date":"09:42","user":"Айгерим Садыкова","action":"Заявка создана"}]'],
    ["DC-2480", "u-2", "Марат Алимов", "+7 701 667 10 20", "north", "52", "ул. Сыганак, 12", "Электрика", "Не работает свет в коридоре", "Освещение на этаже не включается.", "high", "inProgress", "emp-2", "Арман Ибраев", "Сегодня, 16:00", "[]", '[{"id":"h2","date":"09:25","user":"Айдана Сеитова","action":"Назначен Арман Ибраев"}]'],
    ["DC-2479", "u-3", "Дана Жумабаева", "+7 775 450 21 09", "altyn", "107", "пр. Туран, 46", "Лифты", "Посторонний шум при движении", "Лифт издаёт сильный шум между 5 и 6 этажами.", "high", "assigned", null, "ТОО «LiftPro»", "Сегодня, 18:00", '["photo-3"]', "[]"],
    ["DC-2478", "u-4", "Ерлан Омаров", "+7 777 510 23 81", "city", "31", "ул. Алматы, 8", "Отопление", "Низкая температура батарей", "Батареи едва тёплые второй день.", "medium", "waitingMaterials", "emp-3", "Руслан Касымов", "14 фев, 12:00", "[]", "[]"],
  ];
  for (const r of reqs) {
    await pool.query(
      `INSERT INTO requests (id,resident_id,resident_name,resident_phone,complex_id,apartment,address,category,title,description,priority,status,assignee_id,assignee_name,due_at,photos,history)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) ON CONFLICT (id) DO NOTHING`,
      [...r.slice(0, 15), JSON.stringify(JSON.parse(String(r[15]))), JSON.stringify(JSON.parse(String(r[16])))],
    );
  }

  for (const n of [
    ["n1", "res-1", "Новая заявка", "DC-2481 · Триумф Астаны, кв. 24-115", "request", false, "requests"],
    ["n2", "res-1", "Платёж принят", "Квартира 24-115 · 42 650 ₸", "payment", false, "finance"],
    ["n3", "res-1", "Новое объявление", "Плановое отключение воды 15 февраля", "announcement", true, "announcements"],
  ]) {
    await pool.query(
      "INSERT INTO notifications (id,user_id,title,text,kind,read,target) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (id) DO NOTHING",
      n,
    );
  }

  await pool.query(
    `INSERT INTO payments (id,user_id,apartment,resident,complex_id,type,amount,date,status,period)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT (id) DO NOTHING`,
    ["TX-10421", "res-1", "24-115", "Айгерим Садыкова", "comfort", "payment", 42650, new Date().toLocaleDateString("ru-RU"), "paid", `${months[now.getMonth()]} ${now.getFullYear()}`],
  );

  const parking = [
    ["P1-01", "24-115", "А. Садыкова", "Toyota Camry 777 AA 01", "occupied"],
    ["P1-02", "12-48", "Е. Омаров", "Kia Sportage 412 BB 01", "occupied"],
    ["P1-03", "—", "—", "—", "free"],
    ["P1-04", "31-88", "А. Мусина", "Hyundai Tucson 305 CC 01", "occupied"],
    ["P1-05", "—", "Гостевая зона", "—", "reserved"],
    ["P1-06", "27-207", "Г. Ахметова", "Chevrolet Cobalt 118 DD 01", "occupied"],
    ["P2-01", "—", "Ремонт покрытия", "—", "unavailable"],
    ["P2-02", "18-96", "С. Нурланова", "Lada Vesta 210 EE 01", "occupied"],
  ];
  for (let i = 0; i < parking.length; i++) {
    const [number, apt, owner, car, status] = parking[i];
    await pool.query(
      `INSERT INTO parking_spaces (id,complex_id,number,apartment,owner,car,status)
       VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (id) DO NOTHING`,
      [`p-${i + 1}`, "comfort", number, apt, owner, car, status],
    );
  }

  const cleaning = [
    ["cl-1", "Подъезд №1 · этажи 1–9", "Жанар Рахимова", "13.02.2025", "08:00–10:00", "Влажная уборка", "completed"],
    ["cl-2", "Дворовая территория", "Ермек Беков", "13.02.2025", "10:00–12:00", "Очистка территории", "inProgress"],
    ["cl-3", "Паркинг · сектор A", "Алия Исаева", "14.02.2025", "09:00–11:00", "Механизированная уборка", "planned"],
    ["cl-4", "Подъезд №3 · этажи 1–12", "Жанар Рахимова", "12.02.2025", "15:00–17:00", "Генеральная уборка", "overdue"],
  ];
  for (const c of cleaning) {
    await pool.query(
      `INSERT INTO cleaning_tasks (id,complex_id,zone,employee,date,time,work,status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT (id) DO NOTHING`,
      [`${c[0]}-comfort`, "comfort", c[1], c[2], c[3], c[4], c[5], c[6]],
    );
  }

  const announcements = [
    ["a-1", "Отключение горячей воды 15 февраля", "С 10:00 до 14:00 в 3 и 4 подъездах. Холодная вода останется.", "water"],
    ["a-2", "Обслуживание лифта в секции 3", "Завтра с 9:00 до 12:00 лифт будет остановлен. Пользуйтесь секцией 2.", "work"],
    ["a-3", "Новые тарифы с 1 марта", "Содержание жилья: 128 ₸/м². Подробности — у управляющего.", "money"],
    ["a-4", "Собрание собственников 20 февраля", "Во дворе в 19:00. Выберем ремонт подъездов и бюджет на год.", "meeting"],
    ["a-5", "Субботник во дворе", "22 марта в 10:00. Приходите с детьми — будут чай и игры.", "work"],
  ];
  for (const [id, title, text, kind] of announcements) {
    await pool.query(
      `INSERT INTO announcements (id,complex_id,title,text,kind,published,author_name)
       VALUES ($1,$2,$3,$4,$5,true,$6) ON CONFLICT (id) DO NOTHING`,
      [id, "comfort", title, text, kind, "Управляющая компания"],
    );
  }

  const conversations = [
    ["conv-uk", "res-1", "Айгерим Садыкова", "Житель · кв. 24-115", "Управляющая компания", "Диспетчер · отвечает с 8:00 до 20:00"],
    ["conv-tech", "res-1", "Данияр Нуртаев", "Сантехник · Триумф Астаны", "Данияр Нуртаев", "Сантехник по вашей заявке"],
    ["conv-manager", null, "Карина Темирова", "Управляющий · Северный Парк", null, null],
    ["conv-resident-2", null, "Марат Алимов", "Житель · кв. 52", null, null],
  ];
  for (const [id, residentId, title, subtitle, residentTitle, residentSubtitle] of conversations) {
    await pool.query(
      `INSERT INTO conversations (id,complex_id,resident_id,title,subtitle,resident_title,resident_subtitle)
       VALUES ($1,'comfort',$2,$3,$4,$5,$6) ON CONFLICT (id) DO NOTHING`,
      [id, residentId, title, subtitle, residentTitle, residentSubtitle],
    );
  }

  await pool.query(
    `INSERT INTO conversations (id,complex_id,resident_id,title,subtitle,is_general)
     VALUES ('conv-general',NULL,NULL,'Общий чат','Все жители и сотрудники',true)
     ON CONFLICT (id) DO UPDATE SET is_general = true`,
  );

  const messages = [
    ["msg-1", "conv-uk", "res-1", "Айгерим Садыкова", "Здравствуйте! Подскажите, когда приедет специалист?", "2025-02-13T09:46:00+05:00"],
    ["msg-2", "conv-uk", "u-manager", "Саян Абдрахманов", "Добрый день! Специалист назначен и будет у вас до 12:00.", "2025-02-13T09:50:00+05:00"],
    ["msg-3", "conv-uk", "res-1", "Айгерим Садыкова", "Спасибо, специалист уже приехал.", "2025-02-13T10:24:00+05:00"],
    ["msg-4", "conv-tech", "emp-1", "Данияр Нуртаев", "Сегодня буду у вас после 14:00, дома кто-то будет?", "2025-02-13T10:12:00+05:00"],
    ["msg-5", "conv-manager", "u-manager", "Карина Темирова", "Проверьте обращения за вечер", "2025-02-12T18:10:00+05:00"],
    ["msg-6", "conv-resident-2", "u-dispatcher", "Алина Касенова", "Когда восстановят освещение?", "2025-02-12T17:40:00+05:00"],
  ];
  for (const [id, conversationId, senderId, senderName, text, createdAt] of messages) {
    await pool.query(
      `INSERT INTO messages (id,conversation_id,sender_id,sender_name,text,created_at)
       VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (id) DO NOTHING`,
      [id, conversationId, senderId, senderName, text, createdAt],
    );
  }

  await pool.query(
    `INSERT INTO messages (id,conversation_id,sender_id,sender_name,text)
     VALUES ('msg-general-1','conv-general','u-admin','Администрация',
       'Добро пожаловать в общий чат DomControl! Здесь можно задать вопрос соседям, сотрудникам УК и управляющему.')
     ON CONFLICT (id) DO NOTHING`,
  );

  const meterHistory = [
    ["2026-10", 110, 74, 2850],
    ["2026-11", 120, 82, 3100],
  ];
  for (const [period, cold, hot, power] of meterHistory) {
    await pool.query(
      `INSERT INTO meters (id,user_id,period,cold,hot,power)
       VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (user_id,period) DO NOTHING`,
      [`m-${period}-res-1`, "res-1", period, cold, hot, power],
    );
  }

  const permissionDefaults: Record<string, string[]> = {    view_all_complexes: ["superadmin", "director"],
    manage_own_complex: ["manager"],
    create_requests: ["resident", "dispatcher", "manager", "technician"],
    assign_workers: ["dispatcher", "manager", "superadmin"],
    change_request_status: ["technician"],
    billing: ["accountant", "director", "superadmin"],
    add_employees: ["superadmin", "director", "manager"],
    platform_settings: ["superadmin"],
    own_meters: ["resident"],
  };
  const allRoles = ["superadmin", "director", "manager", "dispatcher", "accountant", "technician", "resident"];
  for (const [permission, allowedRoles] of Object.entries(permissionDefaults)) {
    for (const role of allRoles) {
      await pool.query(
        `INSERT INTO role_permissions (role,permission,allowed)
         VALUES ($1,$2,$3) ON CONFLICT (role,permission) DO NOTHING`,
        [role, permission, allowedRoles.includes(role)],
      );
    }
  }
}

const publicUser = (u: any) => ({
  id: u.id, email: u.email, firstName: u.first_name, lastName: u.last_name,
  phone: u.phone, role: u.role, complexId: u.complex_id ?? undefined,
  apartment: u.apartment ?? undefined, position: u.position,
});
const directoryDto = (u: any) => ({
  id: u.id, name: `${u.first_name} ${u.last_name}`.trim(), email: u.email,
  role: u.role, complexId: u.complex_id ?? undefined,
  apartment: u.apartment ?? undefined, position: u.position,
});

const requestDto = (row: any) => ({
  id: row.id, createdAt: row.created_at, complexId: row.complex_id, address: row.address,
  apartment: row.apartment, residentId: row.resident_id, residentName: row.resident_name,
  residentPhone: row.resident_phone, category: row.category, title: row.title,
  description: row.description, priority: row.priority, assigneeId: row.assignee_id ?? undefined,
  assigneeName: row.assignee_name, status: row.status, dueAt: row.due_at,
  photos: row.photos ?? [], comments: row.comments ?? [], history: row.history ?? [],
});
const billDto = (row: any) => ({
  id: row.id, resident: row.resident_name, apartment: row.apartment, complexId: row.complex_id,
  period: row.period, periodKey: row.period_key, amount: Number(row.amount), paid: row.paid,
  paidDate: row.paid_date ?? undefined, method: row.method ?? undefined,
  services: row.services ?? [],
});
const paymentDto = (row: any) => ({
  id: row.id, apartmentId: row.apartment, resident: row.resident, complexId: row.complex_id,
  type: row.type, amount: Number(row.amount), date: row.date, status: row.status, period: row.period,
});
const meterDto = (row: any) => ({
  id: row.id, month: row.period, cold: row.cold === null ? null : Number(row.cold),
  hot: row.hot === null ? null : Number(row.hot), power: row.power === null ? null : Number(row.power),
  created_at: row.created_at,
});
const notificationDto = (row: any) => ({
  id: row.id, type: row.kind, title: row.title, text: row.text,
  date: row.created_at, read: row.read, target: row.target ?? undefined,
});
const parkingDto = (row: any) => ({
  id: row.id, number: row.number, apartment: row.apartment,
  owner: row.owner, car: row.car, status: row.status,
});
const cleaningDto = (row: any) => ({
  id: row.id, zone: row.zone, employee: row.employee, date: row.date,
  time: row.time, work: row.work, status: row.status,
});
const announcementDto = (row: any) => ({
  id: row.id, title: row.title, text: row.text, kind: row.kind,
  published: row.published, date: row.created_at, author: row.author_name,
});
const messageTime = (value: Date | string) =>
  new Date(value).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
const messageDto = (row: any, meId: string) => ({
  id: row.id, text: row.text, mine: row.sender_id === meId,
  time: messageTime(row.created_at), sender: row.sender_name,
});
const conversationDto = (row: any, messages: any[], me: any) => {
  const resident = me.role === "resident";
  const own = messages.filter((item) => item.conversation_id === row.id);
  const last = own[own.length - 1];
  return {
    id: row.id,
    name: resident ? row.resident_title ?? row.title : row.title,
    role: resident ? row.resident_subtitle ?? row.subtitle : row.subtitle,
    text: last?.text ?? "Нет сообщений",
    time: last ? messageTime(last.created_at) : "",
    unread: 0,
    messages: own.map((item) => messageDto(item, me.id)),
  };
};

async function getUser(c: any) {
  const header = c.req.header("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : c.req.query("token");
  const userId = verifyToken(token);
  if (!userId) return null;
  const result = await pool.query("SELECT * FROM users WHERE id = $1", [userId]);
  return result.rows[0] ?? null;
}

async function bootstrap(user: any) {
  const resident = user.role === "resident";
  const byComplex = !resident && user.complex_id;
  const requests = resident
    ? (await pool.query("SELECT * FROM requests WHERE resident_id = $1 ORDER BY created_at DESC", [user.id])).rows
    : byComplex
      ? (await pool.query("SELECT * FROM requests WHERE complex_id = $1 ORDER BY created_at DESC", [user.complex_id])).rows
      : (await pool.query("SELECT * FROM requests ORDER BY created_at DESC")).rows;
  const bills = resident
    ? (await pool.query("SELECT * FROM bills WHERE user_id = $1 ORDER BY period_key DESC", [user.id])).rows
    : byComplex
      ? (await pool.query("SELECT * FROM bills WHERE complex_id = $1 ORDER BY period_key DESC", [user.complex_id])).rows
      : (await pool.query("SELECT * FROM bills ORDER BY period_key DESC")).rows;
  const payments = resident
    ? (await pool.query("SELECT * FROM payments WHERE user_id = $1 ORDER BY created_at DESC", [user.id])).rows
    : byComplex
      ? (await pool.query("SELECT * FROM payments WHERE complex_id = $1 ORDER BY created_at DESC", [user.complex_id])).rows
      : (await pool.query("SELECT * FROM payments ORDER BY created_at DESC")).rows;
  const meters = resident
    ? (await pool.query("SELECT * FROM meters WHERE user_id = $1 ORDER BY period DESC", [user.id])).rows
    : [];
  const notifications = (await pool.query("SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC", [user.id])).rows;
  const parking = byComplex
    ? (await pool.query("SELECT * FROM parking_spaces WHERE complex_id = $1 ORDER BY number", [user.complex_id])).rows
    : (await pool.query("SELECT * FROM parking_spaces ORDER BY number")).rows;
  const cleaning = byComplex
    ? (await pool.query("SELECT * FROM cleaning_tasks WHERE complex_id = $1 ORDER BY created_at DESC", [user.complex_id])).rows
    : (await pool.query("SELECT * FROM cleaning_tasks ORDER BY created_at DESC")).rows;
  const announcements = resident
    ? (await pool.query("SELECT * FROM announcements WHERE complex_id = $1 AND published = true ORDER BY created_at DESC", [user.complex_id ?? "comfort"])).rows
    : byComplex
      ? (await pool.query("SELECT * FROM announcements WHERE complex_id = $1 ORDER BY created_at DESC", [user.complex_id])).rows
      : (await pool.query("SELECT * FROM announcements ORDER BY created_at DESC")).rows;
  const conversations = resident
    ? (await pool.query("SELECT * FROM conversations WHERE resident_id = $1 OR is_general = true ORDER BY is_general DESC, updated_at DESC", [user.id])).rows
    : byComplex
      ? (await pool.query("SELECT * FROM conversations WHERE complex_id = $1 OR is_general = true ORDER BY is_general DESC, updated_at DESC", [user.complex_id])).rows
      : (await pool.query("SELECT * FROM conversations ORDER BY is_general DESC, updated_at DESC")).rows;
  const conversationIds = conversations.map((item) => item.id);
  const chatMessages = conversationIds.length
    ? (await pool.query(
        "SELECT * FROM messages WHERE conversation_id = ANY($1::text[]) ORDER BY created_at",
        [conversationIds],
      )).rows
    : [];
  const permissions = (await pool.query("SELECT role, permission, allowed FROM role_permissions")).rows;
  const directory = resident
    ? []
    : byComplex
      ? (await pool.query("SELECT * FROM users WHERE complex_id = $1 ORDER BY created_at", [user.complex_id])).rows
      : (await pool.query("SELECT * FROM users ORDER BY created_at")).rows;
  return {
    user: publicUser(user),
    requests: requests.map(requestDto),
    bills: bills.map(billDto),
    payments: payments.map(paymentDto),
    meters: meters.map(meterDto),
    notifications: notifications.map(notificationDto),
    parkingSpaces: parking.map(parkingDto),
    cleaningTasks: cleaning.map(cleaningDto),
    announcements: announcements.map(announcementDto),
    conversations: conversations.map((item) => conversationDto(item, chatMessages, user)),
    permissions: permissions.map((row) => ({
      role: row.role, permission: row.permission, allowed: row.allowed,
    })),
    directory: directory.map(directoryDto),
  };
}

async function version() {
  const result = await pool.query(`
    SELECT
      (SELECT md5(COALESCE(string_agg(id || '|' || status || '|' || COALESCE(assignee_id, ''), ',' ORDER BY id), '')) FROM requests) || ':' ||
      (SELECT md5(COALESCE(string_agg(id || '|' || status || '|' || owner || '|' || car, ',' ORDER BY id), '')) FROM parking_spaces) || ':' ||
      (SELECT md5(COALESCE(string_agg(id || '|' || status, ',' ORDER BY id), '')) FROM cleaning_tasks) || ':' ||
      (SELECT md5(COALESCE(string_agg(id || '|' || published::text, ',' ORDER BY id), '')) FROM announcements) || ':' ||
      (SELECT md5(COALESCE(string_agg(user_id || '|' || period || '|' || COALESCE(cold::text, '') || '|' || COALESCE(hot::text, '') || '|' || COALESCE(power::text, ''), ',' ORDER BY user_id, period), '')) FROM meters) || ':' ||
      (SELECT md5(COALESCE(string_agg(id || '|' || read::text, ',' ORDER BY id), '')) FROM notifications) || ':' ||
      (SELECT md5(COALESCE(string_agg(id || '|' || paid::text, ',' ORDER BY id), '')) FROM bills) || ':' ||
      (SELECT COUNT(*)::text FROM messages) || ':' ||
      (SELECT COALESCE(MAX(updated_at)::text, '') FROM conversations) AS v
  `);
  return String(result.rows[0].v);
}

const API_INFO = {
  ok: true,
  service: "DomControl API (Neon Functions)",
  description: "Облачный REST API платформы DomControl для сайта, Android и приложения Python + PySide6",
  health: "/api/health",
  endpoints: {
    login: "POST /api/auth/login",
    bootstrap: "GET /api/bootstrap",
    events: "GET /api/events?token=...",
    ai: "POST /api/ai/chat",
  },
  site: "https://domcontrol-chi.vercel.app",
  repository: "https://github.com/byegan228-hash/domcontrol",
};

app.get("/", (c) => c.json(API_INFO));
app.get("/api", (c) => c.json(API_INFO));
app.get("/api/", (c) => c.json(API_INFO));

app.get("/api/health", async (c) => {
  await ready;
  const db = await pool.query("SELECT 1");
  return c.json({ ok: db.rowCount === 1, service: "DomControl API (Neon Functions)", time: new Date().toISOString() });
});

app.post("/api/auth/login", async (c) => {
  await ready;
  const body = await c.req.json().catch(() => ({}));
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const result = await pool.query("SELECT * FROM users WHERE lower(email) = $1", [email]);
  const user = result.rows[0];
  if (!user || hash(password, user.salt) !== user.password_hash) {
    return c.json({ error: "Неверная почта или пароль" }, 401);
  }
  return c.json({ token: tokenFor(user), user: publicUser(user) });
});

app.post("/api/auth/register", async (c) => {
  await ready;
  const body = await c.req.json().catch(() => ({}));
  const email = String(body.email ?? "").trim().toLowerCase();
  if (!email || !body.password || String(body.password).length < 6) {
    return c.json({ error: "Заполните почту и пароль (минимум 6 символов)" }, 400);
  }
  const exists = await pool.query("SELECT id FROM users WHERE lower(email) = $1", [email]);
  if (exists.rows[0]) return c.json({ error: "Аккаунт с такой почтой уже существует" }, 409);
  const salt = crypto.randomBytes(16).toString("hex");
  const id = `res-${crypto.randomUUID()}`;
  const result = await pool.query(
    `INSERT INTO users (id,email,password_hash,salt,first_name,last_name,phone,role,complex_id,apartment,position)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
    [id, email, hash(String(body.password), salt), salt, String(body.firstName ?? ""), String(body.lastName ?? ""),
      String(body.phone ?? ""), "resident", body.complexId ?? "comfort", body.apartment ?? "", `Житель · кв. ${body.apartment ?? ""}`],
  );
  return c.json({ token: tokenFor(result.rows[0]), user: publicUser(result.rows[0]) });
});

app.get("/api/me", async (c) => {
  await ready;
  const user = await getUser(c);
  return user ? c.json({ user: publicUser(user) }) : c.json({ error: "Требуется вход" }, 401);
});

app.post("/api/residents", async (c) => {
  await ready;
  const staff = await getUser(c);
  if (!staff) return c.json({ error: "Требуется вход" }, 401);
  if (staff.role === "resident") return c.json({ error: "Нет доступа" }, 403);
  const body = await c.req.json().catch(() => ({}));
  const email = String(body.email ?? "").trim().toLowerCase();
  if (!email || !body.password) return c.json({ error: "Укажите почту и пароль" }, 400);
  const exists = await pool.query("SELECT id FROM users WHERE lower(email) = $1", [email]);
  if (exists.rows[0]) return c.json({ error: "Аккаунт с такой почтой уже существует" }, 409);
  const salt = crypto.randomBytes(16).toString("hex");
  const id = `res-${crypto.randomUUID()}`;
  const result = await pool.query(
    `INSERT INTO users (id,email,password_hash,salt,first_name,last_name,phone,role,complex_id,apartment,position)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
    [id, email, hash(String(body.password), salt), salt, String(body.firstName ?? ""), String(body.lastName ?? ""),
      String(body.phone ?? ""), "resident", body.complexId ?? "comfort", body.apartment ?? "", `Житель · кв. ${body.apartment ?? ""}`],
  );
  return c.json({ user: publicUser(result.rows[0]) });
});

app.get("/api/bootstrap", async (c) => {
  await ready;
  const user = await getUser(c);
  if (!user) return c.json({ error: "Требуется вход" }, 401);
  return c.json(await bootstrap(user));
});

app.get("/api/events", async (c) => {
  await ready;
  const userId = verifyToken(c.req.query("token"));
  if (!userId) return c.text("Требуется вход", 401);
  return streamSSE(c, async (stream) => {
    let last = await version();
    await stream.writeSSE({ event: "ready", data: "ok" });
    let closed = false;
    stream.onAbort(() => { closed = true; });
    while (!closed) {
      await stream.sleep(3000);
      if (closed) break;
      const next = await version();
      if (next !== last) {
        last = next;
        await stream.writeSSE({ event: "change", data: String(Date.now()) });
      } else {
        await stream.writeSSE({ event: "ping", data: "1" });
      }
    }
  });
});

app.post("/api/requests", async (c) => {
  await ready;
  const user = await getUser(c);
  if (!user) return c.json({ error: "Требуется вход" }, 401);
  const body = await c.req.json().catch(() => ({}));
  const isStaff = user.role !== "resident";
  const id = `DC-${Date.now().toString().slice(-6)}`;
  const history = [{ id: crypto.randomUUID(), date: "Только что", user: isStaff ? user.first_name : `${user.first_name} ${user.last_name}`, action: "Заявка создана" }];
  const result = await pool.query(
    `INSERT INTO requests
      (id,number,resident_id,resident_name,resident_phone,complex_id,apartment,address,category,title,description,priority,status,assignee_id,assignee_name,due_at,photos,comments,history)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19) RETURNING *`,
    [id, id, body.residentId ?? user.id, body.residentName ?? `${user.first_name} ${user.last_name}`,
      body.residentPhone ?? user.phone, body.complexId ?? user.complex_id, body.apartment ?? user.apartment,
      body.address ?? "", body.category ?? "Другое", body.title ?? "Заявка", body.description ?? "",
      body.priority ?? "medium", body.status ?? "new", body.assigneeId ?? null, body.assigneeName ?? "",
      body.dueAt ?? "Сегодня", JSON.stringify(body.photos ?? []), "[]", JSON.stringify(history)],
  );
  await pool.query(
    "INSERT INTO notifications (id,user_id,title,text,kind,read,target) VALUES ($1,$2,$3,$4,$5,$6,$7)",
    [crypto.randomUUID(), body.residentId ?? user.id, "Новая заявка", `${id} · ${body.title ?? ""}`, "request", false, "requests"],
  );
  return c.json({ request: requestDto(result.rows[0]) });
});

app.patch("/api/requests/:id", async (c) => {
  await ready;
  const user = await getUser(c);
  if (!user) return c.json({ error: "Требуется вход" }, 401);
  const body = await c.req.json().catch(() => ({}));
  const current = (await pool.query("SELECT * FROM requests WHERE id = $1", [c.req.param("id")])).rows[0];
  if (!current) return c.json({ error: "Заявка не найдена" }, 404);
  const conditions: string[] = [];
  const values: any[] = [];
  let i = 1;
  const map: Record<string, string> = { status: "status", priority: "priority", assigneeId: "assignee_id", assigneeName: "assignee_name", dueAt: "due_at", title: "title", description: "description" };
  for (const [key, column] of Object.entries(map)) {
    if (body[key] !== undefined) {
      conditions.push(`${column} = $${i++}`);
      values.push(body[key]);
    }
  }
  if (body.action) {
    const history = current.history ?? [];
    history.unshift({ id: crypto.randomUUID(), date: "Только что", user: `${user.first_name} ${user.last_name}`, action: body.action });
    conditions.push(`history = $${i++}`);
    values.push(JSON.stringify(history));
  }
  if (!conditions.length) return c.json({ request: requestDto(current) });
  conditions.push("updated_at = now()");
  values.push(c.req.param("id"));
  const result = await pool.query(`UPDATE requests SET ${conditions.join(", ")} WHERE id = $${i} RETURNING *`, values);
  return c.json({ request: requestDto(result.rows[0]) });
});

app.post("/api/bills/:id/pay", async (c) => {
  await ready;
  const user = await getUser(c);
  if (!user) return c.json({ error: "Требуется вход" }, 401);
  const bill = (await pool.query("SELECT * FROM bills WHERE id = $1", [c.req.param("id")])).rows[0];
  if (!bill) return c.json({ error: "Счёт не найден" }, 404);
  if (user.role === "resident" && bill.user_id !== user.id) return c.json({ error: "Нет доступа" }, 403);
  const body = await c.req.json().catch(() => ({}));
  const paidDate = new Date().toLocaleDateString("ru-RU");
  const method = String(body.method ?? "Банковская карта");
  const result = await pool.query("UPDATE bills SET paid = true, paid_date = $1, method = $2 WHERE id = $3 RETURNING *", [paidDate, method, bill.id]);
  await pool.query(
    `INSERT INTO payments (id,user_id,apartment,resident,complex_id,type,amount,date,status,period)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [`TX-${crypto.randomUUID().slice(0, 8).toUpperCase()}`, bill.user_id, bill.apartment, bill.resident_name, bill.complex_id, "payment", bill.amount, paidDate, "paid", bill.period],
  );
  await pool.query(
    "INSERT INTO notifications (id,user_id,title,text,kind,read,target) VALUES ($1,$2,$3,$4,$5,$6,$7)",
    [crypto.randomUUID(), bill.user_id, "Платёж принят", `${bill.period} · ${Number(bill.amount).toLocaleString("ru-RU")} ₸`, "payment", false, "finance"],
  );
  return c.json({ bill: billDto(result.rows[0]) });
});

app.post("/api/meters", async (c) => {
  await ready;
  const user = await getUser(c);
  if (!user) return c.json({ error: "Требуется вход" }, 401);
  const body = await c.req.json().catch(() => ({}));
  const period = String(body.month ?? body.period ?? "");
  if (!period) return c.json({ error: "Не указан месяц" }, 400);
  const result = await pool.query(
    `INSERT INTO meters (id,user_id,period,cold,hot,power) VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (user_id,period) DO UPDATE SET cold = excluded.cold, hot = excluded.hot, power = excluded.power
     RETURNING *`,
    [`${user.id}-${period}`, user.id, period, body.cold ?? null, body.hot ?? null, body.power ?? null],
  );
  return c.json({ meter: meterDto(result.rows[0]) });
});

app.patch("/api/notifications/:id/read", async (c) => {
  await ready;
  const user = await getUser(c);
  if (!user) return c.json({ error: "Требуется вход" }, 401);
  if (c.req.param("id") === "all") {
    await pool.query("UPDATE notifications SET read = true WHERE user_id = $1", [user.id]);
  } else {
    await pool.query("UPDATE notifications SET read = true WHERE id = $1 AND user_id = $2", [c.req.param("id"), user.id]);
  }
  return c.json({ ok: true });
});

app.post("/api/feedback", async (c) => {
  await ready;
  const user = await getUser(c);
  if (!user) return c.json({ error: "Требуется вход" }, 401);
  const body = await c.req.json().catch(() => ({}));
  await pool.query(
    "INSERT INTO feedback (id,user_id,author_name,contact,kind,text) VALUES ($1,$2,$3,$4,$5,$6)",
    [crypto.randomUUID(), user.id, body.author ?? "", body.contact ?? "", body.kind ?? "other", String(body.text ?? "")],
  );
  return c.json({ ok: true });
});

app.post("/api/parking", async (c) => {
  await ready;
  const user = await getUser(c);
  if (!user) return c.json({ error: "Требуется вход" }, 401);
  if (user.role === "resident") return c.json({ error: "Нет доступа" }, 403);
  const body = await c.req.json().catch(() => ({}));
  const id = `p-${crypto.randomUUID()}`;
  const result = await pool.query(
    `INSERT INTO parking_spaces (id,complex_id,number,apartment,owner,car,status)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [id, user.complex_id ?? body.complexId ?? "comfort", String(body.number ?? ""), body.apartment ?? "—", body.owner ?? "—", body.car ?? "—", body.status ?? "free"],
  );
  return c.json({ space: parkingDto(result.rows[0]) });
});

app.patch("/api/parking/:id", async (c) => {
  await ready;
  const user = await getUser(c);
  if (!user) return c.json({ error: "Требуется вход" }, 401);
  if (user.role === "resident") return c.json({ error: "Нет доступа" }, 403);
  const body = await c.req.json().catch(() => ({}));
  const result = await pool.query(
    `UPDATE parking_spaces SET
      status = COALESCE($1, status), owner = COALESCE($2, owner),
      car = COALESCE($3, car), apartment = COALESCE($4, apartment)
     WHERE id = $5 RETURNING *`,
    [body.status ?? null, body.owner ?? null, body.car ?? null, body.apartment ?? null, c.req.param("id")],
  );
  if (!result.rows[0]) return c.json({ error: "Место не найдено" }, 404);
  return c.json({ space: parkingDto(result.rows[0]) });
});

app.post("/api/cleaning", async (c) => {
  await ready;
  const user = await getUser(c);
  if (!user) return c.json({ error: "Требуется вход" }, 401);
  if (user.role === "resident") return c.json({ error: "Нет доступа" }, 403);
  const body = await c.req.json().catch(() => ({}));
  const id = `cl-${crypto.randomUUID()}`;
  const result = await pool.query(
    `INSERT INTO cleaning_tasks (id,complex_id,zone,employee,date,time,work,status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [id, user.complex_id ?? body.complexId ?? "comfort", String(body.zone ?? "Новая зона"), body.employee ?? "Не назначен", body.date ?? new Date().toLocaleDateString("ru-RU"), body.time ?? "09:00–10:00", body.work ?? "Плановая уборка", body.status ?? "planned"],
  );
  return c.json({ task: cleaningDto(result.rows[0]) });
});

app.patch("/api/cleaning/:id", async (c) => {
  await ready;
  const user = await getUser(c);
  if (!user) return c.json({ error: "Требуется вход" }, 401);
  if (user.role === "resident") return c.json({ error: "Нет доступа" }, 403);
  const body = await c.req.json().catch(() => ({}));
  const result = await pool.query(
    "UPDATE cleaning_tasks SET status = COALESCE($1, status) WHERE id = $2 RETURNING *",
    [body.status ?? null, c.req.param("id")],
  );
  if (!result.rows[0]) return c.json({ error: "Задание не найдено" }, 404);
  return c.json({ task: cleaningDto(result.rows[0]) });
});

app.post("/api/announcements", async (c) => {
  await ready;
  const user = await getUser(c);
  if (!user) return c.json({ error: "Требуется вход" }, 401);
  if (user.role === "resident") return c.json({ error: "Нет доступа" }, 403);
  const body = await c.req.json().catch(() => ({}));
  const result = await pool.query(
    `INSERT INTO announcements (id,complex_id,title,text,kind,published,author_name)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [crypto.randomUUID(), user.complex_id ?? body.complexId ?? "comfort", String(body.title ?? "Объявление"), String(body.text ?? ""), body.kind ?? "work", body.published !== false, `${user.first_name} ${user.last_name}`],
  );
  return c.json({ announcement: announcementDto(result.rows[0]) });
});

app.patch("/api/announcements/:id", async (c) => {
  await ready;
  const user = await getUser(c);
  if (!user) return c.json({ error: "Требуется вход" }, 401);
  if (user.role === "resident") return c.json({ error: "Нет доступа" }, 403);
  const body = await c.req.json().catch(() => ({}));
  const result = await pool.query(
    `UPDATE announcements SET
      title = COALESCE($1, title), text = COALESCE($2, text),
      kind = COALESCE($3, kind), published = COALESCE($4, published)
     WHERE id = $5 RETURNING *`,
    [body.title ?? null, body.text ?? null, body.kind ?? null, body.published ?? null, c.req.param("id")],
  );
  if (!result.rows[0]) return c.json({ error: "Объявление не найдено" }, 404);
  return c.json({ announcement: announcementDto(result.rows[0]) });
});

app.post("/api/messages", async (c) => {
  await ready;
  const user = await getUser(c);
  if (!user) return c.json({ error: "Требуется вход" }, 401);
  const body = await c.req.json().catch(() => ({}));
  const text = String(body.text ?? "").trim();
  if (!text) return c.json({ error: "Сообщение пустое" }, 400);

  let conversation: any = null;
  const requestedId = body.conversationId ? String(body.conversationId) : "";

  if (requestedId) {
    const found = await pool.query("SELECT * FROM conversations WHERE id = $1", [requestedId]);
    conversation = found.rows[0];
    if (!conversation) return c.json({ error: "Диалог не найден" }, 404);
    if (!conversation.is_general) {
      if (user.role === "resident" && conversation.resident_id !== user.id) {
        return c.json({ error: "Нет доступа" }, 403);
      }
      if (user.role !== "resident" && user.complex_id && conversation.complex_id !== user.complex_id) {
        return c.json({ error: "Нет доступа" }, 403);
      }
    }
  } else if (user.role === "resident") {
    const found = await pool.query(
      "SELECT * FROM conversations WHERE resident_id = $1 ORDER BY updated_at DESC LIMIT 1",
      [user.id],
    );
    conversation = found.rows[0] ?? null;
    if (!conversation) {
      const id = `conv-${crypto.randomUUID()}`;
      const inserted = await pool.query(
        `INSERT INTO conversations (id,complex_id,resident_id,title,subtitle,resident_title,resident_subtitle)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
        [
          id,
          user.complex_id ?? "comfort",
          user.id,
          `${user.first_name} ${user.last_name}`,
          `Житель · кв. ${user.apartment ?? "—"}`,
          "Управляющая компания",
          "Диспетчер · отвечает с 8:00 до 20:00",
        ],
      );
      conversation = inserted.rows[0];
    }
  } else {
    const recipient = String(body.recipient ?? "").trim() || "Новый диалог";
    const matched = await pool.query(
      `SELECT id, apartment FROM users
       WHERE role = 'resident' AND lower(first_name || ' ' || last_name) = lower($1)
       LIMIT 1`,
      [recipient],
    );
    const residentId = matched.rows[0]?.id ?? null;
    const id = `conv-${crypto.randomUUID()}`;
    const inserted = await pool.query(
      `INSERT INTO conversations (id,complex_id,resident_id,title,subtitle,resident_title,resident_subtitle)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [
        id,
        user.complex_id ?? "comfort",
        residentId,
        recipient,
        residentId ? `Житель · кв. ${matched.rows[0].apartment ?? "—"}` : "Новый диалог",
        residentId ? "Управляющая компания" : null,
        residentId ? "Диспетчер · отвечает с 8:00 до 20:00" : null,
      ],
    );
    conversation = inserted.rows[0];
  }

  await pool.query(
    `INSERT INTO messages (id,conversation_id,sender_id,sender_name,text)
     VALUES ($1,$2,$3,$4,$5)`,
    [
      `msg-${crypto.randomUUID()}`,
      conversation.id,
      user.id,
      `${user.first_name} ${user.last_name}`,
      text,
    ],
  );
  await pool.query("UPDATE conversations SET updated_at = now() WHERE id = $1", [conversation.id]);
  const messages = (
    await pool.query("SELECT * FROM messages WHERE conversation_id = $1 ORDER BY created_at", [conversation.id])
  ).rows;
  return c.json({
    conversation: conversationDto(conversation, messages, user),
    message: messageDto(messages[messages.length - 1], user.id),
  });
});

app.patch("/api/me", async (c) => {
  await ready;
  const user = await getUser(c);
  if (!user) return c.json({ error: "Требуется вход" }, 401);
  const body = await c.req.json().catch(() => ({}));
  const firstName = String(body.firstName ?? user.first_name).trim();
  const lastName = String(body.lastName ?? user.last_name).trim();
  const phone = String(body.phone ?? user.phone ?? "").trim();
  const email = String(body.email ?? user.email).trim().toLowerCase();
  const apartment = body.apartment === undefined ? user.apartment : String(body.apartment).trim();
  if (!firstName || !lastName) return c.json({ error: "Укажите имя и фамилию" }, 400);
  if (!email.includes("@")) return c.json({ error: "Неверная почта" }, 400);
  const taken = await pool.query("SELECT id FROM users WHERE lower(email) = $1 AND id <> $2", [email, user.id]);
  if (taken.rows[0]) return c.json({ error: "Эта почта уже занята" }, 409);
  const result = await pool.query(
    `UPDATE users SET first_name = $1, last_name = $2, phone = $3, email = $4, apartment = $5
     WHERE id = $6 RETURNING *`,
    [firstName, lastName, phone, email, apartment, user.id],
  );
  return c.json({ user: publicUser(result.rows[0]) });
});

app.patch("/api/me/password", async (c) => {
  await ready;
  const user = await getUser(c);
  if (!user) return c.json({ error: "Требуется вход" }, 401);
  const body = await c.req.json().catch(() => ({}));
  const current = String(body.current ?? "");
  const next = String(body.next ?? "");
  if (hash(current, user.salt) !== user.password_hash) {
    return c.json({ error: "Текущий пароль неверен" }, 400);
  }
  if (next.length < 6) return c.json({ error: "Новый пароль — минимум 6 символов" }, 400);
  const salt = crypto.randomBytes(16).toString("hex");
  await pool.query("UPDATE users SET password_hash = $1, salt = $2 WHERE id = $3", [
    hash(next, salt),
    salt,
    user.id,
  ]);
  return c.json({ ok: true });
});

app.patch("/api/permissions", async (c) => {
  await ready;
  const user = await getUser(c);
  if (!user) return c.json({ error: "Требуется вход" }, 401);
  if (user.role !== "superadmin") return c.json({ error: "Нет доступа" }, 403);
  const body = await c.req.json().catch(() => ({}));
  const roles = ["superadmin", "director", "manager", "dispatcher", "accountant", "technician", "resident"];
  const role = String(body.role ?? "");
  const permission = String(body.permission ?? "");
  if (!roles.includes(role) || !permission) return c.json({ error: "Неверные данные" }, 400);
  const result = await pool.query(
    `INSERT INTO role_permissions (role, permission, allowed) VALUES ($1,$2,$3)
     ON CONFLICT (role, permission) DO UPDATE SET allowed = EXCLUDED.allowed
     RETURNING role, permission, allowed`,
    [role, permission, Boolean(body.allowed)],
  );
  return c.json({ permission: result.rows[0] });
});

app.patch("/api/users/:id/role", async (c) => {
  await ready;
  const user = await getUser(c);
  if (!user) return c.json({ error: "Требуется вход" }, 401);
  if (user.role !== "superadmin") return c.json({ error: "Нет доступа" }, 403);
  const id = c.req.param("id");
  if (id === user.id) return c.json({ error: "Нельзя изменить собственную роль" }, 400);
  const body = await c.req.json().catch(() => ({}));
  const roles = ["superadmin", "director", "manager", "dispatcher", "accountant", "technician", "resident"];
  const role = String(body.role ?? "");
  if (!roles.includes(role)) return c.json({ error: "Неверная роль" }, 400);
  const result = await pool.query(
    "UPDATE users SET role = $1 WHERE id = $2 RETURNING *",
    [role, id],
  );
  if (!result.rows[0]) return c.json({ error: "Пользователь не найден" }, 404);
  return c.json({ user: directoryDto(result.rows[0]) });
});

app.get("/api/demo-accounts", async (c) => {
  await ready;
  const emails = [
    "admin@domcontrol.kz",
    "director@domcontrol.kz",
    "manager@domcontrol.kz",
    "dispatcher@domcontrol.kz",
    "accountant@domcontrol.kz",
    "technician@domcontrol.kz",
    "resident@domcontrol.kz",
  ];
  const rows = (
    await pool.query(
      `SELECT email, first_name, last_name, role, position FROM users
       WHERE lower(email) = ANY($1::text[]) ORDER BY created_at`,
      [emails],
    )
  ).rows;
  return c.json({
    accounts: rows.map((row) => ({
      email: row.email,
      firstName: row.first_name,
      lastName: row.last_name,
      role: row.role,
      position: row.position,
    })),
  });
});

app.post("/api/bills", async (c) => {
  await ready;
  const user = await getUser(c);
  if (!user) return c.json({ error: "Требуется вход" }, 401);
  if (user.role === "resident") return c.json({ error: "Нет доступа" }, 403);
  const body = await c.req.json().catch(() => ({}));
  const amount = Number(body.amount);
  const resident = String(body.resident ?? "").trim();
  const apartment = String(body.apartment ?? "").trim();
  const complexId = String(body.complexId ?? user.complex_id ?? "comfort");
  const period = String(body.period ?? "Текущий месяц");
  if (!resident || !apartment || !(amount > 0)) {
    return c.json({ error: "Укажите жителя, квартиру и сумму" }, 400);
  }
  const owner = await pool.query(
    "SELECT id FROM users WHERE apartment = $1 AND complex_id = $2 LIMIT 1",
    [apartment, complexId],
  );
  const id = `CH-${crypto.randomUUID()}`;
  const now = new Date();
  const periodKey = String(
    body.periodKey ??
      `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`,
  );
  const result = await pool.query(
    `INSERT INTO bills
      (id,user_id,complex_id,apartment,resident_name,period,period_key,amount,paid,services)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,false,$9) RETURNING *`,
    [
      id,
      owner.rows[0]?.id ?? null,
      complexId,
      apartment,
      resident,
      period,
      periodKey,
      amount,
      JSON.stringify(body.services ?? []),
    ],
  );
  return c.json({ bill: billDto(result.rows[0]) });
});

const AI_SYSTEM_PROMPT = `Ты — ИИ-помощник платформы DomControl для управления жилыми комплексами.
Отвечай кратко, по-русски, по делу, используя только данные из контекста ниже.
Если данных недостаточно — скажи об этом и предложи, куда перейти в приложении.
Не придумывай суммы, номера заявок и статусы, которых нет в контексте.`;

function buildAiContext(data: any): string {
  const requests = data.requests ?? [];
  const active = requests.filter((r: any) =>
    ["new", "accepted", "assigned", "inProgress", "waitingMaterials"].includes(r.status),
  );
  const done = requests.filter((r: any) => r.status === "completed" || r.status === "closed");
  const bills = data.bills ?? [];
  const charged = bills.reduce((s: number, b: any) => s + Number(b.amount || 0), 0);
  const paid = bills.filter((b: any) => b.paid).reduce((s: number, b: any) => s + Number(b.amount || 0), 0);
  const debt = charged - paid;
  const parking = data.parkingSpaces ?? [];
  const cleaning = data.cleaningTasks ?? [];
  const announcements = data.announcements ?? [];
  const meters = data.meters ?? [];
  const lines = [
    `Пользователь: ${data.user?.firstName ?? ""} ${data.user?.lastName ?? ""}, роль: ${data.user?.role ?? ""}, ЖК: ${data.user?.complexId ?? "все"}, квартира: ${data.user?.apartment ?? "—"}.`,
    `Заявок: всего ${requests.length}, активных ${active.length}, выполнено ${done.length}. Последние: ${requests.slice(0, 5).map((r: any) => `${r.id} — ${r.title} (${r.status})`).join("; ") || "нет"}.`,
    `Счета: всего ${bills.length}, начислено ${charged} ₸, оплачено ${paid} ₸, долг ${debt} ₸.`,
    `Парковка: всего ${parking.length}, свободно ${parking.filter((p: any) => p.status === "free").length}, занято ${parking.filter((p: any) => p.status === "occupied").length}.`,
    `Уборка: всего ${cleaning.length}, выполнено ${cleaning.filter((c: any) => c.status === "completed").length}, запланировано ${cleaning.filter((c: any) => c.status === "planned").length}.`,
    `Объявления (последние): ${announcements.slice(0, 4).map((a: any) => a.title).join("; ") || "нет"}.`,
    `Показания счётчиков: ${meters.length ? meters.slice(0, 2).map((m: any) => `${m.month}: холодная ${m.cold ?? "—"}, горячая ${m.hot ?? "—"}, свет ${m.power ?? "—"}`).join("; ") : "нет"}.`,
    `Диалогов в чате: ${(data.conversations ?? []).length}.`,
  ];
  return lines.join("\n");
}

function aiMessages(system: string, history: any[], message: string) {
  return [
    { role: "system", content: system },
    ...(history ?? [])
      .filter((item: any) => item && (item.role === "user" || item.role === "assistant"))
      .slice(-8)
      .map((item: any) => ({ role: item.role, content: String(item.content ?? "").slice(0, 2000) })),
    { role: "user", content: message },
  ];
}

async function callOpenAiCompatible(
  baseUrl: string,
  apiKey: string,
  model: string,
  system: string,
  history: any[],
  message: string,
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(`${baseUrl.replace(/\/+$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: aiMessages(system, history, message),
        temperature: 0.3,
        max_tokens: 600,
      }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`AI HTTP ${response.status}`);
    const json: any = await response.json();
    return String(json.choices?.[0]?.message?.content ?? "").trim();
  } finally {
    clearTimeout(timer);
  }
}

async function callGemini(system: string, history: any[], message: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY || "";
  if (!key) throw new Error("Gemini не настроен");
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const contents = [
    ...(history ?? [])
      .filter((item: any) => item && (item.role === "user" || item.role === "assistant"))
      .slice(-8)
      .map((item: any) => ({ role: item.role === "assistant" ? "model" : "user", parts: [{ text: String(item.content ?? "") }] })),
    { role: "user", parts: [{ text: message }] },
  ];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: system }] },
          contents,
          generationConfig: { temperature: 0.3, maxOutputTokens: 600 },
        }),
        signal: controller.signal,
      },
    );
    if (!response.ok) throw new Error(`Gemini HTTP ${response.status}`);
    const json: any = await response.json();
    return String(json.candidates?.[0]?.content?.parts?.map((p: any) => p.text ?? "").join("") ?? "").trim();
  } finally {
    clearTimeout(timer);
  }
}

async function callAiProvider(
  system: string,
  history: any[],
  message: string,
): Promise<{ reply: string; model: string }> {
  const attempts: (() => Promise<{ reply: string; model: string }>)[] = [];

  const gatewayBase = (process.env.NEON_AI_GATEWAY_BASE_URL || "").replace(/\/+$/, "");
  const gatewayToken = process.env.NEON_AI_GATEWAY_TOKEN || "";
  if (gatewayBase && gatewayToken) {
    const model = process.env.AI_MODEL || "gpt-5-mini";
    attempts.push(async () => ({
      reply: await callOpenAiCompatible(`${gatewayBase}/v1`, gatewayToken, model, system, history, message),
      model,
    }));
  }
  if (process.env.GROQ_API_KEY) {
    const model = process.env.GROQ_MODEL || "qwen/qwen3.8-27b";
    attempts.push(async () => ({
      reply: await callOpenAiCompatible("https://api.groq.com/openai/v1", process.env.GROQ_API_KEY!, model, system, history, message),
      model,
    }));
  }
  if (process.env.OPENROUTER_API_KEY) {
    const model = process.env.OPENROUTER_MODEL || "meta-llama/llama-3.3-70b-instruct:free";
    attempts.push(async () => ({
      reply: await callOpenAiCompatible("https://openrouter.ai/api/v1", process.env.OPENROUTER_API_KEY!, model, system, history, message),
      model,
    }));
  }
  if (process.env.GEMINI_API_KEY) {
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    attempts.push(async () => ({ reply: await callGemini(system, history, message), model }));
  }

  let lastError: unknown = new Error("AI-провайдеры не настроены");
  for (const attempt of attempts) {
    try {
      const result = await attempt();
      if (result.reply) return result;
    } catch (error) {
      lastError = error;
      console.error("AI provider fallback:", error instanceof Error ? error.message : String(error));
    }
  }
  throw lastError;
}

function localAiAssistant(message: string, data: any): string {
  const text = message.toLowerCase();
  const requests = data.requests ?? [];
  const active = requests.filter((r: any) =>
    ["new", "accepted", "assigned", "inProgress", "waitingMaterials"].includes(r.status),
  );
  const done = requests.filter((r: any) => r.status === "completed" || r.status === "closed");
  const bills = data.bills ?? [];
  const charged = bills.reduce((s: number, b: any) => s + Number(b.amount || 0), 0);
  const paid = bills.filter((b: any) => b.paid).reduce((s: number, b: any) => s + Number(b.amount || 0), 0);
  const debt = charged - paid;
  const parking = data.parkingSpaces ?? [];
  const cleaning = data.cleaningTasks ?? [];
  const announcements = data.announcements ?? [];
  const meters = data.meters ?? [];
  const money = (v: number) => `${Math.round(v).toLocaleString("ru-RU")} ₸`;

  if (/^(привет|здравствуй|добрый|салам|сәлем)/.test(text)) {
    return `Здравствуйте! Я ИИ-помощник DomControl. Могу подсказать по заявкам, счетам, парковке, уборке, объявлениям и показаниям. Что вас интересует?`;
  }
  if (/(что ты умеешь|помощь|что можешь|как пользоваться)/.test(text)) {
    return "Я умею: показывать сводку по заявкам, сумму начислений и долг, свободные места на парковке, задания по уборке, последние объявления и показания счётчиков. Спросите, например: «Сколько открытых заявок?» или «Какая задолженность?».";
  }
  if (/(заяв|обращен|задач|задан|ремонт|мастер|протечк)/.test(text)) {
    const list = requests.slice(0, 4).map((r: any) => `• ${r.id} — ${r.title} (${r.status})`).join("\n");
    return `По заявкам: всего ${requests.length}, активных ${active.length}, выполнено ${done.length}.\n${list || "Заявок пока нет."}`;
  }
  if (/(долг|задолж|оплат|счет|счёт|баланс|финанс|начисл|тариф)/.test(text)) {
    return `Начислено ${money(charged)}, оплачено ${money(paid)}, задолженность ${money(debt)}. Счетов: ${bills.length}.`;
  }
  if (/(парков|машин|авто|мест)/.test(text)) {
    const free = parking.filter((p: any) => p.status === "free").length;
    const occupied = parking.filter((p: any) => p.status === "occupied").length;
    const mine = parking.find((p: any) => p.apartment && p.apartment === data.user?.apartment);
    return `На парковке ${parking.length} мест: свободно ${free}, занято ${occupied}.${mine ? ` Ваше место: ${mine.number}.` : ""}`;
  }
  if (/(уборк|клининг|чист)/.test(text)) {
    const completed = cleaning.filter((c: any) => c.status === "completed").length;
    return `Заданий по уборке: ${cleaning.length}, выполнено ${completed}, в работе ${cleaning.filter((c: any) => c.status === "inProgress").length}.`;
  }
  if (/(объявлен|новост|собрани|тариф)/.test(text)) {
    const list = announcements.slice(0, 3).map((a: any) => `• ${a.title}`).join("\n");
    return `Последние объявления:\n${list || "Объявлений пока нет."}`;
  }
  if (/(метр|показан|счетчик|счётчик|расход)/.test(text)) {
    if (!meters.length) return "Показаний счётчиков пока нет. Передайте их в разделе «Коммунальные услуги».";
    const m = meters[0];
    const prev = meters[1];
    const diff = (a: any, b: any) => (a != null && b != null ? Number(a) - Number(b) : null);
    const c = diff(m.cold, prev?.cold), h = diff(m.hot, prev?.hot), p = diff(m.power, prev?.power);
    return `Показания за ${m.month}: холодная ${m.cold ?? "—"}, горячая ${m.hot ?? "—"}, свет ${m.power ?? "—"}.${prev ? ` Расход: вода ${c ?? "—"}, горячая ${h ?? "—"}, свет ${p ?? "—"}.` : ""}`;
  }
  if (/(сообщен|чат|диалог)/.test(text)) {
    return `Диалогов: ${(data.conversations ?? []).length}. Откройте раздел «Сообщения», чтобы написать в УК или общий чат.`;
  }
  if (/(профил|аккаунт|почт|телефон|имя)/.test(text)) {
    return `Профиль: ${data.user?.firstName ?? ""} ${data.user?.lastName ?? ""}, ${data.user?.email ?? ""}, телефон ${data.user?.phone ?? "—"}. Изменить данные можно в «Настройках».`;
  }
  return `Кратко по вашему ЖК: активных заявок ${active.length}, задолженность ${money(debt)}, свободных мест на парковке ${parking.filter((p: any) => p.status === "free").length}. Спросите про заявки, счета, парковку, уборку или объявления.`;
}

app.post("/api/ai/chat", async (c) => {
  await ready;
  const user = await getUser(c);
  if (!user) return c.json({ error: "Требуется вход" }, 401);
  const body = await c.req.json().catch(() => ({}));
  const message = String(body.message ?? "").trim();
  if (!message) return c.json({ error: "Введите сообщение" }, 400);
  const data = await bootstrap(user);
  const context = buildAiContext(data);
  const language = body.language === "KZ" ? " Отвечай на казахском языке." : "";
  let reply = "";
  let source = "local";
  let model = "local";
  try {
    const result = await callAiProvider(AI_SYSTEM_PROMPT + language + "\n\nДанные:\n" + context, body.history ?? [], message);
    reply = result.reply;
    model = result.model;
    if (reply) source = "gateway";
  } catch (error) {
    console.error("AI provider fallback:", error instanceof Error ? error.message : String(error));
  }
  if (!reply) reply = localAiAssistant(message, data);
  return c.json({ reply, source, model });
});

app.onError((error, c) => {
  console.error(error);
  return c.json({ error: "Внутренняя ошибка сервера" }, 500);
});

export default app;
