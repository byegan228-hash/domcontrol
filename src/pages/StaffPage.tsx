import { useMemo, useState } from "react";
import { useAppStore } from "../store/AppStore";
import { Icon } from "../components/Icon";
import { Badge, KpiCard, PageHeader } from "../components/ui";
import { complexes, employees } from "../data/demo";

interface StaffMember {
  id: string;
  name: string;
  position: string;
  phone: string;
  complexId: string;
  activeTasks: number;
  shift: "shift" | "off" | "vacation";
  since: string;
}

const EXTRA_STAFF: StaffMember[] = [
  {
    id: "emp-5",
    name: "Ермек Беков",
    position: "Дворник",
    phone: "+7 700 118 24 90",
    complexId: "comfort",
    activeTasks: 2,
    shift: "shift",
    since: "март 2022",
  },
  {
    id: "emp-6",
    name: "Алия Исаева",
    position: "Клинер",
    phone: "+7 708 336 71 05",
    complexId: "comfort",
    activeTasks: 1,
    shift: "off",
    since: "июль 2023",
  },
  {
    id: "emp-7",
    name: "Саян Абдрахманов",
    position: "Управляющий ЖК",
    phone: "+7 701 902 33 17",
    complexId: "comfort",
    activeTasks: 0,
    shift: "shift",
    since: "январь 2021",
  },
  {
    id: "emp-8",
    name: "Карина Темирова",
    position: "Управляющий ЖК",
    phone: "+7 705 447 60 28",
    complexId: "north",
    activeTasks: 1,
    shift: "vacation",
    since: "сентябрь 2020",
  },
];

const STAFF: StaffMember[] = [
  ...employees.map((item) => ({
    ...item,
    shift: (item.activeTasks > 3 ? "shift" : "off") as StaffMember["shift"],
    since: "2022",
  })),
  ...EXTRA_STAFF,
];

const complexName = (id: string) =>
  complexes.find((item) => item.id === id)?.name ?? "Не привязан";

const SHIFT_LABEL: Record<StaffMember["shift"], string> = {
  shift: "На смене",
  off: "Выходной",
  vacation: "Отпуск",
};

const SHIFT_TONE: Record<StaffMember["shift"], "green" | "gray" | "orange"> = {
  shift: "green",
  off: "gray",
  vacation: "orange",
};

/** Сотрудники: только кадровые записи, отдельно от жителей. */
export function StaffPage() {
  const { user } = useAppStore();
  const [query, setQuery] = useState("");
  const [shift, setShift] = useState<"all" | StaffMember["shift"]>("all");

  const scoped = useMemo(() => {
    if (!user || user.role === "director" || user.role === "superadmin") return STAFF;
    return STAFF.filter((item) => !user.complexId || item.complexId === user.complexId);
  }, [user]);

  const visible = scoped.filter((item) => {
    const matches =
      `${item.name}${item.position}${item.phone}`.toLowerCase().includes(query.toLowerCase()) &&
      (shift === "all" || item.shift === shift);
    return matches;
  });

  const onShift = scoped.filter((item) => item.shift === "shift").length;
  const busy = scoped.filter((item) => item.activeTasks > 0).length;
  const totalTasks = scoped.reduce((sum, item) => sum + item.activeTasks, 0);

  return (
    <>
      <PageHeader
        eyebrow="DOMCONTROL"
        title="Сотрудники"
        description="Команда, смены и текущая загрузка по каждому ЖК"
      />

      <section className="kpi-grid">
        <KpiCard label="Всего сотрудников" value={String(scoped.length)} change="" icon="users" />
        <KpiCard label="На смене" value={String(onShift)} change="" icon="check" tone="green" />
        <KpiCard label="С активными задачами" value={String(busy)} change="" icon="bolt" tone="purple" />
        <KpiCard label="Задач в работе" value={String(totalTasks)} change="" icon="ticket" tone="orange" />
      </section>

      <section className="card module-table registry-module">
        <div className="card-head">
          <div>
            <h3>Кадровый состав</h3>
            <p>{visible.length} записей · нажмите на строку, чтобы открыть карточку</p>
          </div>
        </div>
        <div className="table-tools">
          <div className="table-search">
            <Icon name="search" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Имя, должность или телефон..."
            />
          </div>
          <select value={shift} onChange={(event) => setShift(event.target.value as typeof shift)}>
            <option value="all">Все смены</option>
            <option value="shift">На смене</option>
            <option value="off">Выходной</option>
            <option value="vacation">Отпуск</option>
          </select>
        </div>
        <div className="registry-data">
          <div className="registry-row staff-row head">
            <span>СОТРУДНИК</span>
            <span>ЖК</span>
            <span>ЗАДАЧИ</span>
            <span>СМЕНА</span>
          </div>
          {visible.map((item) => (
            <div className="registry-row staff-row" key={item.id}>
              <div className="registry-cell">
                <i className="registry-avatar">{item.name.slice(0, 1)}</i>
                <div>
                  <b>{item.name}</b>
                  <small>
                    {item.position} · {item.phone}
                  </small>
                </div>
              </div>
              <span>{complexName(item.complexId)}</span>
              <span>
                <b>{item.activeTasks}</b>
                <small> в работе</small>
              </span>
              <Badge tone={SHIFT_TONE[item.shift]}>{SHIFT_LABEL[item.shift]}</Badge>
            </div>
          ))}
          {visible.length === 0 && <div className="registry-empty">Сотрудники не найдены</div>}
        </div>
      </section>
    </>
  );
}
