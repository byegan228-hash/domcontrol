import type {
  AnnouncementRecord,
  AppNotification,
  CleaningTask,
  Conversation,
  DirectoryUser,
  ParkingSpace,
  Payment,
  RolePermission,
  ServiceRequest,
} from "../types";
import type { Bill } from "../data/billing";
import type { MeterReading } from "../data/meters";

/**
 * Клиент общего сервера DomControl.
 *
 * Если VITE_API_URL не задан, приложение работает в демо-режиме на
 * localStorage. Если задан — все данные читаются и сохраняются на сервере,
 * а изменения приходят на другие устройства через SSE.
 */
const rawUrl = (import.meta.env.VITE_API_URL as string | undefined)?.trim() ?? "";
export const apiBase = rawUrl.replace(/\/+$/, "");
export const apiEnabled = Boolean(apiBase);

const TOKEN_KEY = "dc-api-token";

export function getApiToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? "";
  } catch {
    return "";
  }
}

export function setApiToken(token: string) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new Event("dc-api-auth"));
}

export interface ApiUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: string;
  complexId?: string;
  apartment?: string;
  position?: string;
}

export interface ApiBootstrap {
  user: ApiUser;
  requests: ServiceRequest[];
  bills: Bill[];
  payments: Payment[];
  meters: MeterReading[];
  notifications: AppNotification[];
  parkingSpaces: ParkingSpace[];
  cleaningTasks: CleaningTask[];
  announcements: AnnouncementRecord[];
  conversations: Conversation[];
  permissions: RolePermission[];
  directory: DirectoryUser[];
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getApiToken();
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${apiBase}${path}`, { ...init, headers });
  const text = await response.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!response.ok) {
    const message =
      data && typeof data === "object" && "error" in data
        ? String((data as { error: unknown }).error)
        : `Ошибка сервера (${response.status})`;
    throw new Error(message);
  }
  return data as T;
}

export const api = {
  enabled: apiEnabled,
  login: (email: string, password: string) =>
    request<{ token: string; user: ApiUser }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (input: Record<string, string>) =>
    request<{ token: string; user: ApiUser }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  me: () => request<{ user: ApiUser }>("/api/me"),
  createResident: (input: Record<string, string>) =>
    request<{ user: ApiUser }>("/api/residents", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  bootstrap: () => request<ApiBootstrap>("/api/bootstrap"),
  demoAccounts: () =>
    request<{
      accounts: {
        email: string;
        firstName: string;
        lastName: string;
        role: string;
        position?: string;
      }[];
    }>("/api/demo-accounts"),
  askAi: (input: {
    message: string;
    language?: string;
    history?: { role: "user" | "assistant"; content: string }[];
  }) =>
    request<{ reply: string; source: string; model: string }>("/api/ai/chat", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  addRequest: (input: Record<string, unknown>) =>
    request<{ request: ServiceRequest }>("/api/requests", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  updateRequest: (id: string, patch: Record<string, unknown>) =>
    request<{ request: ServiceRequest }>(`/api/requests/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),
  payBill: (id: string, method: string) =>
    request<{ bill: Bill }>(`/api/bills/${encodeURIComponent(id)}/pay`, {
      method: "POST",
      body: JSON.stringify({ method }),
    }),
  addBill: (input: {
    resident: string;
    apartment: string;
    complexId: string;
    amount: number;
    period: string;
    services?: unknown[];
  }) =>
    request<{ bill: Bill }>("/api/bills", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  saveMeters: (values: {
    month: string;
    cold: number | null;
    hot: number | null;
    power: number | null;
  }) =>
    request<{ meter: MeterReading }>("/api/meters", {
      method: "POST",
      body: JSON.stringify(values),
    }),
  markNotification: (id?: string) =>
    request<{ ok: boolean }>(`/api/notifications/${id ?? "all"}/read`, { method: "PATCH" }),
  feedback: (input: Record<string, unknown>) =>
    request<{ ok: boolean }>("/api/feedback", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  addParking: (input: Record<string, unknown>) =>
    request<{ space: ParkingSpace }>("/api/parking", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  updateParking: (id: string, patch: Record<string, unknown>) =>
    request<{ space: ParkingSpace }>(`/api/parking/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),
  addCleaning: (input: Record<string, unknown>) =>
    request<{ task: CleaningTask }>("/api/cleaning", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  updateCleaning: (id: string, patch: Record<string, unknown>) =>
    request<{ task: CleaningTask }>(`/api/cleaning/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),
  addAnnouncement: (input: Record<string, unknown>) =>
    request<{ announcement: AnnouncementRecord }>("/api/announcements", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  updateAnnouncement: (id: string, patch: Record<string, unknown>) =>
    request<{ announcement: AnnouncementRecord }>(
      `/api/announcements/${encodeURIComponent(id)}`,
      { method: "PATCH", body: JSON.stringify(patch) },
    ),
  sendMessage: (input: { conversationId?: string; text: string; recipient?: string }) =>
    request<{ conversation: Conversation }>("/api/messages", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  updateProfile: (input: {
    firstName: string;
    lastName: string;
    phone: string;
    email: string;
    apartment?: string;
  }) =>
    request<{ user: ApiUser }>("/api/me", {
      method: "PATCH",
      body: JSON.stringify(input),
    }),
  changePassword: (input: { current: string; next: string }) =>
    request<{ ok: boolean }>("/api/me/password", {
      method: "PATCH",
      body: JSON.stringify(input),
    }),
  updatePermission: (input: { role: string; permission: string; allowed: boolean }) =>
    request<{ permission: RolePermission }>("/api/permissions", {
      method: "PATCH",
      body: JSON.stringify(input),
    }),
  updateUserRole: (id: string, role: string) =>
    request<{ user: DirectoryUser }>(`/api/users/${encodeURIComponent(id)}/role`, {
      method: "PATCH",
      body: JSON.stringify({ role }),
    }),
};

export function subscribeApi(onChange: () => void) {
  if (!apiEnabled) return () => undefined;
  const token = getApiToken();
  if (!token) return () => undefined;
  const source = new EventSource(`${apiBase}/api/events?token=${encodeURIComponent(token)}`);
  source.addEventListener("change", onChange);
  return () => source.close();
}
