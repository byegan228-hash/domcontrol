import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  cleaningTasks as demoCleaningTasks,
  employees as demoEmployees,
  initialNotifications,
  initialRequests,
  parkingSpaces as demoParkingSpaces,
  users as demoUsers,
} from "../data/demo";
import { buildBills, type Bill } from "../data/billing";
import {
  authenticate,
  clearSession,
  fullName,
  loadSession,
  registerResident,
  saveSession,
  type DemoAccount,
  type RegistrationInput,
} from "../auth/accounts";
import { useServerSession } from "../auth/useServerSession";
import { useApiBridge } from "./useApiBridge";
import { applyDomLanguage } from "../localization/translator";
import { loadMeterReadings, saveMeterReadings, type MeterReading } from "../data/meters";
import type {
  AnnouncementRecord,
  AppNotification,
  CleaningTask,
  Conversation,
  DirectoryUser,
  Language,
  ParkingSpace,
  Payment,
  RequestStatus,
  RolePermission,
  ServiceRequest,
  Role,
  Theme,
} from "../types";

const demoConversations: Conversation[] = [
  {
    id: "conv-general",
    name: "Общий чат",
    role: "Все жители и сотрудники",
    text: "Добро пожаловать в общий чат DomControl!",
    time: "09:00",
    unread: 0,
    messages: [
      {
        id: "m-general",
        text: "Добро пожаловать в общий чат DomControl! Здесь можно задать вопрос соседям, сотрудникам УК и управляющему.",
        mine: false,
        time: "09:00",
        sender: "Администрация",
      },
    ],
  },
  {
    id: "conv-uk",
    name: "Айгерим Садыкова",
    role: "Житель · кв. 24-115",
    text: "Спасибо, специалист уже приехал.",
    time: "10:24",
    unread: 0,
    messages: [
      {
        id: "m1",
        text: "Здравствуйте! Подскажите, когда приедет специалист?",
        mine: false,
        time: "09:46",
      },
      {
        id: "m2",
        text: "Добрый день! Специалист назначен и будет у вас до 12:00.",
        mine: true,
        time: "09:50",
      },
      {
        id: "m3",
        text: "Спасибо, специалист уже приехал.",
        mine: false,
        time: "10:24",
      },
    ],
  },
  {
    id: "conv-tech",
    name: "Данияр Нуртаев",
    role: "Сантехник · Триумф Астаны",
    text: "Сегодня буду у вас после 14:00, дома кто-то будет?",
    time: "10:12",
    unread: 0,
    messages: [
      {
        id: "m4",
        text: "Сегодня буду у вас после 14:00, дома кто-то будет?",
        mine: false,
        time: "10:12",
      },
    ],
  },
];

interface Store {
  user: DemoAccount | null;
  role: Role;
  login: (
    email: string,
    password: string,
  ) => { ok: boolean; error?: string } | Promise<{ ok: boolean; error?: string }>;
  register: (
    input: RegistrationInput,
  ) => { ok: boolean; error?: string } | Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  language: Language;
  setLanguage: (language: Language) => void;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  requests: ServiceRequest[];
  addRequest: (request: Omit<ServiceRequest, "id" | "history" | "comments">) => ServiceRequest;
  updateRequest: (id: string, patch: Partial<ServiceRequest>, action?: string) => void;
  notifications: AppNotification[];
  markNotification: (id?: string) => void;
  /** Счета жителей по всем ЖК (с разбивкой по услугам). */
  bills: Bill[];
  /** Отмечает счёт оплаченным и сохраняет платёж в истории. */
  payBill: (bill: Bill, method: string) => Bill | undefined;
  addBill: (input: {
    resident: string;
    apartment: string;
    complexId: string;
    amount: number;
    period: string;
  }) => void;
  /** Платежи, сделанные в этом приложении (для роли бухгалтера). */
  madePayments: Payment[];
  /** Показания счётчиков с сервера (или локальные в демо-режиме). */
  meterReadings: MeterReading[];
  saveMeterReading: (values: {
    month: string;
    cold: number | null;
    hot: number | null;
    power: number | null;
  }) => Promise<void>;
  parkingSpaces: ParkingSpace[];
  cleaningTasks: CleaningTask[];
  announcements: AnnouncementRecord[];
  addParkingSpace: (space: Omit<ParkingSpace, "id">) => void;
  updateParkingSpace: (id: string, patch: Partial<ParkingSpace>) => void;
  addCleaningTask: (task: Omit<CleaningTask, "id">) => void;
  updateCleaningTask: (id: string, patch: Partial<CleaningTask>) => void;
  addAnnouncement: (input: Omit<AnnouncementRecord, "id" | "date">) => void;
  updateAnnouncement: (id: string, patch: Partial<AnnouncementRecord>) => void;
  conversations: Conversation[];
  sendMessage: (conversationId: string | undefined, text: string, recipient?: string) => void;
  permissions: RolePermission[];
  directory: DirectoryUser[];
  updateProfile: (input: {
    firstName: string;
    lastName: string;
    phone: string;
    email: string;
    apartment?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  changePassword: (current: string, next: string) => Promise<{ ok: boolean; error?: string }>;
  updatePermission: (role: string, permission: string, allowed: boolean) => void;
  updateUserRole: (id: string, role: string) => void;
}

const demoDirectory: DirectoryUser[] = [
  { id: "u-admin", name: "Никита Волков", email: "admin@domcontrol.kz", role: "superadmin" },
  { id: "u-director", name: "Айдана Сеитова", email: "director@domcontrol.kz", role: "director" },
  { id: "u-manager", name: "Саян Абдрахманов", email: "manager@domcontrol.kz", role: "manager", complexId: "comfort" },
  { id: "u-dispatcher", name: "Алина Касенова", email: "dispatcher@domcontrol.kz", role: "dispatcher", complexId: "comfort" },
  { id: "u-accountant", name: "Мадина Орлова", email: "accountant@domcontrol.kz", role: "accountant", complexId: "comfort" },
  { id: "emp-1", name: "Данияр Нуртаев", email: "technician@domcontrol.kz", role: "technician", complexId: "comfort" },
  ...demoUsers.map((item) => ({
    id: item.id,
    name: `${item.firstName} ${item.lastName}`,
    email: item.email,
    role: item.role,
    complexId: item.complexId,
    apartment: item.apartmentId,
  })),
];

const StoreContext = createContext<Store | null>(null);
const read = <T,>(key: string, fallback: T): T => {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
};

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [demoUser, setUser] = useState<DemoAccount | null>(() => loadSession());
  const server = useServerSession();
  const bridge = useApiBridge();

  // Общий API важнее Supabase-профиля, а профиль — важнее локального демо-аккаунта.
  const user: DemoAccount | null = bridge.enabled
    ? bridge.user
    : server.profile
    ? {
        id: server.profile.id,
        email: server.profile.email,
        password: "",
        firstName: server.profile.firstName,
        lastName: server.profile.lastName,
        phone: server.profile.phone,
        role: server.profile.role,
        position: server.profile.position ?? "",
        complexId: server.profile.complexId,
        apartment: server.profile.apartment,
      }
    : demoUser;
  const [localMeters, setLocalMeters] = useState<MeterReading[]>(() => loadMeterReadings());
  const [localParking, setLocalParking] = useState<ParkingSpace[]>(demoParkingSpaces);
  const [localCleaning, setLocalCleaning] = useState<CleaningTask[]>(demoCleaningTasks);
  const [localAnnouncements, setLocalAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [localConversations, setLocalConversations] = useState<Conversation[]>(demoConversations);
  const [localPermissions, setLocalPermissions] = useState<RolePermission[]>([]);
  const [localDirectory, setLocalDirectory] = useState<DirectoryUser[]>(demoDirectory);
  const [language, setLanguageState] = useState<Language>(() => {
    // Настройки общие для устройства: последний выбранный язык показываем и после выхода.
    const device = read<Language | null>("dc-settings-language", null);
    if (device === "RU" || device === "KZ") return device;
    return read("dc-language", "RU");
  });
  const [theme, setThemeState] = useState<Theme>(() => read<Theme>("dc-settings-theme", "dark"));
  const setLanguage = (next: Language) => {
    setLanguageState(next);
    localStorage.setItem("dc-settings-language", JSON.stringify(next));
  };
  const setTheme = (next: Theme) => {
    setThemeState(next);
    localStorage.setItem("dc-settings-theme", JSON.stringify(next));
  };
  const [requests, setRequests] = useState<ServiceRequest[]>(() =>
    read("dc-requests", initialRequests),
  );

  // Тема и язык применяются ко всему приложению, включая страницы входа.
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", theme);
    root.setAttribute("lang", language === "KZ" ? "kk" : "ru");
    root.setAttribute("data-lang", language);
    applyDomLanguage(language);
  }, [theme, language]);
  const [notifications, setNotifications] = useState<AppNotification[]>(() =>
    read("dc-notifications", initialNotifications),
  );
  const [bills, setBills] = useState<Bill[]>(() => {
    const stored = read<Bill[] | null>("dc-bills-v1", null);
    if (Array.isArray(stored) && stored.length > 0) return stored;
    return buildBills();
  });
  const [madePayments, setMadePayments] = useState<Payment[]>(() =>
    read<Payment[]>("dc-payments-made", []),
  );

  useEffect(() => localStorage.setItem("dc-language", JSON.stringify(language)), [language]);
  useEffect(() => localStorage.setItem("dc-bills-v1", JSON.stringify(bills)), [bills]);
  useEffect(
    () => localStorage.setItem("dc-payments-made", JSON.stringify(madePayments)),
    [madePayments],
  );
  useEffect(() => localStorage.setItem("dc-requests", JSON.stringify(requests)), [requests]);
  useEffect(
    () => localStorage.setItem("dc-notifications", JSON.stringify(notifications)),
    [notifications],
  );

  const login: Store["login"] = (email, password) => {
    if (bridge.enabled) return bridge.login(email, password);
    if (!email.trim() || !password) return { ok: false, error: "Заполните обязательные поля" };
    const account = authenticate(email, password);
    if (!account) return { ok: false, error: "Неверная почта или пароль" };
    saveSession(account);
    setUser(account);
    return { ok: true };
  };

  const register: Store["register"] = (input) => {
    if (bridge.enabled) return bridge.register(input);
    const result = registerResident(input);
    if (!result.ok) return { ok: false, error: result.error };
    saveSession(result.account);
    setUser(result.account);
    return { ok: true };
  };

  const logout = () => {
    if (bridge.enabled) bridge.logout();
    clearSession();
    setUser(null);
    // Если вход был через Supabase — завершаем и серверную сессию.
    void import("../lib/supabase").then(({ supabase }) => supabase?.auth.signOut());
  };

  const addRequest: Store["addRequest"] = (request) => {
    if (bridge.enabled) return bridge.addRequest(request);
    const next: ServiceRequest = {
      ...request,
      id: `DC-${2482 + requests.length}`,
      comments: [],
      history: [
        {
          id: crypto.randomUUID(),
          date: "Только что",
          user: request.residentName,
          action: "Заявка создана",
        },
      ],
    };
    setRequests((current) => [next, ...current]);
    setNotifications((current) => [
      {
        id: crypto.randomUUID(),
        type: "request",
        title: "Новая заявка",
        text: `${next.id} · ${next.title}`,
        date: "Только что",
        read: false,
        target: "requests",
      },
      ...current,
    ]);
    return next;
  };

  const updateRequest: Store["updateRequest"] = (id, patch, action) => {
    if (bridge.enabled) {
      bridge.updateRequest(id, patch, action);
      return;
    }
    setRequests((current) =>
      current.map((request) =>
        request.id === id
          ? {
              ...request,
              ...patch,
              history: action
                ? [
                    {
                      id: crypto.randomUUID(),
                      date: "Только что",
                      user: user ? fullName(user) : "Текущий пользователь",
                      action,
                    },
                    ...request.history,
                  ]
                : request.history,
            }
          : request,
      ),
    );
  };

  const markNotification = (id?: string) => {
    if (bridge.enabled) {
      bridge.markNotification(id);
      return;
    }
    setNotifications((current) =>
      current.map((item) => (!id || item.id === id ? { ...item, read: true } : item)),
    );
  };

  const payBill: Store["payBill"] = (bill, method) => {
    if (bridge.enabled) {
      bridge.payBill(bill, method);
      return { ...bill, paid: true, paidDate: new Date().toLocaleDateString("ru-RU"), method };
    }
    const target = bills.find((item) => item.id === bill.id) ?? bill;
    if (target.paid) return target;

    const paidDate = new Date().toLocaleDateString("ru-RU");
    const updated: Bill = { ...target, paid: true, paidDate, method };
    setBills((current) =>
      current.some((item) => item.id === bill.id)
        ? current.map((item) => (item.id === bill.id ? updated : item))
        : [updated, ...current],
    );

    const payment: Payment = {
      id: `TX-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      apartmentId: target.apartment,
      resident: target.resident,
      complexId: target.complexId,
      type: "payment",
      amount: target.amount,
      date: paidDate,
      status: "paid",
      period: target.period,
    };
    setMadePayments((current) => [payment, ...current]);
    setNotifications((current) => [
      {
        id: crypto.randomUUID(),
        type: "payment",
        title: "Платёж принят",
        text: `${target.period} · ${target.amount.toLocaleString("ru-RU")} ₸`,
        date: "Только что",
        read: false,
        target: "finance",
      },
      ...current,
    ]);
    return updated;
  };

  const addBill: Store["addBill"] = (input) => {
    if (bridge.enabled) {
      bridge.addBill(input);
      return;
    }
    setBills((current) => [
      {
        id: `CH-${Date.now()}`,
        resident: input.resident,
        apartment: input.apartment,
        complexId: input.complexId,
        period: input.period,
        periodKey: new Date().toISOString().slice(0, 7),
        amount: input.amount,
        paid: false,
        services: [],
      },
      ...current,
    ]);
  };

  const saveMeterReading: Store["saveMeterReading"] = async (values) => {
    if (bridge.enabled) {
      await bridge.saveMeters(values);
      return;
    }
    const next: MeterReading[] = [
      {
        id: crypto.randomUUID(),
        month: values.month,
        cold: values.cold,
        hot: values.hot,
        power: values.power,
        created_at: new Date().toISOString(),
      },
      ...localMeters.filter((item) => item.month !== values.month),
    ];
    saveMeterReadings(next);
    setLocalMeters(next);
  };

  const addParkingSpace: Store["addParkingSpace"] = (space) => {
    if (bridge.enabled) {
      bridge.addParking(space);
      return;
    }
    setLocalParking((current) => [...current, { ...space, id: `p-${Date.now()}` }]);
  };

  const updateParkingSpace: Store["updateParkingSpace"] = (id, patch) => {
    if (bridge.enabled) {
      bridge.updateParking(id, patch);
      return;
    }
    setLocalParking((current) =>
      current.map((space) => (space.id === id ? { ...space, ...patch } : space)),
    );
  };

  const addCleaningTask: Store["addCleaningTask"] = (task) => {
    if (bridge.enabled) {
      bridge.addCleaning(task);
      return;
    }
    setLocalCleaning((current) => [{ ...task, id: `cl-${Date.now()}` }, ...current]);
  };

  const updateCleaningTask: Store["updateCleaningTask"] = (id, patch) => {
    if (bridge.enabled) {
      bridge.updateCleaning(id, patch);
      return;
    }
    setLocalCleaning((current) =>
      current.map((task) => (task.id === id ? { ...task, ...patch } : task)),
    );
  };

  const addAnnouncement: Store["addAnnouncement"] = (input) => {
    if (bridge.enabled) {
      bridge.addAnnouncement(input);
      return;
    }
    setLocalAnnouncements((current) => [
      { ...input, id: `a-${Date.now()}`, date: new Date().toISOString() },
      ...current,
    ]);
  };

  const updateAnnouncement: Store["updateAnnouncement"] = (id, patch) => {
    if (bridge.enabled) {
      bridge.updateAnnouncement(id, patch);
      return;
    }
    setLocalAnnouncements((current) =>
      current.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  };

  const sendMessage: Store["sendMessage"] = (conversationId, text, recipient) => {
    if (bridge.enabled) {
      bridge.sendMessage(conversationId, text, recipient);
      return;
    }
    const value = text.trim();
    if (!value) return;
    const time = new Date().toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
    const message = { id: crypto.randomUUID(), text: value, mine: true, time };
    if (conversationId) {
      setLocalConversations((current) =>
        current.map((item) =>
          item.id === conversationId
            ? { ...item, text: value, time, messages: [...item.messages, message] }
            : item,
        ),
      );
      return;
    }
    setLocalConversations((current) => [
      {
        id: `conv-${Date.now()}`,
        name: recipient?.trim() || "Новый диалог",
        role: "Новый диалог",
        text: value,
        time,
        unread: 0,
        messages: [message],
      },
      ...current,
    ]);
  };

  const updateProfile: Store["updateProfile"] = async (input) => {
    if (bridge.enabled) return bridge.updateProfile(input);
    if (!demoUser) return { ok: false, error: "Требуется вход" };
    setUser({ ...demoUser, ...input });
    return { ok: true };
  };

  const changePassword: Store["changePassword"] = async (current, next) => {
    if (bridge.enabled) return bridge.changePassword(current, next);
    if (!demoUser) return { ok: false, error: "Требуется вход" };
    if (current !== demoUser.password) return { ok: false, error: "Текущий пароль неверен" };
    if (next.length < 6) return { ok: false, error: "Новый пароль — минимум 6 символов" };
    setUser({ ...demoUser, password: next });
    return { ok: true };
  };

  const updatePermission: Store["updatePermission"] = (role, permission, allowed) => {
    if (bridge.enabled) {
      bridge.updatePermission(role, permission, allowed);
      return;
    }
    setLocalPermissions((current) => {
      const exists = current.some(
        (item) => item.role === role && item.permission === permission,
      );
      return exists
        ? current.map((item) =>
            item.role === role && item.permission === permission
              ? { ...item, allowed }
              : item,
          )
        : [...current, { role: role as Role, permission, allowed }];
    });
  };

  const updateUserRole: Store["updateUserRole"] = (id, role) => {
    if (bridge.enabled) {
      bridge.updateUserRole(id, role);
      return;
    }
    setLocalDirectory((current) =>
      current.map((item) => (item.id === id ? { ...item, role: role as Role } : item)),
    );
  };

  const role: Role = user?.role ?? "director";
  const effectiveRequests = bridge.enabled ? bridge.requests : requests;
  const effectiveNotifications = bridge.enabled ? bridge.notifications : notifications;
  const effectiveBills = bridge.enabled ? bridge.bills : bills;
  const effectivePayments = bridge.enabled ? bridge.payments : madePayments;
  const effectiveMeters = bridge.enabled ? bridge.meters : localMeters;
  const effectiveParking = bridge.enabled ? bridge.parkingSpaces : localParking;
  const effectiveCleaning = bridge.enabled ? bridge.cleaningTasks : localCleaning;
  const effectiveAnnouncements = bridge.enabled ? bridge.announcements : localAnnouncements;
  const effectiveConversations = bridge.enabled ? bridge.conversations : localConversations;
  const effectivePermissions = bridge.enabled ? bridge.permissions : localPermissions;
  const effectiveDirectory = bridge.enabled ? bridge.directory : localDirectory;
  const value = useMemo(
    () => ({
      user,
      role,
      login,
      register,
      logout,
      language,
      setLanguage,
      theme,
      setTheme,
      requests: effectiveRequests,
      addRequest,
      updateRequest,
      notifications: effectiveNotifications,
      markNotification,
      bills: effectiveBills,
      payBill,
      addBill,
      madePayments: effectivePayments,
      meterReadings: effectiveMeters,
      saveMeterReading,
      parkingSpaces: effectiveParking,
      cleaningTasks: effectiveCleaning,
      announcements: effectiveAnnouncements,
      addParkingSpace,
      updateParkingSpace,
      addCleaningTask,
      updateCleaningTask,
      addAnnouncement,
      updateAnnouncement,
      conversations: effectiveConversations,
      sendMessage,
      permissions: effectivePermissions,
      directory: effectiveDirectory,
      updateProfile,
      changePassword,
      updatePermission,
      updateUserRole,
    }),
    [
      user,
      role,
      language,
      theme,
      effectiveRequests,
      effectiveNotifications,
      effectiveBills,
      effectivePayments,
      effectiveMeters,
      effectiveParking,
      effectiveCleaning,
      effectiveAnnouncements,
      addRequest,
      updateRequest,
      markNotification,
      payBill,
      addBill,
      saveMeterReading,
      addParkingSpace,
      updateParkingSpace,
      addCleaningTask,
      updateCleaningTask,
      addAnnouncement,
      updateAnnouncement,
      effectiveConversations,
      sendMessage,
      effectivePermissions,
      effectiveDirectory,
      updateProfile,
      changePassword,
      updatePermission,
      updateUserRole,
      login,
      register,
      logout,
    ],
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export const useAppStore = () => {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useAppStore must be used inside AppStoreProvider");
  return context;
};

export const nextStatus = (status: RequestStatus): RequestStatus => {
  const flow: RequestStatus[] = [
    "new",
    "accepted",
    "assigned",
    "inProgress",
    "waitingMaterials",
    "completed",
    "closed",
  ];
  return flow[Math.min(flow.indexOf(status) + 1, flow.length - 1)];
};

/**
 * Резервная копия данных приложения: заявки, уведомления и настройки.
 * Нужна и для переноса между устройствами, и на случай, если браузер
 * очистит хранилище (офлайн-режим не должен терять данные).
 */
export function exportBackup(): string {
  const payload: Record<string, unknown> = {
    version: 1,
    exportedAt: new Date().toISOString(),
  };
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (key && key.startsWith("dc-")) {
      try {
        payload[key] = JSON.parse(localStorage.getItem(key) ?? "null");
      } catch {
        payload[key] = localStorage.getItem(key);
      }
    }
  }
  return JSON.stringify(payload, null, 2);
}

/** Восстановление данных из резервной копии. */
export function importBackup(raw: string): { ok: boolean; error?: string; keys?: number } {
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return { ok: false, error: "Неверный файл" };
    let keys = 0;
    for (const [key, value] of Object.entries(parsed)) {
      if (!key.startsWith("dc-")) continue;
      localStorage.setItem(key, JSON.stringify(value));
      keys += 1;
    }
    return { ok: true, keys };
  } catch {
    return { ok: false, error: "Файл повреждён или это не резервная копия DomControl" };
  }
}
