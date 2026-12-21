import { useCallback, useEffect, useMemo, useState } from "react";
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
import type { DemoAccount, RegistrationInput } from "../auth/accounts";
import { complexes } from "../data/demo";
import {
  api,
  apiEnabled,
  getApiToken,
  setApiToken,
  subscribeApi,
  type ApiUser,
} from "../lib/api";

function toAccount(user: ApiUser): DemoAccount {
  return {
    id: user.id,
    email: user.email,
    password: "",
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    role: user.role as DemoAccount["role"],
    position: user.position ?? "",
    complexId: user.complexId,
    apartment: user.apartment,
  };
}

interface ApiBridge {
  enabled: boolean;
  loading: boolean;
  user: DemoAccount | null;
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
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  register: (input: RegistrationInput) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  addRequest: (request: Omit<ServiceRequest, "id" | "history" | "comments">) => ServiceRequest;
  updateRequest: (id: string, patch: Partial<ServiceRequest>, action?: string) => void;
  payBill: (bill: Bill, method: string) => void;
  addBill: (input: {
    resident: string;
    apartment: string;
    complexId: string;
    amount: number;
    period: string;
  }) => void;
  markNotification: (id?: string) => void;
  saveMeters: (values: {
    month: string;
    cold: number | null;
    hot: number | null;
    power: number | null;
  }) => Promise<void>;
  addParking: (space: Omit<ParkingSpace, "id">) => void;
  updateParking: (id: string, patch: Partial<ParkingSpace>) => void;
  addCleaning: (task: Omit<CleaningTask, "id">) => void;
  updateCleaning: (id: string, patch: Partial<CleaningTask>) => void;
  addAnnouncement: (input: Omit<AnnouncementRecord, "id" | "date">) => void;
  updateAnnouncement: (id: string, patch: Partial<AnnouncementRecord>) => void;
  sendMessage: (conversationId: string | undefined, text: string, recipient?: string) => void;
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

export function useApiBridge(): ApiBridge {
  const [user, setUser] = useState<DemoAccount | null>(null);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [meters, setMeters] = useState<MeterReading[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [parkingSpaces, setParkingSpaces] = useState<ParkingSpace[]>([]);
  const [cleaningTasks, setCleaningTasks] = useState<CleaningTask[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [permissions, setPermissions] = useState<RolePermission[]>([]);
  const [directory, setDirectory] = useState<DirectoryUser[]>([]);
  const [loading, setLoading] = useState(apiEnabled);

  const clear = useCallback(() => {
    setUser(null);
    setRequests([]);
    setBills([]);
    setPayments([]);
    setMeters([]);
    setNotifications([]);
    setParkingSpaces([]);
    setCleaningTasks([]);
    setAnnouncements([]);
    setConversations([]);
    setPermissions([]);
    setDirectory([]);
  }, []);

  const refresh = useCallback(async () => {
    if (!apiEnabled) return;
    if (!getApiToken()) {
      clear();
      setLoading(false);
      return;
    }
    try {
      const data = await api.bootstrap();
      setUser(toAccount(data.user));
      setRequests(data.requests);
      setBills(data.bills);
      setPayments(data.payments);
      setMeters(data.meters);
      setNotifications(data.notifications);
      setParkingSpaces(data.parkingSpaces ?? []);
      setCleaningTasks(data.cleaningTasks ?? []);
      setAnnouncements(data.announcements ?? []);
      setConversations(data.conversations ?? []);
      setPermissions(data.permissions ?? []);
      setDirectory(data.directory ?? []);
    } catch (error) {
      if (error instanceof Error && /401|вход|найден/i.test(error.message)) {
        setApiToken("");
        clear();
      }
    } finally {
      setLoading(false);
    }
  }, [clear]);

  useEffect(() => {
    if (!apiEnabled) return;
    void refresh();
    const unsubscribe = subscribeApi(() => void refresh());
    const onAuth = () => void refresh();
    window.addEventListener("dc-api-auth", onAuth);
    return () => {
      unsubscribe();
      window.removeEventListener("dc-api-auth", onAuth);
    };
  }, [refresh]);

  const login: ApiBridge["login"] = async (email, password) => {
    try {
      const result = await api.login(email, password);
      setApiToken(result.token);
      setUser(toAccount(result.user));
      await refresh();
      return { ok: true };
    } catch (error) {
      if (error instanceof TypeError) {
        return { ok: false, error: "Нет связи с сервером. Запустите DomControl API." };
      }
      return { ok: false, error: error instanceof Error ? error.message : "Не удалось войти" };
    }
  };

  const register: ApiBridge["register"] = async (input) => {
    try {
      const complex = complexes.find((item) => item.name === input.complexName);
      const result = await api.register({
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone,
        email: input.email,
        password: input.password,
        apartment: input.apartment,
        complexId: complex?.id ?? "comfort",
      });
      setApiToken(result.token);
      setUser(toAccount(result.user));
      await refresh();
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : "Не удалось создать аккаунт" };
    }
  };

  const logout = () => {
    setApiToken("");
    clear();
  };

  const addRequest: ApiBridge["addRequest"] = (request) => {
    const optimistic: ServiceRequest = {
      ...request,
      id: `DC-${Date.now().toString().slice(-6)}`,
      comments: [],
      history: [
        {
          id: crypto.randomUUID(),
          date: "Только что",
          user: user ? `${user.firstName} ${user.lastName}` : "Житель",
          action: "Заявка создана",
        },
      ],
    };
    setRequests((current) => [optimistic, ...current]);
    void api
      .addRequest({
        ...request,
        residentId: user?.id ?? request.residentId,
        residentName: user ? `${user.firstName} ${user.lastName}` : request.residentName,
        residentPhone: user?.phone ?? request.residentPhone,
      })
      .then(() => refresh())
      .catch(() => undefined);
    return optimistic;
  };

  const updateRequest: ApiBridge["updateRequest"] = (id, patch, action) => {
    setRequests((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              ...patch,
              history: action
                ? [
                    {
                      id: crypto.randomUUID(),
                      date: "Только что",
                      user: user ? `${user.firstName} ${user.lastName}` : "Пользователь",
                      action,
                    },
                    ...item.history,
                  ]
                : item.history,
            }
          : item,
      ),
    );
    const payload: Record<string, unknown> = {};
    for (const key of ["status", "priority", "assigneeId", "assigneeName", "dueAt", "title", "description"] as const) {
      if (patch[key] !== undefined) payload[key] = patch[key];
    }
    if (action) payload.action = action;
    void api
      .updateRequest(id, payload)
      .then(() => refresh())
      .catch(() => undefined);
  };

  const payBill: ApiBridge["payBill"] = (bill, method) => {
    const paidDate = new Date().toLocaleDateString("ru-RU");
    setBills((current) =>
      current.map((item) =>
        item.id === bill.id ? { ...item, paid: true, paidDate, method } : item,
      ),
    );
    setPayments((current) => [
      {
        id: `TX-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
        apartmentId: bill.apartment,
        resident: bill.resident,
        complexId: bill.complexId,
        type: "payment",
        amount: bill.amount,
        date: paidDate,
        status: "paid",
        period: bill.period,
      },
      ...current,
    ]);
    void api
      .payBill(bill.id, method)
      .then(() => refresh())
      .catch(() => undefined);
  };

  const addBill: ApiBridge["addBill"] = (input) => {
    const optimistic: Bill = {
      id: `CH-${Date.now()}`,
      resident: input.resident,
      apartment: input.apartment,
      complexId: input.complexId,
      period: input.period,
      periodKey: new Date().toISOString().slice(0, 7),
      amount: input.amount,
      paid: false,
      services: [],
    };
    setBills((current) => [optimistic, ...current]);
    void api.addBill(input).then(() => refresh()).catch(() => undefined);
  };

  const markNotification: ApiBridge["markNotification"] = (id) => {
    setNotifications((current) =>
      current.map((item) => (!id || item.id === id ? { ...item, read: true } : item)),
    );
    void api.markNotification(id).then(() => refresh()).catch(() => undefined);
  };

  const saveMeters: ApiBridge["saveMeters"] = async (values) => {
    await api.saveMeters(values);
    await refresh();
  };

  const addParking: ApiBridge["addParking"] = (space) => {
    const optimistic = { ...space, id: `p-${Date.now()}` };
    setParkingSpaces((current) => [...current, optimistic]);
    void api.addParking(space).then(() => refresh()).catch(() => undefined);
  };

  const updateParking: ApiBridge["updateParking"] = (id, patch) => {
    setParkingSpaces((current) =>
      current.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
    void api.updateParking(id, patch).then(() => refresh()).catch(() => undefined);
  };

  const addCleaning: ApiBridge["addCleaning"] = (task) => {
    const optimistic = { ...task, id: `cl-${Date.now()}` };
    setCleaningTasks((current) => [optimistic, ...current]);
    void api.addCleaning(task).then(() => refresh()).catch(() => undefined);
  };

  const updateCleaning: ApiBridge["updateCleaning"] = (id, patch) => {
    setCleaningTasks((current) =>
      current.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
    void api.updateCleaning(id, patch).then(() => refresh()).catch(() => undefined);
  };

  const addAnnouncement: ApiBridge["addAnnouncement"] = (input) => {
    const optimistic = { ...input, id: `a-${Date.now()}`, date: new Date().toISOString() };
    setAnnouncements((current) => [optimistic, ...current]);
    void api.addAnnouncement(input).then(() => refresh()).catch(() => undefined);
  };

  const updateAnnouncement: ApiBridge["updateAnnouncement"] = (id, patch) => {
    setAnnouncements((current) =>
      current.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
    void api.updateAnnouncement(id, patch).then(() => refresh()).catch(() => undefined);
  };

  const sendMessage: ApiBridge["sendMessage"] = (conversationId, text, recipient) => {
    const value = text.trim();
    if (!value) return;
    const time = new Date().toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
    if (conversationId) {
      setConversations((current) =>
        current.map((item) =>
          item.id === conversationId
            ? {
                ...item,
                text: value,
                time,
                messages: [
                  ...item.messages,
                  { id: `msg-${Date.now()}`, text: value, mine: true, time },
                ],
              }
            : item,
        ),
      );
    }
    void api
      .sendMessage({ conversationId, text: value, recipient })
      .then(() => refresh())
      .catch(() => refresh());
  };

  const updateProfile: ApiBridge["updateProfile"] = async (input) => {
    try {
      await api.updateProfile(input);
      await refresh();
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : "Не удалось сохранить" };
    }
  };

  const changePassword: ApiBridge["changePassword"] = async (current, next) => {
    try {
      await api.changePassword({ current, next });
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : "Не удалось изменить пароль" };
    }
  };

  const updatePermission: ApiBridge["updatePermission"] = (role, permission, allowed) => {
    setPermissions((current) => {
      const exists = current.some(
        (item) => item.role === role && item.permission === permission,
      );
      return exists
        ? current.map((item) =>
            item.role === role && item.permission === permission
              ? { ...item, allowed }
              : item,
          )
        : [...current, { role: role as RolePermission["role"], permission, allowed }];
    });
    void api.updatePermission({ role, permission, allowed }).catch(() => refresh());
  };

  const updateUserRole: ApiBridge["updateUserRole"] = (id, role) => {
    setDirectory((current) =>
      current.map((item) =>
        item.id === id ? { ...item, role: role as DirectoryUser["role"] } : item,
      ),
    );
    void api.updateUserRole(id, role).then(() => refresh()).catch(() => refresh());
  };

  return useMemo(
    () => ({
      enabled: apiEnabled,
      loading,
      user,
      requests,
      bills,
      payments,
      meters,
      notifications,
      parkingSpaces,
      cleaningTasks,
      announcements,
      conversations,
      permissions,
      directory,
      login,
      register,
      logout,
      addRequest,
      updateRequest,
      payBill,
      addBill,
      markNotification,
      saveMeters,
      addParking,
      updateParking,
      addCleaning,
      updateCleaning,
      addAnnouncement,
      updateAnnouncement,
      sendMessage,
      updateProfile,
      changePassword,
      updatePermission,
      updateUserRole,
    }),
    [
      loading,
      user,
      requests,
      bills,
      payments,
      meters,
      notifications,
      parkingSpaces,
      cleaningTasks,
      announcements,
      conversations,
      permissions,
      directory,
      addRequest,
      updateRequest,
      payBill,
      addBill,
      markNotification,
      saveMeters,
      addParking,
      updateParking,
      addCleaning,
      updateCleaning,
      addAnnouncement,
      updateAnnouncement,
      sendMessage,
      updateProfile,
      changePassword,
      updatePermission,
      updateUserRole,
      login,
      register,
      logout,
    ],
  );
}
