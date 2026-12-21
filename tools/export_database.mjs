// Экспорт схемы и данных Neon PostgreSQL в SQL-файлы (database/).
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, "..");
const { Client } = require(path.join(ROOT, "node_modules", "pg"));

const env = Object.fromEntries(
  fs.readFileSync(path.join(ROOT, ".env.local"), "utf8")
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith("#") && line.includes("="))
    .map((line) => {
      const i = line.indexOf("=");
      return [line.slice(0, i).trim(), line.slice(i + 1).trim().replace(/^"|"$/g, "")];
    }),
);

const TABLES = [
  "users", "requests", "bills", "payments", "meters", "notifications", "feedback",
  "parking_spaces", "cleaning_tasks", "announcements", "conversations", "messages",
  "role_permissions", "app_meta",
];

function literal(value) {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "NULL";
  if (value instanceof Date) return `'${value.toISOString()}'`;
  if (typeof value === "object") {
    return `'${JSON.stringify(value).replace(/'/g, "''")}'`;
  }
  return `'${String(value).replace(/'/g, "''")}'`;
}

const client = new Client({ connectionString: env.DATABASE_URL });
await client.connect();

let schemaSql = "-- DomControl: схема базы данных Neon PostgreSQL\n-- Сгенерировано автоматически из рабочей базы (14 таблиц)\n\nBEGIN;\n\n";
let dataSql = "-- DomControl: демонстрационные данные базы Neon PostgreSQL\n-- Сгенерировано автоматически из рабочей базы\n\nBEGIN;\n\n";

for (const table of TABLES) {
  const cols = await client.query(
    `SELECT a.attname, format_type(a.atttypid, a.atttypmod) AS type,
            a.attnotnull, pg_get_expr(d.adbin, d.adrelid) AS default_expr
     FROM pg_attribute a
     LEFT JOIN pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum
     WHERE a.attrelid = $1::regclass AND a.attnum > 0 AND NOT a.attisdropped
     ORDER BY a.attnum`, [`public.${table}`],
  );
  const cons = await client.query(
    `SELECT conname, pg_get_constraintdef(oid) AS def
     FROM pg_constraint WHERE conrelid = $1::regclass AND contype IN ('p','u')
     ORDER BY contype`, [`public.${table}`],
  );
  const lines = cols.rows.map((c) => {
    let line = `  "${c.attname}" ${c.type}`;
    if (c.attnotnull) line += " NOT NULL";
    if (c.default_expr) line += ` DEFAULT ${c.default_expr}`;
    return line;
  });
  for (const con of cons.rows) lines.push(`  CONSTRAINT "${con.conname}" ${con.def}`);
  schemaSql += `CREATE TABLE IF NOT EXISTS "${table}" (\n${lines.join(",\n")}\n);\n\n`;

  const orderCol = cols.rows[0].attname;
  const rows = await client.query(`SELECT * FROM "${table}" ORDER BY "${orderCol}"`);
  if (rows.rows.length) {
    const colNames = cols.rows.map((c) => `"${c.attname}"`).join(", ");
    for (const row of rows.rows) {
      const values = cols.rows.map((c) => literal(row[c.attname])).join(", ");
      dataSql += `INSERT INTO "${table}" (${colNames}) VALUES (${values});\n`;
    }
    dataSql += "\n";
  }
  console.log(table, "columns", cols.rows.length, "rows", rows.rows.length);
}

schemaSql += "COMMIT;\n";
dataSql += "COMMIT;\n";

const outDir = path.join(ROOT, "database");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "domcontrol_schema.sql"), schemaSql, "utf8");
fs.writeFileSync(path.join(outDir, "domcontrol_data.sql"), dataSql, "utf8");
fs.writeFileSync(
  path.join(outDir, "domcontrol_full.sql"),
  schemaSql.replace(/BEGIN;|COMMIT;/g, "") + "\n" + dataSql.replace(/BEGIN;|COMMIT;/g, ""),
  "utf8",
);
await client.end();
console.log("Database export complete:", outDir);
