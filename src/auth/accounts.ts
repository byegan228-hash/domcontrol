import type { Role } from "../types";

/**
 * DEMO AUTHENTICATION
 * -------------------
 * Accounts and passwords live in the browser bundle and localStorage.
 * This is intentionally a demo so the project runs without a backend.
 * For a real multi-user product replace this module with Supabase Auth
 * (see README.md → «Продакшен»).
 */
export interface DemoAccount {
  id: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: Role;
  position: string;
  phone: string;
  complexId?: string;
  apartment?: string;
}

export interface RegistrationInput {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  password: string;
  complexName: string;
  apartment: string;
}

const REGISTERED_KEY = "dc-registered-accounts";
const SESSION_KEY = "dc-session";

const complexByName: Record<string, string> = {
  "Триумф Астаны": "comfort",
  "Бигвилль Поколение": "north",
  "Nexpo Classic Style": "altyn",
  Qasteev: "city",
  // Старые названия из прежней демо-версии — чтобы не терять уже созданные аккаунты.
  "Комфорт Сити": "comfort",
  "Северный Парк": "north",
  "Алтын Орда": "altyn",
  Городской: "city",
};

export const demoAccounts: DemoAccount[] = [
  {
    id: "u-admin",
    email: "admin@domcontrol.kz",
    password: "admin1234",
    firstName: "Никита",
    lastName: "Волков",
    role: "superadmin",
    position: "Администратор платформы",
    phone: "+7 701 000 00 01",
  },
  {
    id: "u-director",
    email: "director@domcontrol.kz",
    password: "demo1234",
    firstName: "Айдана",
    lastName: "Сеитова",
    role: "director",
    position: "Руководитель УК",
    phone: "+7 701 000 00 02",
  },
  {
    id: "u-manager",
    email: "manager@domcontrol.kz",
    password: "demo1234",
    firstName: "Саян",
    lastName: "Абдрахманов",
    role: "manager",
    position: "Управляющий ЖК «Триумф Астаны»",
    phone: "+7 701 000 00 03",
    complexId: "comfort",
  },
  {
    id: "u-dispatcher",
    email: "dispatcher@domcontrol.kz",
    password: "demo1234",
    firstName: "Алина",
    lastName: "Касенова",
    role: "dispatcher",
    position: "Диспетчер",
    phone: "+7 701 000 00 04",
  },
  {
    id: "u-accountant",
    email: "accountant@domcontrol.kz",
    password: "demo1234",
    firstName: "Мадина",
    lastName: "Орлова",
    role: "accountant",
    position: "Бухгалтер",
    phone: "+7 701 000 00 05",
  },
  {
    id: "emp-1",
    email: "technician@domcontrol.kz",
    password: "demo1234",
    firstName: "Данияр",
    lastName: "Нуртаев",
    role: "technician",
    position: "Сантехник · Триумф Астаны",
    phone: "+7 701 000 00 06",
    complexId: "comfort",
  },
  {
    id: "res-1",
    email: "resident@domcontrol.kz",
    password: "demo1234",
    firstName: "Айгерим",
    lastName: "Садыкова",
    role: "resident",
    position: "Житель · кв. 24-115",
    phone: "+7 707 123 45 67",
    complexId: "comfort",
    apartment: "24-115",
  },
];

export const demoPasswordHint = "Пароль: demo1234 · администратор: admin1234";

function readRegistered(): DemoAccount[] {
  try {
    const raw = localStorage.getItem(REGISTERED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeRegistered(accounts: DemoAccount[]) {
  localStorage.setItem(REGISTERED_KEY, JSON.stringify(accounts));
}

export function allAccounts(): DemoAccount[] {
  return [...demoAccounts, ...readRegistered()];
}

export function authenticate(email: string, password: string): DemoAccount | null {
  const normalized = email.trim().toLowerCase();
  const clean = password.trim();
  // Старые короткие пароли тоже принимаем — их могли запомнить или скопировать заранее.
  const alternatives = new Set([clean]);
  if (clean === "demo123") alternatives.add("demo1234");
  if (clean === "demo1234") alternatives.add("demo123");
  if (clean === "admin123") alternatives.add("admin1234");
  if (clean === "admin1234") alternatives.add("admin123");
  const account = allAccounts().find(
    (item) => item.email.toLowerCase() === normalized && alternatives.has(item.password),
  );
  return account ?? null;
}

export function registerResident(
  input: RegistrationInput,
): { ok: true; account: DemoAccount } | { ok: false; error: string } {
  const email = input.email.trim().toLowerCase();
  if (allAccounts().some((item) => item.email.toLowerCase() === email)) {
    return { ok: false, error: "Аккаунт с такой почтой уже существует" };
  }
  const account: DemoAccount = {
    id: `res-${Date.now()}`,
    email,
    password: input.password,
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    role: "resident",
    position: `Житель · кв. ${input.apartment.trim()}`,
    phone: input.phone.trim(),
    complexId: complexByName[input.complexName] ?? "comfort",
    apartment: input.apartment.trim(),
  };
  writeRegistered([...readRegistered(), account]);
  return { ok: true, account };
}

export function loadSession(): DemoAccount | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DemoAccount;
    if (!parsed?.email || !parsed?.role) return null;
    // Keep the session in sync with the account list (password/role edits).
    return allAccounts().find((item) => item.email === parsed.email) ?? parsed;
  } catch {
    return null;
  }
}

export function saveSession(account: DemoAccount) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(account));
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

export function initials(account: DemoAccount): string {
  return `${account.firstName[0] ?? ""}${account.lastName[0] ?? ""}`.toUpperCase();
}

export function fullName(account: DemoAccount): string {
  return `${account.firstName} ${account.lastName}`.trim();
}
