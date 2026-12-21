import { useMemo, useState } from "react";
import { complexes, employees } from "../data/demo";
import { priorityNames, statusNames, translate } from "../localization/i18n";
import { nextStatus, useAppStore } from "../store/AppStore";
import type { RequestPriority, RequestStatus, ServiceRequest } from "../types";
import { Icon } from "../components/Icon";
import { Badge, PageHeader, PriorityBadge, StatusBadge } from "../components/ui";

export function RequestsPage({
  filter,
  onOpen,
  onCreate,
}: {
  filter?: string;
  onOpen: (id: string) => void;
  onCreate: () => void;
}) {
  const { requests, role, language, user, updateRequest } = useAppStore();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<RequestStatus | "inProgress" | "all">(
    filter === "critical" ? "all" : (filter as RequestStatus) || "all",
  );
  const [priority, setPriority] = useState<RequestPriority | "all">(
    filter === "critical" ? "critical" : "all",
  );
  const [complexFilter, setComplexFilter] = useState("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [pageIndex, setPageIndex] = useState(1);
  const perPage = 6;
  // "inProgress" tab groups every request already taken into work.
  const activeStatuses: RequestStatus[] = ["accepted", "assigned", "inProgress"];
  // Базовый список: только ролевые ограничения и фильтры, без фильтра по вкладке.
  const base = useMemo(
    () =>
      requests.filter((request) => {
        if (role === "resident" && request.residentId !== user?.id) return false;
        if (role === "technician" && request.assigneeId !== user?.id) {
          const canTake =
            filter === "new" &&
            !request.assigneeId &&
            request.complexId === user?.complexId;
          if (!canTake) return false;
        }
        if (
          role === "manager" &&
          user?.complexId &&
          request.complexId !== user.complexId
        )
          return false;
        if (priority !== "all" && request.priority !== priority) return false;
        if (complexFilter !== "all" && request.complexId !== complexFilter) return false;
        return `${request.id}${request.title}${request.residentName}${request.address}`
          .toLowerCase()
          .includes(query.toLowerCase());
      }),
    [requests, role, user?.id, user?.complexId, priority, query, complexFilter, filter],
  );
  const matchesStatus = (request: ServiceRequest) => {
    if (status === "all") return true;
    if (status === "inProgress") return activeStatuses.includes(request.status);
    if (status === "completed") return request.status === "completed" || request.status === "closed";
    return request.status === status;
  };
  const scoped = base.filter(matchesStatus);
  const canCreate = role === "resident" || role === "dispatcher" || role === "manager";
  const modeView =
    filter && ["new", "inProgress", "waitingMaterials", "completed", "critical"].includes(filter)
      ? filter
      : null;
  const modeTitle =
    modeView === "new"
      ? "Новые задания"
      : modeView === "inProgress"
        ? "Задания в работе"
        : modeView === "waitingMaterials"
          ? "Ожидают материалов"
          : modeView === "completed"
            ? "Выполненные задания"
            : modeView === "critical"
              ? "Срочные задания"
              : null;
  const modeDescription =
    modeView === "new"
      ? "Поступили новые обращения — примите в работу"
      : modeView === "inProgress"
        ? "Что уже выполняется и в каком статусе"
        : modeView === "waitingMaterials"
          ? "Задания, которые ждут запчасти или расходники"
          : modeView === "completed"
            ? "Закрытые задания и выполненные работы"
            : modeView === "critical"
              ? "Критические обращения, требующие внимания"
              : null;
  return (
    <>
      <PageHeader
        eyebrow={role === "technician" ? "МОИ ЗАДАНИЯ" : "REQUESTS MANAGEMENT"}
        title={
          modeTitle
            ? modeTitle
            : role === "technician"
              ? "Назначенные задания"
              : role === "resident"
                ? "Мои заявки"
                : "Управление заявками"
        }
        description={
          modeDescription
            ? `${modeDescription} · ${base.length} обращений`
            : `${base.length} обращений · данные синхронизированы между ролями`
        }
        action={canCreate ? translate(language, "newRequest") : undefined}
        onAction={onCreate}
      />
      {modeView ? (
        <TaskModeView
          mode={modeView}
          requests={base}
          onOpen={onOpen}
          onUpdate={updateRequest}
          technicianId={role === "technician" ? user?.id : undefined}
          technicianName={role === "technician" ? `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim() : undefined}
        />
      ) : (
      <>
      <div className="request-tabs">
        {(["all", "new", "inProgress", "waitingMaterials", "completed"] as const).map((item) => (
          <button
            key={item}
            className={status === item ? "active" : ""}
            onClick={() => setStatus(item)}
          >
            {item === "all" ? translate(language, "all") : statusNames[language][item]}{" "}
            <span>
              {item === "all"
                ? base.length
                : item === "inProgress"
                  ? base.filter((request) => activeStatuses.includes(request.status)).length
                  : item === "completed"
                    ? base.filter(
                        (request) =>
                          request.status === "completed" || request.status === "closed",
                      ).length
                    : base.filter((request) => request.status === item).length}
            </span>
          </button>
        ))}
      </div>
      <section className="card table-card">
        <div className="table-tools">
          <div className="table-search">
            <Icon name="search" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={
                language === "RU" ? "Номер, адрес, житель..." : "Нөмір, мекенжай, тұрғын..."
              }
            />
          </div>
          <select
            value={priority}
            onChange={(event) => setPriority(event.target.value as RequestPriority | "all")}
          >
            <option value="all">
              {language === "RU" ? "Все приоритеты" : "Барлық басымдықтар"}
            </option>
            {(["low", "medium", "high", "critical"] as RequestPriority[]).map((item) => (
              <option key={item} value={item}>
                {priorityNames[language][item]}
              </option>
            ))}
          </select>
          <select value={complexFilter} onChange={(event) => setComplexFilter(event.target.value)}>
            <option value="all">
              {language === "RU" ? "Все жилые комплексы" : "Барлық тұрғын үй кешендері"}
            </option>
            {complexes.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <button
            className={filtersOpen ? "filter-btn active" : "filter-btn"}
            onClick={() => setFiltersOpen(!filtersOpen)}
          >
            <Icon name="filter" />
            {filtersOpen ? "Скрыть фильтры" : translate(language, "filters")}
          </button>
          {filtersOpen && (
            <button
              className="filter-btn"
              onClick={() => {
                setStatus("all");
                setPriority("all");
                setComplexFilter("all");
                setQuery("");
              }}
            >
              Сбросить
            </button>
          )}
        </div>
        <div className="data-table request-data-table">
          <div className="tr th">
            <div />
            <div>ЗАЯВКА</div>
            <div>ОБРАЩЕНИЕ</div>
            <div>ЖК / АДРЕС</div>
            <div>ПРИОРИТЕТ</div>
            <div>ОТВЕТСТВЕННЫЙ</div>
            <div>СТАТУС</div>
            <div>СРОК</div>
            <div />
          </div>
          {scoped.slice((pageIndex - 1) * perPage, pageIndex * perPage).map((request) => (
            <button className="tr request-tr" key={request.id} onClick={() => onOpen(request.id)}>
              <div>
                <i className={`priority-mark ${request.priority}`} />
              </div>
              <div>
                <b className="link">{request.id}</b>
                <span>{request.createdAt}</span>
              </div>
              <div>
                <b>{request.category}</b>
                <span>{request.title}</span>
              </div>
              <div>
                <b>{complexes.find((item) => item.id === request.complexId)?.name}</b>
                <span>
                  {request.address} · кв. {request.apartment}
                </span>
              </div>
              <div>
                <PriorityBadge priority={request.priority} />
              </div>
              <div>
                <b>{request.assigneeName || "Не назначен"}</b>
                <span>{request.assigneeId ? "На смене" : "Требует назначения"}</span>
              </div>
              <div>
                <StatusBadge status={request.status} />
              </div>
              <div>
                <b>{request.dueAt}</b>
              </div>
              <div>
                <Icon name="chevron" size={14} />
              </div>
            </button>
          ))}
        </div>
        <div className="pagination">
          <span>
            Показано {Math.min(scoped.length, pageIndex * perPage)} из {scoped.length}
          </span>
          <div>
            <button
              disabled={pageIndex <= 1}
              onClick={() => setPageIndex(Math.max(1, pageIndex - 1))}
            >
              ‹
            </button>
            {Array.from({ length: Math.max(1, Math.ceil(scoped.length / perPage)) }, (_, index) => (
              <button
                key={index}
                className={pageIndex === index + 1 ? "active" : ""}
                onClick={() => setPageIndex(index + 1)}
              >
                {index + 1}
              </button>
            ))}
            <button
              disabled={pageIndex >= Math.ceil(scoped.length / perPage)}
              onClick={() => setPageIndex(pageIndex + 1)}
            >
              ›
            </button>
          </div>
        </div>
      </section>
      </>
      )}
    </>
  );
}

function TaskModeView({
  mode,
  requests,
  onOpen,
  onUpdate,
  technicianId,
  technicianName,
}: {
  mode: string;
  requests: ServiceRequest[];
  onOpen: (id: string) => void;
  onUpdate: (id: string, patch: Partial<ServiceRequest>, action?: string) => void;
  technicianId?: string;
  technicianName?: string;
}) {
  const activeStatuses: RequestStatus[] = ["accepted", "assigned", "inProgress"];
  const list = requests.filter((request) => {
    if (mode === "new") return request.status === "new";
    if (mode === "inProgress") return activeStatuses.includes(request.status);
    if (mode === "waitingMaterials") return request.status === "waitingMaterials";
    if (mode === "completed") return request.status === "completed" || request.status === "closed";
    if (mode === "critical") return request.priority === "critical" || request.priority === "high";
    return true;
  });

  const accept = (request: ServiceRequest) =>
    onUpdate(
      request.id,
      {
        status: "inProgress",
        assigneeId: technicianId ?? request.assigneeId,
        assigneeName: technicianName || request.assigneeName,
      },
      "Задание принято в работу",
    );

  const materialsReady = (request: ServiceRequest) =>
    onUpdate(request.id, { status: "inProgress" }, "Материалы получены, работа продолжена");

  if (list.length === 0) {
    return (
      <section className="card task-empty">
        <Icon name="check" size={24} />
        <b>Здесь пока пусто</b>
        <span>
          {mode === "new"
            ? "Новых заданий нет — все обращения уже приняты."
            : mode === "waitingMaterials"
              ? "Нет заданий, ожидающих материалы."
              : mode === "completed"
                ? "Выполненных заданий пока нет."
                : "Активных заданий нет."}
        </span>
      </section>
    );
  }

  if (mode === "new" || mode === "critical") {
    return (
      <div className="task-card-grid">
        {list.map((request) => (
          <article className={`task-card ${request.priority}`} key={request.id}>
            <div className="task-card-top">
              <span className="task-id">{request.id}</span>
              <PriorityBadge priority={request.priority} />
            </div>
            <h3>{request.title}</h3>
            <p className="task-category">{request.category}</p>
            <div className="task-address">
              <Icon name="place" size={14} />
              <span>
                {complexes.find((item) => item.id === request.complexId)?.name} · кв.{" "}
                {request.apartment}
              </span>
            </div>
            <div className="task-meta">
              <span>Создано: {request.createdAt}</span>
              <span>Срок: {request.dueAt}</span>
            </div>
            {request.residentPhone && (
              <a className="task-phone" href={`tel:${request.residentPhone}`}>
                <Icon name="phone" size={13} /> {request.residentName} · {request.residentPhone}
              </a>
            )}
            <div className="task-actions">
              <button className="btn secondary" onClick={() => onOpen(request.id)}>
                Открыть
              </button>
              {mode === "new" && (
                <button className="btn primary" onClick={() => accept(request)}>
                  <Icon name="check" /> Принять
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    );
  }

  if (mode === "inProgress") {
    return (
      <section className="card task-progress-card">
        {list.map((request) => {
          const step = ["accepted", "assigned", "inProgress"].indexOf(request.status);
          const percent = Math.max(20, Math.round(((step + 1) / 3) * 100));
          return (
            <button className="task-progress-row" key={request.id} onClick={() => onOpen(request.id)}>
              <span className="task-progress-icon">
                <Icon name="clock" size={16} />
              </span>
              <div className="task-progress-main">
                <b>{request.title}</b>
                <span>
                  {request.id} · кв. {request.apartment} ·{" "}
                  {complexes.find((item) => item.id === request.complexId)?.name}
                </span>
                <div className="task-progress-bar">
                  <i style={{ width: `${percent}%` }} />
                </div>
              </div>
              <span className="task-assignee">{request.assigneeName || "Не назначен"}</span>
              <StatusBadge status={request.status} />
              <Icon name="chevron" size={14} />
            </button>
          );
        })}
      </section>
    );
  }

  if (mode === "waitingMaterials") {
    return (
      <section className="card material-card">
        <div className="finance-note">
          <Icon name="alert" size={16} />
          <span>Эти задания ждут запчасти или расходники. После получения нажмите «Материалы получены».</span>
        </div>
        {list.map((request) => (
          <div className="material-row" key={request.id}>
            <span className="material-icon">
              <Icon name="bolt" size={16} />
            </span>
            <div>
              <b>{request.title}</b>
              <span>
                {request.id} · кв. {request.apartment} ·{" "}
                {complexes.find((item) => item.id === request.complexId)?.name}
              </span>
              <small>{request.description}</small>
            </div>
            <span className="task-assignee">{request.assigneeName || "Не назначен"}</span>
            <button className="btn secondary" onClick={() => onOpen(request.id)}>
              Открыть
            </button>
            <button className="btn primary" onClick={() => materialsReady(request)}>
              Материалы получены
            </button>
          </div>
        ))}
      </section>
    );
  }

  return (
    <section className="card completed-card">
      {list.map((request) => (
        <button className="completed-row" key={request.id} onClick={() => onOpen(request.id)}>
          <span className="completed-check">
            <Icon name="check" size={15} />
          </span>
          <div>
            <b>{request.title}</b>
            <span>
              {request.id} · кв. {request.apartment} ·{" "}
              {complexes.find((item) => item.id === request.complexId)?.name}
            </span>
          </div>
          <span className="task-assignee">{request.assigneeName || "Не назначен"}</span>
          <span className="completed-date">{request.dueAt}</span>
          <Badge tone="green">Выполнено</Badge>
        </button>
      ))}
    </section>
  );
}

export function RequestDetail({ id, onBack }: { id: string; onBack: () => void }) {
  const { requests, updateRequest, role, language } = useAppStore();
  const request = requests.find((item) => item.id === id);
  const [comment, setComment] = useState("");
  if (!request)
    return (
      <div className="card not-found">
        Заявка не найдена <button onClick={onBack}>Назад</button>
      </div>
    );
  const canManage = ["dispatcher", "manager", "technician"].includes(role);
  const updateStatus = (status: RequestStatus) =>
    updateRequest(id, { status }, `Статус изменён на «${statusNames[language][status]}»`);
  const assign = (employeeId: string) => {
    const employee = employees.find((item) => item.id === employeeId);
    updateRequest(
      id,
      { assigneeId: employee?.id, assigneeName: employee?.name, status: "assigned" },
      `Назначен исполнитель ${employee?.name}`,
    );
  };
  const sendComment = () => {
    if (!comment.trim()) return;
    updateRequest(
      id,
      {
        comments: [
          ...request.comments,
          {
            id: crypto.randomUUID(),
            author: role === "resident" ? request.residentName : "Айдана Сеитова",
            text: comment,
            date: "Только что",
          },
        ],
      },
      "Добавлен комментарий",
    );
    setComment("");
  };
  return (
    <>
      <button className="back" onClick={onBack}>
        ← {language === "RU" ? "Назад к заявкам" : "Өтінімдерге оралу"}
      </button>
      <div className="detail-head">
        <div>
          <div className="detail-title">
            <h1>{request.id}</h1>
            <StatusBadge status={request.status} />
            <PriorityBadge priority={request.priority} />
          </div>
          <p>
            {request.createdAt} · {request.residentName}
          </p>
        </div>
        {canManage && (
          <div>
            <select
              className="detail-control"
              value={request.assigneeId || ""}
              onChange={(event) => assign(event.target.value)}
            >
              <option value="">Назначить сотрудника</option>
              {employees.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {item.position}
                </option>
              ))}
            </select>
            <select
              className="status-select"
              value={request.status}
              onChange={(event) => updateStatus(event.target.value as RequestStatus)}
            >
              {(Object.keys(statusNames.RU) as RequestStatus[]).map((item) => (
                <option key={item} value={item}>
                  {statusNames[language][item]}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      <div className="detail-grid">
        <div className="detail-main">
          <section className="card detail-card">
            <div className="section-title">
              <h3>{request.category}</h3>
              <span className="category-icon">
                <Icon name="bolt" />
              </span>
            </div>
            <h2>{request.title}</h2>
            <p>{request.description}</p>
            <div className="request-meta-grid">
              <Info
                label="Жилой комплекс"
                value={complexes.find((item) => item.id === request.complexId)?.name || ""}
              />
              <Info
                label="Адрес и квартира"
                value={`${request.address}, кв. ${request.apartment}`}
              />
              <Info label="Дата создания" value={request.createdAt} />
              <Info label="Срок выполнения" value={request.dueAt} />
            </div>
            <div className="photo-row">
              {request.photos.length ? (
                request.photos.map((photo, index) =>
                  photo.startsWith("data:") ? (
                    <img className="request-photo" src={photo} alt="Фото обращения" key={index} />
                  ) : (
                    <div className="photo-placeholder plumbing" key={index}>
                      <span>Фото обращения</span>
                    </div>
                  ),
                )
              ) : (
                <div className="no-photos">
                  <Icon name="file" />
                  Фотографии не приложены
                </div>
              )}
            </div>
          </section>
          <section className="card tabs-card">
            <h3>Переписка по заявке</h3>
            <div className="comments">
              {request.comments.length === 0 && <p className="muted-copy">Комментариев пока нет</p>}
              {request.comments.map((item) => (
                <div className="comment" key={item.id}>
                  <div className="avatar small">
                    {item.author
                      .split(" ")
                      .map((part) => part[0])
                      .join("")
                      .slice(0, 2)}
                  </div>
                  <div>
                    <b>{item.author}</b>
                    <time>{item.date}</time>
                    <p>{item.text}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="comment-box">
              <div className="avatar small">АС</div>
              <div>
                <textarea
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  placeholder="Добавить комментарий..."
                />
                <div>
                  <label className="attach">
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onClick={(event) => event.stopPropagation()}
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () =>
                          updateRequest(
                            id,
                            {
                              photos: [...request.photos, String(reader.result)],
                            },
                            `Добавлено фото: ${file.name}`,
                          );
                        reader.readAsDataURL(file);
                      }}
                    />
                    Прикрепить фото
                  </label>
                  <button
                    className="btn primary small-btn"
                    onClick={sendComment}
                    disabled={!comment.trim()}
                  >
                    Отправить
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
        <aside className="detail-side">
          {role !== "resident" && (
            <>
              <section className="card info-card">
                <h3>Заявитель</h3>
                <div className="person-card">
                  <div className="avatar">
                    {request.residentName
                      .split(" ")
                      .map((part) => part[0])
                      .join("")
                      .slice(0, 2)}
                  </div>
                  <div>
                    <b>{request.residentName}</b>
                    <span>Квартира {request.apartment}</span>
                    <small>{request.residentPhone}</small>
                  </div>
                </div>
                <button
                  className="btn secondary wide"
                  onClick={() =>
                    updateRequest(
                      id,
                      {
                        comments: [
                          ...request.comments,
                          {
                            id: crypto.randomUUID(),
                            author: "Управляющая компания",
                            text: `Написали жителю по заявке ${request.id}. Откройте «Сообщения», чтобы продолжить переписку.`,
                            date: "Только что",
                          },
                        ],
                      },
                      "Начата переписка с жителем",
                    )
                  }
                >
                  <Icon name="message" />
                  Написать жителю
                </button>
              </section>
              <section className="card info-card">
                <h3>История изменений</h3>
                <div className="timeline">
                  {request.history.map((item) => (
                    <div key={item.id}>
                      <i />
                      <span>
                        <b>{item.action}</b>
                        <small>
                          {item.date} · {item.user}
                        </small>
                      </span>
                    </div>
                  ))}
                </div>
                {canManage && request.status !== "closed" && (
                  <button
                    className="btn primary wide"
                    onClick={() => updateStatus(nextStatus(request.status))}
                  >
                    Следующий статус
                  </button>
                )}
              </section>
            </>
          )}
        </aside>
      </div>
    </>
  );
}

export function CreateRequestPage({
  onCreated,
  onCancel,
}: {
  onCreated: (id: string) => void;
  onCancel: () => void;
}) {
  const { addRequest, role, user } = useAppStore();
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    category: "",
    title: "",
    description: "",
    complexId: user?.complexId ?? "comfort",
    address:
      complexes.find((complex) => complex.id === user?.complexId)?.address ??
      "ул. Керей-Жанибек хандар, 17",
    apartment: role === "resident" ? user?.apartment ?? "" : "",
    priority: "medium" as RequestPriority,
  });
  const set = (key: string, value: string) => setForm((current) => ({ ...current, [key]: value }));
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.category || !form.title || !form.description || !form.apartment)
      return setError("Заполните обязательные поля");
    const request = addRequest({
      ...form,
      createdAt: new Date().toLocaleString("ru-RU"),
      residentId: role === "resident" ? user?.id ?? "res-1" : "new-resident",
      residentName:
        role === "resident"
          ? `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim() || "Житель"
          : "Житель из обращения",
      residentPhone: role === "resident" ? user?.phone ?? "" : "+7 707 123 45 67",
      status: "new",
      dueAt: "Завтра, 12:00",
      photos: [],
    });
    onCreated(request.id);
  };
  return (
    <>
      <PageHeader
        eyebrow="НОВОЕ ОБРАЩЕНИЕ"
        title="Создание заявки"
        description="Опишите проблему — диспетчер назначит подходящего специалиста"
      />
      <form className="card create-request-form" onSubmit={submit}>
        {error && (
          <div className="form-error">
            <Icon name="alert" size={15} />
            {error}
          </div>
        )}
        <div className="form-grid">
          <label>
            Категория
            <select value={form.category} onChange={(event) => set("category", event.target.value)}>
              <option value="">Выберите категорию</option>
              {[
                "Сантехника",
                "Электрика",
                "Отопление",
                "Уборка",
                "Лифты",
                "Двери и замки",
                "Водоснабжение",
                "Общедомовое имущество",
                "Другое",
              ].map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label>
            Приоритет
            <select value={form.priority} onChange={(event) => set("priority", event.target.value)}>
              <option value="low">Низкий</option>
              <option value="medium">Средний</option>
              <option value="high">Высокий</option>
              <option value="critical">Критический</option>
            </select>
          </label>
          <label className="span2">
            Тема
            <input
              value={form.title}
              onChange={(event) => set("title", event.target.value)}
              placeholder="Кратко опишите проблему"
            />
          </label>
          <label className="span2">
            Описание
            <textarea
              value={form.description}
              onChange={(event) => set("description", event.target.value)}
              placeholder="Подробное описание ситуации..."
            />
          </label>
          <label>
            Адрес
            <input value={form.address} onChange={(event) => set("address", event.target.value)} />
          </label>
          <label>
            Квартира
            <input
              value={form.apartment}
              onChange={(event) => set("apartment", event.target.value)}
            />
          </label>
          <label className="span2">
            <div className="upload">
              <Icon name="plus" />
              <b>Добавить фотографии</b>
              <span>PNG, JPG до 10 МБ</span>
            </div>
          </label>
        </div>
        <div className="form-actions">
          <button type="button" className="btn secondary" onClick={onCancel}>
            Отмена
          </button>
          <button className="btn primary">Отправить обращение</button>
        </div>
      </form>
    </>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}
