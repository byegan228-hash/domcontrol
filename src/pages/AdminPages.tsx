import { useState } from "react";
import { roleNames } from "../localization/i18n";
import { complexes, users } from "../data/demo";
import { loadFeedback, FEEDBACK_LABELS, type FeedbackEntry } from "../data/feedback";
import { useAppStore } from "../store/AppStore";
import type { Role } from "../types";
import { Icon } from "../components/Icon";
import { Badge, PageHeader } from "../components/ui";

/** Сотрудники платформы — читаем из демо-аккаунтов (роли на сервере придут из Supabase). */
const STAFF: { name: string; email: string; role: Role; complex?: string }[] = [
  { name: "Никита Волков", email: "admin@domcontrol.kz", role: "superadmin" },
  { name: "Айдана Сеитова", email: "director@domcontrol.kz", role: "director" },
  { name: "Саян Абдрахманов", email: "manager@domcontrol.kz", role: "manager", complex: "comfort" },
  { name: "Алина Касенова", email: "dispatcher@domcontrol.kz", role: "dispatcher" },
  { name: "Мадина Орлова", email: "accountant@domcontrol.kz", role: "accountant" },
  { name: "Данияр Нуртаев", email: "technician@domcontrol.kz", role: "technician", complex: "comfort" },
];

const initials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

/* ═════════════════════════════════════════════════════════════════════
   ПОЛЬЗОВАТЕЛИ
   ═════════════════════════════════════════════════════════════════════ */
export function UsersPage({ onRegister }: { onRegister: () => void }) {
  const { language } = useAppStore();
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<Role | "all">("all");

  const all = [
    ...STAFF.map((item) => ({
      name: item.name,
      email: item.email,
      role: item.role,
      complex: item.complex ? complexes.find((c) => c.id === item.complex)?.name : "—",
      source: "Сотрудник",
    })),
    ...users.map((item) => ({
      name: `${item.firstName} ${item.lastName}`,
      email: item.email,
      role: item.role,
      complex: complexes.find((c) => c.id === item.complexId)?.name ?? "—",
      source: "Житель",
    })),
  ];

  const visible = all.filter(
    (item) =>
      `${item.name}${item.email}`.toLowerCase().includes(query.toLowerCase()) &&
      (roleFilter === "all" || item.role === roleFilter),
  );

  return (
    <>
      <PageHeader
        eyebrow="АККАУНТЫ"
        title="Пользователи"
        description={`${all.length} учётных записей · сотрудники и жители`}
        action="Новый житель"
        onAction={onRegister}
      />

      <section className="people-stats">
        <div className="people-stat">
          <b>{STAFF.length}</b>
          <span>сотрудников</span>
        </div>
        <div className="people-stat">
          <b>{users.length}</b>
          <span>жителей</span>
        </div>
        <div className="people-stat">
          <b>{7}</b>
          <span>ролей доступа</span>
        </div>
      </section>

      <section className="card resident-panel">
        <div className="table-tools">
          <div className="table-search">
            <Icon name="search" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Имя или почта"
            />
          </div>
          <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value as Role | "all")}>
            <option value="all">Все роли</option>
            {(Object.keys(roleNames.RU) as Role[]).map((role) => (
              <option key={role} value={role}>
                {roleNames[language][role]}
              </option>
            ))}
          </select>
        </div>

        <div className="people-list">
          {visible.map((item) => (
            <div className="people-row" key={item.email}>
              <span className="resident-avatar">{initials(item.name)}</span>
              <div className="people-main">
                <b>{item.name}</b>
                <span>{item.email}</span>
              </div>
              <Badge tone={item.source === "Сотрудник" ? "purple" : "blue"}>{item.source}</Badge>
              <span className="people-role">{roleNames[language][item.role]}</span>
              <span className="people-complex">{item.complex}</span>
            </div>
          ))}
          {visible.length === 0 && (
            <p className="resident-empty">Пользователи не найдены — измените поиск.</p>
          )}
        </div>
      </section>
    </>
  );
}

/* ═════════════════════════════════════════════════════════════════════
   РОЛИ И ПРАВА
   ═════════════════════════════════════════════════════════════════════ */
const PERMISSIONS: { id: string; label: string; roles: Role[] }[] = [
  {
    id: "view_all_complexes",
    label: "Видеть все ЖК",
    roles: ["superadmin", "director"],
  },
  {
    id: "manage_own_complex",
    label: "Управлять своим ЖК",
    roles: ["manager"],
  },
  {
    id: "create_requests",
    label: "Создавать заявки",
    roles: ["resident", "dispatcher", "manager", "technician"],
  },
  {
    id: "assign_workers",
    label: "Назначать мастеров",
    roles: ["dispatcher", "manager", "superadmin"],
  },
  {
    id: "change_request_status",
    label: "Менять статус своей заявки",
    roles: ["technician"],
  },
  {
    id: "billing",
    label: "Начисления и платежи",
    roles: ["accountant", "director", "superadmin"],
  },
  {
    id: "add_employees",
    label: "Добавлять сотрудников",
    roles: ["superadmin", "director", "manager"],
  },
  {
    id: "platform_settings",
    label: "Настройки платформы",
    roles: ["superadmin"],
  },
  {
    id: "own_meters",
    label: "Свои счётчики и оплата",
    roles: ["resident"],
  },
];

const ROLE_ORDER: Role[] = ["superadmin", "director", "manager", "dispatcher", "accountant", "technician", "resident"];

export function PermissionsPage() {
  const {
    language,
    user,
    permissions,
    directory,
    updatePermission,
    updateUserRole,
  } = useAppStore();
  const [saved, setSaved] = useState(false);
  const people =
    directory.length > 0
      ? directory
      : [
          ...STAFF.map((item) => ({
            id: item.email,
            name: item.name,
            email: item.email,
            role: item.role,
            complexId: item.complex,
          })),
          ...users.map((item) => ({
            id: item.id,
            name: `${item.firstName} ${item.lastName}`,
            email: item.email,
            role: item.role,
            complexId: item.complexId,
          })),
        ];

  const allowedFor = (permissionId: string, role: Role, fallback: boolean) => {
    const stored = permissions.find(
      (item) => item.permission === permissionId && item.role === role,
    );
    return stored ? stored.allowed : fallback;
  };

  return (
    <>
      <PageHeader
        eyebrow="ДОСТУП"
        title="Роли и права"
        description="Нажмите на ✓ или —, чтобы изменить право. Настройки сохраняются в базе"
      />

      <div className="permissions-toolbar">
        <span>
          Нажмите на ячейку, чтобы разрешить или запретить возможность. Изменения
          сохраняются сразу.
        </span>
        {saved && <b className="settings-saved">Сохранено в базе</b>}
      </div>

      <section className="card permissions-card">
        <div className="permission-row head">
          <span>Возможность</span>
          {ROLE_ORDER.map((role) => (
            <span key={role}>{roleNames[language][role]}</span>
          ))}
        </div>
        {PERMISSIONS.map((row) => (
          <div className="permission-row" key={row.id}>
            <b>{row.label}</b>
            {ROLE_ORDER.map((role) => {
              const allowed = allowedFor(row.id, role, row.roles.includes(role));
              return (
                <button
                  type="button"
                  key={role}
                  className={`permission-toggle ${allowed ? "yes" : "no"}`}
                  onClick={() => {
                    updatePermission(role, row.id, !allowed);
                    setSaved(true);
                    window.setTimeout(() => setSaved(false), 1800);
                  }}
                  title={allowed ? "Запретить" : "Разрешить"}
                >
                  {allowed ? "✓" : "—"}
                </button>
              );
            })}
          </div>
        ))}
      </section>

      <section className="card resident-panel">
        <div className="card-head">
          <div>
            <h3>Пользователи и роли</h3>
            <p>Смена роли сохраняется в базе и применяется при следующем входе</p>
          </div>
        </div>
        <div className="role-users">
          {people.map((item) => (
            <div className="role-user-row" key={item.id}>
              <div>
                <b>{item.name}</b>
                <span>
                  {item.email}
                  {item.complexId
                    ? ` · ${complexes.find((complex) => complex.id === item.complexId)?.name ?? item.complexId}`
                    : ""}
                </span>
              </div>
              <select
                value={item.role}
                disabled={item.id === user?.id}
                onChange={(event) => updateUserRole(item.id, event.target.value)}
              >
                {ROLE_ORDER.map((role) => (
                  <option key={role} value={role}>
                    {roleNames[language][role]}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </section>

      <section className="card resident-panel">
        <h3>Сколько людей в каждой роли</h3>
        <div className="role-counts">
          {ROLE_ORDER.map((role) => {
            const count = people.filter((item) => item.role === role).length;
            return (
              <div key={role}>
                <b>{count}</b>
                <span>{roleNames[language][role]}</span>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}

/* ═════════════════════════════════════════════════════════════════════
   АНАЛИТИКА
   ═════════════════════════════════════════════════════════════════════ */
export function AnalyticsPage() {
  const { requests } = useAppStore();
  const total = requests.length;
  const done = requests.filter((r) => r.status === "completed" || r.status === "closed").length;
  const active = total - done;
  const completion = total ? Math.round((done / total) * 100) : 0;
  const byComplex = complexes.map((complex) => ({
    name: complex.name,
    count: requests.filter((r) => r.complexId === complex.id).length,
    rate: complex.paymentRate,
    apartments: complex.apartments,
  }));
  const max = Math.max(1, ...byComplex.map((item) => item.count));

  return (
    <>
      <PageHeader
        eyebrow="ДАННЫЕ"
        title="Аналитика"
        description="Заявки и собираемость по жилым комплексам"
      />

      <section className="people-stats">
        <div className="people-stat">
          <b>{total}</b>
          <span>всего заявок</span>
        </div>
        <div className="people-stat">
          <b>{active}</b>
          <span>в работе</span>
        </div>
        <div className="people-stat">
          <b>{done}</b>
          <span>выполнено</span>
        </div>
        <div className="people-stat">
          <b>{completion}%</b>
          <span>закрываемость</span>
        </div>
      </section>

      <section className="card resident-panel">
        <div className="card-head">
          <div>
            <h3>Заявки по жилым комплексам</h3>
            <p>Чем длиннее полоса, тем больше обращений</p>
          </div>
        </div>
        <div className="analytics-bars">
          {byComplex.map((item) => (
            <div key={item.name} className="analytics-bar">
              <span className="analytics-label">{item.name}</span>
              <div className="analytics-track">
                <i style={{ width: `${(item.count / max) * 100}%` }} />
              </div>
              <b>{item.count}</b>
            </div>
          ))}
        </div>
      </section>

      <section className="card resident-panel">
        <div className="card-head">
          <div>
            <h3>Собираемость платежей</h3>
            <p>Доля оплаченных счетов за месяц</p>
          </div>
        </div>
        <div className="analytics-bars">
          {byComplex.map((item) => (
            <div key={item.name} className="analytics-bar">
              <span className="analytics-label">{item.name}</span>
              <div className="analytics-track">
                <i
                  style={{
                    width: `${item.rate}%`,
                    background: item.rate >= 90 ? "#3ee08f" : item.rate >= 87 ? "#a8c97f" : "#ffb020",
                  }}
                />
              </div>
              <b>{item.rate}%</b>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

/* ═════════════════════════════════════════════════════════════════════
   ЖУРНАЛ ДЕЙСТВИЙ
   ═════════════════════════════════════════════════════════════════════ */
export function AuditPage() {
  const { requests, notifications, user } = useAppStore();
  const [feedback] = useState<FeedbackEntry[]>(() => loadFeedback());

  const events = [
    ...requests.slice(0, 8).flatMap((request) =>
      request.history.slice(0, 2).map((entry) => ({
        id: `${request.id}-${entry.id}`,
        date: entry.date,
        user: entry.user,
        action: entry.action,
        target: `${request.id} · ${request.title}`,
        icon: "ticket" as const,
      })),
    ),
    ...feedback.slice(0, 5).map((item) => ({
      id: item.id,
      date: "Недавно",
      user: item.author,
      action: `Обратная связь: ${FEEDBACK_LABELS[item.kind]}`,
      target: item.text,
      icon: "message" as const,
    })),
    ...notifications.slice(0, 4).map((item) => ({
      id: `n-${item.id}`,
      date: item.date,
      user: "Система",
      action: item.title,
      target: item.text,
      icon: "bell" as const,
    })),
    {
      id: "session",
      date: "Сегодня",
      user: user ? `${user.firstName} ${user.lastName}` : "Пользователь",
      action: "Вход в систему",
      target: "Успешный вход",
      icon: "user" as const,
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="БЕЗОПАСНОСТЬ"
        title="Журнал действий"
        description="Кто и что менял — по заявкам, сообщениям и системе"
      />

      <section className="card resident-panel">
        <div className="audit-list">
          {events.map((event) => (
            <div className="audit-row" key={event.id}>
              <span className="audit-icon">
                <Icon name={event.icon} size={15} />
              </span>
              <div>
                <b>{event.action}</b>
                <span>{event.target}</span>
              </div>
              <span className="audit-user">{event.user}</span>
              <time>{event.date}</time>
            </div>
          ))}
        </div>
        <p className="resident-hint">
          Журнал показывает последние действия в этом браузере. После подключения Supabase сюда
          попадут действия всех сотрудников.
        </p>
      </section>
    </>
  );
}
