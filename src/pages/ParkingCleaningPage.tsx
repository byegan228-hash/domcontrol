import { useState } from "react";
import { useAppStore } from "../store/AppStore";
import { Icon } from "../components/Icon";
import { Badge, KpiCard, PageHeader } from "../components/ui";
import type { CleaningTask, ParkingSpace } from "../types";

export function ParkingCleaningPage({
  initialTab = "parking",
}: {
  initialTab?: "parking" | "cleaning";
}) {
  const {
    parkingSpaces: spaces,
    cleaningTasks: tasks,
    addParkingSpace,
    updateParkingSpace,
    addCleaningTask,
    updateCleaningTask,
  } = useAppStore();
  const [tab, setTab] = useState(initialTab);
  const [query, setQuery] = useState("");

  const addSpace = () => {
    const nextNumber = spaces.length + 1;
    addParkingSpace({
      number: `A-${String(nextNumber).padStart(2, "0")}`,
      apartment: "—",
      owner: "—",
      car: "—",
      status: "free",
    });
  };

  const addTask = () => {
    addCleaningTask({
      zone: "Новая зона",
      employee: "Не назначен",
      date: new Date().toLocaleDateString("ru-RU"),
      time: "09:00–10:00",
      work: "Плановая уборка",
      status: "planned",
    });
  };

  const cycleSpace = (id: string) => {
    const space = spaces.find((item) => item.id === id);
    if (!space) return;
    const order: ParkingSpace["status"][] = ["free", "occupied", "reserved", "unavailable"];
    const next = order[(order.indexOf(space.status) + 1) % order.length];
    updateParkingSpace(id, {
      status: next,
      owner: next === "free" ? "—" : space.owner === "—" ? "Демо-владелец" : space.owner,
      car: next === "free" ? "—" : space.car === "—" ? "A 001 AA" : space.car,
      apartment: next === "free" ? "—" : space.apartment === "—" ? "999" : space.apartment,
    });
  };

  const toggleTask = (id: string) => {
    const task = tasks.find((item) => item.id === id);
    if (!task) return;
    updateCleaningTask(id, {
      status: task.status === "completed" ? "planned" : "completed",
    });
  };

  const freeCount = spaces.filter((space) => space.status === "free").length;
  const occupiedCount = spaces.filter((space) => space.status === "occupied").length;
  const unavailableCount = spaces.filter((space) => space.status === "unavailable").length;

  return (
    <>
      <PageHeader
        eyebrow="FACILITY MANAGEMENT"
        title="Парковка и уборка"
        description="Контроль инфраструктуры и плановых работ"
        action={tab === "parking" ? "Добавить место" : "Новое задание"}
        onAction={() => (tab === "parking" ? addSpace() : addTask())}
      />
      <div className="module-switch">
        <button className={tab === "parking" ? "active" : ""} onClick={() => setTab("parking")}>
          <Icon name="parking" />
          Парковка
        </button>
        <button className={tab === "cleaning" ? "active" : ""} onClick={() => setTab("cleaning")}>
          <Icon name="check" />
          Уборка
        </button>
      </div>
      {tab === "parking" ? (
        <>
          <section className="kpi-grid parking-kpis">
            <KpiCard label="Всего мест" value={String(spaces.length)} change="" icon="parking" />
            <KpiCard label="Занято" value={String(occupiedCount)} change="" icon="user" tone="purple" />
            <KpiCard label="Свободно" value={String(freeCount)} change="" icon="check" tone="green" />
            <KpiCard
              label="Недоступно"
              value={String(unavailableCount)}
              change=""
              icon="alert"
              tone="orange"
            />
          </section>
          <div className="parking-layout">
            <section className="card parking-map">
              <div className="card-head">
                <div>
                  <h3>Схема парковки · уровень −1</h3>
                  <p>Нажмите на место для редактирования</p>
                </div>
                <select>
                  <option>Сектор A</option>
                </select>
              </div>
              <div className="parking-grid">
                {spaces.map((space) => (
                  <button
                    className={space.status}
                    key={space.id}
                    onClick={() => cycleSpace(space.id)}
                    title="Нажмите, чтобы изменить статус места"
                  >
                    <b>{space.number}</b>
                    <span>{space.car === "—" ? "Свободно" : space.car.split(" ")[0]}</span>
                  </button>
                ))}
              </div>
              <div className="parking-legend">
                <span>
                  <i className="free" />
                  Свободно
                </span>
                <span>
                  <i className="occupied" />
                  Занято
                </span>
                <span>
                  <i className="reserved" />
                  Резерв
                </span>
                <span>
                  <i className="unavailable" />
                  Недоступно
                </span>
              </div>
            </section>
            <section className="card parking-list">
              <div className="table-search">
                <Icon name="search" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Место, владелец, авто"
                />
              </div>
              {spaces
                .filter((item) =>
                  `${item.number}${item.owner}${item.car}`
                    .toLowerCase()
                    .includes(query.toLowerCase()),
                )
                .slice(0, 9)
                .map((space) => (
                  <div key={space.id}>
                    <b>{space.number}</b>
                    <span>
                      {space.owner}
                      <small>{space.car}</small>
                    </span>
                    <Badge
                      tone={
                        space.status === "free"
                          ? "green"
                          : space.status === "reserved"
                            ? "orange"
                            : space.status === "unavailable"
                              ? "red"
                              : "blue"
                      }
                    >
                      {space.status === "free"
                        ? "Свободно"
                        : space.status === "occupied"
                          ? "Занято"
                          : space.status === "reserved"
                            ? "Резерв"
                            : "Недоступно"}
                    </Badge>
                    <button
                      onClick={() => cycleSpace(space.id)}
                      title="Изменить статус места"
                    >
                      <Icon name="more" />
                    </button>
                  </div>
                ))}
            </section>
          </div>
        </>
      ) : (
        <CleaningView tasks={tasks} onToggle={toggleTask} />
      )}
    </>
  );
}

function CleaningView({
  tasks,
  onToggle,
}: {
  tasks: CleaningTask[];
  onToggle: (id: string) => void;
}) {
  const [filterOpen, setFilterOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [weekOffset, setWeekOffset] = useState(0);
  const months = [
    "января",
    "февраля",
    "марта",
    "апреля",
    "мая",
    "июня",
    "июля",
    "августа",
    "сентября",
    "октября",
    "ноября",
    "декабря",
  ];
  const parseTaskDate = (value: string) => {
    const match = value.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
    if (match) return new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1]));
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  };
  const latestTaskDate = tasks.reduce<Date | null>((latest, task) => {
    const date = parseTaskDate(task.date);
    if (!date) return latest;
    return !latest || date > latest ? date : latest;
  }, null);
  const anchor = latestTaskDate ?? new Date();
  const monday = new Date(anchor);
  monday.setDate(anchor.getDate() - ((anchor.getDay() + 6) % 7));
  monday.setHours(0, 0, 0, 0);
  const weekStart = new Date(monday);
  weekStart.setDate(monday.getDate() + weekOffset * 7);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  const sameMonth = weekStart.getMonth() === weekEnd.getMonth();
  const rangeLabel = sameMonth
    ? `${weekStart.getDate()}–${weekEnd.getDate()} ${months[weekEnd.getMonth()]} ${weekEnd.getFullYear()}`
    : `${weekStart.getDate()} ${months[weekStart.getMonth()]} – ${weekEnd.getDate()} ${months[weekEnd.getMonth()]} ${weekEnd.getFullYear()}`;
  const dayNames = ["ПН", "ВТ", "СР", "ЧТ", "ПТ", "СБ", "ВС"];
  const days = dayNames.map((name, index) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + index);
    return `${name} ${date.getDate()}`;
  });
  const visible = tasks.filter((task) =>
    `${task.zone}${task.work}${task.employee}`.toLowerCase().includes(query.toLowerCase()),
  );
  const tasksForDay = (index: number) => {
    const target = new Date(weekStart);
    target.setDate(weekStart.getDate() + index);
    return tasks.filter((task) => {
      const date = parseTaskDate(task.date);
      return (
        date !== null &&
        date.getFullYear() === target.getFullYear() &&
        date.getMonth() === target.getMonth() &&
        date.getDate() === target.getDate()
      );
    });
  };
  return (
    <>
      <div className="cleaning-calendar card">
        <div className="calendar-head">
          <button onClick={() => setWeekOffset(weekOffset - 1)}>‹</button>
          <h3>{rangeLabel}</h3>
          <button onClick={() => setWeekOffset(weekOffset + 1)}>›</button>
        </div>
        <div className="week-grid">
          {days.map((day, index) => (
            <div key={day}>
              <b>{day}</b>
              {tasksForDay(index).map((task) => (
                <span className={task.status} key={task.id}>
                  <small>{task.time.split("–")[0]}</small>
                  {task.zone}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
      <section className="card module-table">
        <div className="card-head">
          <div>
            <h3>Все задания по уборке</h3>
            <p>Нажмите на задание, чтобы отметить его выполненным</p>
          </div>
          <button className="btn secondary" onClick={() => setFilterOpen(!filterOpen)}>
            <Icon name="filter" />
            Фильтры
          </button>
        </div>
        {filterOpen && (
          <div className="table-tools generic-tools">
            <div className="table-search">
              <Icon name="search" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Зона, работа или исполнитель..."
              />
            </div>
            <button
              className="link-button"
              onClick={() => {
                setQuery("");
              }}
            >
              Сбросить
            </button>
          </div>
        )}
        <div className="simple-data">
          <div className="simple-row head">
            <span>ЗОНА</span>
            <span>РАБОТА</span>
            <span>ИСПОЛНИТЕЛЬ</span>
            <span>ДАТА И ВРЕМЯ</span>
            <span>СТАТУС</span>
          </div>
          {visible.map((task) => (
            <button
              type="button"
              className="simple-row"
              key={task.id}
              onClick={() => onToggle(task.id)}
              title="Нажмите, чтобы изменить статус"
            >
              <b>{task.zone}</b>
              <span>{task.work}</span>
              <span>{task.employee}</span>
              <span>
                {task.date} · {task.time}
              </span>
              <Badge
                tone={
                  task.status === "completed"
                    ? "green"
                    : task.status === "overdue"
                      ? "red"
                      : task.status === "inProgress"
                        ? "purple"
                        : "blue"
                }
              >
                {task.status === "completed"
                  ? "Выполнено"
                  : task.status === "overdue"
                    ? "Просрочено"
                    : task.status === "inProgress"
                      ? "В работе"
                      : "Запланировано"}
              </Badge>
            </button>
          ))}
          {visible.length === 0 && (
            <div className="simple-row">
              <b>Ничего не найдено</b>
              <span>Измените поиск</span>
              <span>—</span>
              <span>—</span>
              <Badge tone="gray">Пусто</Badge>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
