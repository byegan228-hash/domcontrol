import { useMemo, useState } from "react";
import { complexes, addComplex, updateComplex, allComplexes } from "../data/demo";
import {
  getComplexExtra,
  saveComplexExtra,
  registerComplexExtra,
  type ComplexExtra,
} from "../data/complexDetails";
import {
  NewComplexModal,
  EditComplexModal,
  buildNewComplexExtra,
  type ComplexEditPatch,
} from "./ComplexModals";
import { useAppStore } from "../store/AppStore";
import type { ResidentialComplex } from "../types";
import { Icon } from "../components/Icon";
import { Badge, PageHeader } from "../components/ui";

type Complex = ResidentialComplex & { district?: string };

const TABLES = [
  "Дома и подъезды",
  "Квартиры",
  "Жители",
  "Сотрудники",
  "Заявки",
  "Финансы",
  "Коммунальные услуги",
  "Парковка",
  "Уборка",
  "Объявления",
];

const statusTone: Record<string, string> = {
  Активен: "green",
  Исправно: "green",
  Выполнено: "green",
  "Выполнена": "green",
  Опубликовано: "green",
  "В работе": "purple",
  Проверка: "orange",
  "Требует внимания": "orange",
  "Ожидает материалов": "orange",
  Резерв: "orange",
  Запланировано: "blue",
  Новая: "blue",
  Черновик: "gray",
  Просрочено: "red",
  Недоступно: "red",
  "Долг": "red",
};

function tone(status: string) {
  return statusTone[status] ?? "blue";
}

const money = (value: number) => `${value.toLocaleString("ru-RU")} ₸`;
const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

export function complexLabel(name: string) {
  // Латинские названия (Nexpo, Qasteev) пишутся без кавычек-ёлочек.
  return /^[A-Za-z]/.test(name) ? name : `ЖК «${name}»`;
}

export function ComplexesPage({
  selectedId,
  onOpen,
}: {
  selectedId?: string;
  onOpen: (id: string) => void;
}) {
  const [tab, setTab] = useState("Общая информация");
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const items = useMemo(() => allComplexes(), [reloadKey]);
  const selected = items.find((item) => item.id === selectedId);
  const reload = () => setReloadKey((key) => key + 1);

  const openComplex = (id: string) => {
    setTab("Общая информация");
    onOpen(id);
  };

  if (selected) {
    const extra = getComplexExtra(selected.id);
    if (!extra) {
      return (
        <>
          <button className="back" onClick={() => onOpen("")}>
            ← Все жилые комплексы
          </button>
          <section className="card info-overview">
            <h3>{complexLabel(selected.name)}</h3>
            <p>
              <span>Адрес</span>
              <b>{selected.address}</b>
            </p>
            <p>
              <span>Статус</span>
              <b>Карточка наполняется</b>
            </p>
          </section>
        </>
      );
    }
    return (
      <>
        <button className="back" onClick={() => onOpen("")}>
          ← Все жилые комплексы
        </button>
        <div className="complex-detail-hero card">
          <div
            className="complex-cover-photo small"
            style={{
              backgroundImage: selected.cover ? `url(${selected.cover})` : undefined,
              backgroundColor: selected.color,
              backgroundPosition: selected.coverPosition ?? "center",
            }}
          >
            {!selected.cover && <Icon name="building" size={32} />}
          </div>
          <div>
            <Badge tone={selected.status === "active" ? "green" : "orange"}>
              {selected.status === "active" ? "Активен" : "На обслуживании"}
            </Badge>
            <h1>{complexLabel(selected.name)}</h1>
            <p>
              {selected.address}
              {selected.district ? `, ${selected.district}` : ""}, Астана · управляющий{" "}
              {selected.manager}
            </p>
          </div>
          <button
            className="btn secondary"
            onClick={() => setEditOpen(true)}
          >
            <Icon name="settings" />
            Редактировать
          </button>
        </div>
        <div className="complex-tabs">
          {["Общая информация", ...TABLES].map((item) => (
            <button className={tab === item ? "active" : ""} onClick={() => setTab(item)} key={item}>
              {item}
            </button>
          ))}
        </div>
        {tab === "Общая информация" ? (
          <ComplexOverview complex={selected} extra={extra} />
        ) : (
          <ComplexTable tab={tab} complex={selected} extra={extra} />
        )}
        {editOpen && (
          <EditComplexModal
            complex={selected}
            onClose={() => setEditOpen(false)}
            onSave={(patch: ComplexEditPatch) => {
              saveComplexExtra(selected.id, {
                district: patch.district,
                phone: patch.phone,
                email: patch.email,
                workingHours: patch.workingHours,
              });
              updateComplex(selected.id, patch);
              reload();
              setEditOpen(false);
            }}
          />
        )}
      </>
    );
  }

  const totalResidents = items.reduce((sum, item) => sum + item.residents, 0);
  const totalApartments = items.reduce((sum, item) => sum + item.apartments, 0);
  const totalBuildings = items.reduce((sum, item) => sum + item.buildings, 0);
  const totalArea = items.reduce(
    (sum, item) => sum + (getComplexExtra(item.id)?.totalArea ?? 0),
    0,
  );

  return (
    <>
      <PageHeader
        eyebrow="ОБЪЕКТЫ УПРАВЛЕНИЯ"
        title="Жилые комплексы"
        description={`${items.length} жилых комплекса · ${totalBuildings} дом · ${totalApartments.toLocaleString("ru-RU")} квартир`}
        action="Добавить ЖК"
        onAction={() => setCreateOpen(true)}
      />
      <div className="summary-strip card">
        <Summary icon="building" label="Общий жилой фонд" value={`${totalArea.toLocaleString("ru-RU")} м²`} />
        <Summary icon="home" label="Заселённость" value="94,2%" />
        <Summary icon="users" label="Активные жители" value={totalResidents.toLocaleString("ru-RU")} />
        <Summary icon="ticket" label="Заявок за месяц" value="1 842" />
      </div>
      <div className="complex-grid">
        {items.map((item) => (
          <article className="complex-card card" key={item.id}>
            <button
              className="complex-cover photo"
              onClick={() => openComplex(item.id)}
              aria-label={`Открыть ${complexLabel(item.name)}`}
              style={{
                ["--cover-image" as string]: item.cover ? `url(${item.cover})` : undefined,
                backgroundColor: item.color,
                backgroundPosition: item.coverPosition ?? "center",
              }}
            >
              <span>
                <i />
                {item.status === "active" ? "Активен" : "На обслуживании"}
              </span>
            </button>
            <div className="complex-body">
              <div className="complex-title">
                <div>
                  <h3>{complexLabel(item.name)}</h3>
                  <p>
                    {item.address}, {item.district ?? "Астана"}
                  </p>
                </div>
              </div>
              <div className="complex-stats">
                <div>
                  <span>Домов</span>
                  <b>{item.buildings}</b>
                </div>
                <div>
                  <span>Квартир</span>
                  <b>{item.apartments}</b>
                </div>
                <div>
                  <span>Жителей</span>
                  <b>{item.residents}</b>
                </div>
              </div>
              <div className="manager">
                <div className="avatar">{initials(item.manager)}</div>
                <div>
                  <span>Управляющий</span>
                  <b>{item.manager}</b>
                </div>
              </div>
              <div className="payment">
                <span>
                  Платёжная дисциплина <b>{item.paymentRate}%</b>
                </span>
                <div>
                  <i style={{ width: `${item.paymentRate}%`, background: item.color }} />
                </div>
              </div>
              <button className="complex-open" onClick={() => openComplex(item.id)}>
                Открыть карточку <Icon name="chevron" size={15} />
              </button>
            </div>
          </article>
        ))}
      </div>
      {createOpen && (
        <NewComplexModal
          onClose={() => setCreateOpen(false)}
          onOpenComplex={(id) => {
            reload();
            openComplex(id);
          }}
          onCreate={(value) => {
            const id = value.id;
            const extra = registerComplexExtra(id, buildNewComplexExtra(value));
            addComplex({
              id,
              name: value.name,
              address: value.address,
              district: value.district,
              buildings: value.buildings,
              entrances: value.buildings * 2,
              apartments: value.buildings * 96,
              residents: value.buildings * 190,
              manager: value.manager,
              paymentRate: 90,
              status: "active",
              color: "#3159d8",
              cover: extra.cover,
              coverPosition: extra.coverPosition,
            });
            reload();
            return { id };
          }}
        />
      )}
    </>
  );
}

function ComplexOverview({ complex, extra }: { complex: Complex; extra?: ComplexExtra }) {
  const { requests } = useAppStore();
  if (!extra) return null;
  const overview: [string, string][] = [
    ["Адрес", `${complex.address}, ${extra.city}`],
    ["Район", extra.district],
    ["Застройщик", extra.developer],
    ["Класс жилья", extra.buildClass],
    ["Год постройки", extra.builtYear],
    ["Количество домов", `${extra.houses.length}`],
    ["Подъездов", `${complex.entrances}`],
    ["Квартир", complex.apartments.toLocaleString("ru-RU")],
    ["Жителей", complex.residents.toLocaleString("ru-RU")],
    ["Общая площадь", `${extra.totalArea.toLocaleString("ru-RU")} м²`],
    ["Жилая площадь", `${extra.livingArea.toLocaleString("ru-RU")} м²`],
    ["Коммерческие помещения", `${extra.commercialArea.toLocaleString("ru-RU")} м²`],
    ["Парковочных мест", `${extra.parkingPlaces}`],
    ["Озеленение", extra.greenArea],
    ["Приборы учёта", `${extra.meters}`],
  ];
  const infra: [string, string, string][] = [
    ["Лифты", `${extra.lifts} объектов`, "Исправно"],
    ["Видеонаблюдение", `${extra.cctv} камер`, "Исправно"],
    ["Пожарная система", `${extra.fireSystems} объектов`, "Проверка"],
    ["Домофоны", `${extra.intercoms} объектов`, "Исправно"],
    ["Парковочные места", `${extra.parkingPlaces} мест`, "Исправно"],
    ["Детские площадки", "2 объекта", "Исправно"],
  ];
  const activeRequests = requests.filter((item) => item.complexId === complex.id).length;
  const localStaff = extra.staff;
  return (
    <>
      <div className="complex-detail-grid">
        <section className="card info-overview">
          <h3>Паспорт объекта</h3>
          <div>
            {overview.map(([label, value]) => (
              <Info label={label} value={value} key={label} />
            ))}
          </div>
        </section>
        <section className="card infrastructure">
          <h3>Инфраструктура</h3>
          {infra.map(([label, value, status], index) => (
            <div key={label}>
              <span>{label}</span>
              <b>{value}</b>
              <Badge tone={index === 2 ? "orange" : "green"}>{status}</Badge>
            </div>
          ))}
        </section>
      </div>
      <div className="complex-detail-grid contacts-grid">
        <section className="card info-overview">
          <h3>Управляющая компания</h3>
          <div>
            <Info label="Управляющий" value={complex.manager} />
            <Info label="Застройщик" value={extra.developer} />
            <Info label="Телефон офиса" value={extra.phone} />
            <Info label="Электронная почта" value={extra.email} />
            <Info label="Приём жителей" value={extra.workingHours} />
            <Info label="Код домофона" value={extra.entranceCode} />
            <Info label="Открытых заявок" value={String(activeRequests)} />
          </div>
        </section>
        <section className="card info-overview staff-preview">
          <h3>Кто обслуживает ЖК</h3>
          <div>
            {localStaff.slice(0, 5).map((person) => (
              <p key={person.name}>
                <span className="staff-line">
                  <span className="staff-avatar">{initials(person.name)}</span>
                  <span>
                    <b>{person.name}</b>
                    <small>{person.position}</small>
                  </span>
                </span>
                <b className="staff-phone">{person.phone}</b>
              </p>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}

function ComplexTable({
  tab,
  complex,
  extra,
}: {
  tab: string;
  complex: Complex;
  extra?: ComplexExtra;
}) {
  const { requests } = useAppStore();
  const [query, setQuery] = useState("");
  const [addingOpen, setAddingOpen] = useState(false);
  const [newRecord, setNewRecord] = useState("");
  const [, forceRender] = useState(0);
  const addRecord = (event: React.FormEvent) => {
    event.preventDefault();
    const value = newRecord.trim();
    if (!value || !extra) return;
    const patch: Partial<ComplexExtra> = {};
    if (tab === "Дома и подъезды") {
      patch.houses = [
        ...extra.houses,
        {
          number: value,
          address: complex.address,
          floors: 12,
          entrances: 2,
          apartments: 96,
          year: new Date().getFullYear(),
          lifts: 2,
          area: 11800,
          status: "ok",
          note: "Добавлено вручную",
        },
      ];
    } else if (tab === "Сотрудники") {
      patch.staff = [
        ...extra.staff,
        {
          name: value,
          position: "Сотрудник ЖК",
          phone: "+7 700 000 00 00",
          shift: "Пн–Пт 09:00–18:00",
          load: 50,
        },
      ];
    } else if (tab === "Объявления") {
      patch.announcements = [
        {
          title: value,
          date: new Date().toLocaleDateString("ru-RU"),
          audience: "Все жители",
          views: 0,
          status: "Черновик",
        },
        ...extra.announcements,
      ];
    } else if (tab === "Уборка") {
      patch.cleaning = [
        ...extra.cleaning,
        {
          zone: value,
          employee: "Не назначен",
          schedule: "Ежедневно 07:00",
          lastDone: "—",
          status: "Запланировано",
        },
      ];
    } else if (tab === "Жители") {
      patch.residentsList = [
        ...extra.residentsList,
        {
          name: value,
          apartment: "—",
          phone: "+7 700 000 00 00",
          type: "owner",
          since: String(new Date().getFullYear()),
        },
      ];
    }
    if (Object.keys(patch).length > 0) {
      saveComplexExtra(complex.id, patch);
      forceRender((value) => value + 1);
    }
    setNewRecord("");
    setAddingOpen(false);
  };

  const filter = <T,>(rows: T[], pick: (row: T) => string) =>
    rows.filter((row) => pick(row).toLowerCase().includes(query.toLowerCase()));

  const config = useMemo(() => {
    if (!extra) return null;
    switch (tab) {
      case "Дома и подъезды":
        return {
          title: "Дома и подъезды",
          columns: ["Объект", "Этажей", "Подъездов", "Год", "Лифты", "Статус"],
          rows: filter(extra.houses, (h) => `${h.number}${h.address}`).map((h) => [
            <span className="cell-with-note" key="n">
              <b>{h.number}</b>
              <small>{h.note}</small>
            </span>,
            String(h.floors),
            String(h.entrances),
            String(h.year),
            String(h.lifts),
            <Badge key="s" tone={h.status === "ok" ? "green" : "orange"}>
              {h.status === "ok" ? "Активен" : "Требует внимания"}
            </Badge>,
          ]),
        };
      case "Квартиры":
        return {
          title: "Квартиры",
          columns: ["Квартира", "Дом", "Площадь", "Жильцов", "Собственник", "Баланс"],
          rows: filter(extra.apartmentsList, (a) => `${a.number}${a.house}${a.owner}`).map((a) => [
            <span className="cell-with-note" key="n">
              <b>кв. {a.number}</b>
              <small>{a.house}</small>
            </span>,
            a.house,
            `${a.area} м²`,
            String(a.residents),
            <span className="cell-with-note" key="o">
              <b>{a.owner}</b>
              <small>{a.phone}</small>
            </span>,
            a.balance < 0 ? (
              <Badge key="b" tone="red">
                долг {money(Math.abs(a.balance))}
              </Badge>
            ) : a.balance > 0 ? (
              <Badge key="b" tone="orange">
                {money(a.balance)}
              </Badge>
            ) : (
              <Badge key="b" tone="green">
                нет долга
              </Badge>
            ),
          ]),
        };
      case "Жители":
        return {
          title: "Жители",
          columns: ["Житель", "Квартира", "Телефон", "Статус", "Стаж"],
          rows: filter(extra.residentsList, (r) => `${r.name}${r.apartment}${r.phone}`).map((r) => [
            <span className="cell-with-note" key="n">
              <b>{r.name}</b>
              <small>{r.phone}</small>
            </span>,
            `кв. ${r.apartment}`,
            r.phone,
            <Badge key="s" tone={r.type === "tenant" ? "blue" : "green"}>
              {r.type === "owner" ? "Собственник" : r.type === "tenant" ? "Арендатор" : "Льготник"}
            </Badge>,
            `с ${r.since} г.`,
          ]),
        };
      case "Сотрудники":
        return {
          title: "Сотрудники",
          columns: ["Сотрудник", "Должность", "Телефон", "График", "Загрузка"],
          rows: filter(extra.staff, (s) => `${s.name}${s.position}`).map((s) => [
            <span className="cell-with-note" key="n">
              <b>{s.name}</b>
              <small>{s.shift}</small>
            </span>,
            s.position,
            s.phone,
            s.shift,
            <span className="load-cell" key="l">
              <span className="load-track">
                <i
                  style={{
                    width: `${s.load}%`,
                    background: s.load > 85 ? "#d94b4b" : s.load > 70 ? "#df8d27" : "#159b72",
                  }}
                />
              </span>
              <b>{s.load}%</b>
            </span>,
          ]),
        };
      case "Заявки": {
        const live = requests
          .filter((r) => r.complexId === complex.id)
          .slice(0, 4)
          .map((r) => [
            <span className="cell-with-note" key="n">
              <b>{r.id}</b>
              <small>{r.createdAt}</small>
            </span>,
            r.title,
            r.category,
            r.assigneeName ?? "Не назначен",
            <StatusBadgeLite key="s" status={r.status} />,
          ]);
        const demo = filter(extra.requestList, (r) => `${r.number}${r.title}${r.assignee}`).map(
          (r) => [
            <span className="cell-with-note" key="n">
              <b>{r.number}</b>
              <small>{r.created}</small>
            </span>,
            r.title,
            r.category,
            r.assignee,
            <Badge key="s" tone={r.tone}>
              {r.status}
            </Badge>,
          ],
        );
        return { title: "Заявки", columns: ["Заявка", "Тема", "Категория", "Исполнитель", "Статус"], rows: [...live, ...demo] };
      }
      case "Финансы":
        return {
          title: "Финансы",
          columns: ["Период", "Начислено", "Оплачено", "Задолженность", "Собираемость"],
          rows: filter(extra.finance, (f) => f.period).map((f) => [
            f.period,
            money(f.charged),
            money(f.collected),
            <Badge key="d" tone="orange">
              {money(f.debt)}
            </Badge>,
            <span className="load-cell" key="r">
              <span className="load-track">
                <i style={{ width: `${f.collectionRate}%`, background: complex.color }} />
              </span>
              <b>{f.collectionRate}%</b>
            </span>,
          ]),
        };
      case "Коммунальные услуги":
        return {
          title: "Коммунальные услуги",
          columns: ["Услуга", "Поставщик", "Тариф", "Потребителей"],
          rows: filter(extra.utilities, (u) => `${u.name}${u.provider}`).map((u) => [
            u.name,
            u.provider,
            u.tariff,
            u.consumers,
          ]),
        };
      case "Парковка":
        return {
          title: "Парковка",
          columns: ["Место", "Квартира", "Владелец", "Автомобиль", "Статус"],
          rows: filter(extra.parking, (p) => `${p.number}${p.owner}${p.car}`).map((p) => [
            <b>{p.number}</b>,
            p.apartment === "—" ? "—" : `кв. ${p.apartment}`,
            p.owner,
            p.car,
            <Badge key="s" tone={tone(p.status)}>
              {p.status}
            </Badge>,
          ]),
        };
      case "Уборка":
        return {
          title: "Уборка",
          columns: ["Зона", "Исполнитель", "График", "Последняя уборка", "Статус"],
          rows: filter(extra.cleaning, (c) => `${c.zone}${c.employee}`).map((c) => [
            c.zone,
            c.employee,
            c.schedule,
            c.lastDone,
            <Badge key="s" tone={tone(c.status)}>
              {c.status}
            </Badge>,
          ]),
        };
      case "Объявления":
        return {
          title: "Объявления",
          columns: ["Объявление", "Дата", "Аудитория", "Просмотры", "Статус"],
          rows: filter(extra.announcements, (a) => `${a.title}${a.audience}`).map((a) => [
            <b>{a.title}</b>,
            a.date,
            a.audience,
            a.views.toLocaleString("ru-RU"),
            <Badge key="s" tone={tone(a.status)}>
              {a.status}
            </Badge>,
          ]),
        };
      default:
        return null;
    }
  }, [tab, extra, query, requests, complex]);

  if (!config) return null;
  return (
    <section className="card module-table">
      <div className="card-head">
        <div>
          <h3>{config.title}</h3>
          <p>
            {complexLabel(complex.name)} · {config.rows.length} записей
          </p>
        </div>
        <div className="table-actions">
          <div className="table-search compact">
            <Icon name="search" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Поиск..."
            />
          </div>
          <button className="btn primary" onClick={() => setAddingOpen(true)}>
            <Icon name="plus" />
            Добавить
          </button>
        </div>
      </div>
      <div className="simple-data complex-data">
        <div className={`simple-row head cols-${Math.min(config.columns.length, 6)}`}>
          {config.columns.map((column) => (
            <span key={column}>{column}</span>
          ))}
          <span>Действия</span>
        </div>
        {config.rows.map((row, index) => (
          <div className={`simple-row cols-${Math.min(config.columns.length, 6)}`} key={index}>
            {row.map((cell, cellIndex) => (
              <span className="cell-slot" key={cellIndex}>
                {cell}
              </span>
            ))}
            <button title="Действия">
              <Icon name="more" />
            </button>
          </div>
        ))}
        {config.rows.length === 0 && (
          <div className="simple-row">
            <b>Здесь пока нет данных</b>
            <span>Добавьте первую запись кнопкой «Добавить»</span>
          </div>
        )}
      </div>

      {addingOpen && (
        <div className="modal-backdrop" onMouseDown={() => setAddingOpen(false)}>
          <form
            className="modal compact-modal generic-add"
            onMouseDown={(event) => event.stopPropagation()}
            onSubmit={addRecord}
          >
            <h2>Добавить в «{config.title}»</h2>
            <p>Новая запись появится в карточке ЖК «{complex.name}».</p>
            <label>
              Название
              <input
                autoFocus
                value={newRecord}
                onChange={(event) => setNewRecord(event.target.value)}
                placeholder={
                  tab === "Дома и подъезды"
                    ? "Например, Блок Ж · Кабанбай батыра, 17/6"
                    : tab === "Сотрудники"
                      ? "ФИО сотрудника"
                      : "Название записи"
                }
              />
            </label>
            {["Объявления", "Уборка", "Жители", "Дома и подъезды", "Сотрудники"].includes(tab) ? (
              <div className="modal-actions">
                <button type="button" className="btn secondary" onClick={() => setAddingOpen(false)}>
                  Отмена
                </button>
                <button className="btn primary">Добавить</button>
              </div>
            ) : (
              <p className="resident-hint">
                Для этого раздела нужны числовые поля — форма появится после подключения базы данных.
              </p>
            )}
          </form>
        </div>
      )}
    </section>
  );
}

function StatusBadgeLite({ status }: { status: string }) {
  const map: Record<string, string> = {
    new: "Новая",
    accepted: "Принята",
    assigned: "Назначена",
    inProgress: "В работе",
    waitingMaterials: "Ожидает материалов",
    completed: "Выполнена",
    closed: "Закрыта",
    rejected: "Отклонена",
  };
  return <Badge tone={tone(map[status] ?? "")}>{map[status] ?? status}</Badge>;
}

function Summary({
  icon,
  label,
  value,
}: {
  icon: "building" | "home" | "users" | "ticket";
  label: string;
  value: string;
}) {
  return (
    <div>
      <Icon name={icon} />
      <span>
        {label}
        <b>{value}</b>
      </span>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <p>
      <span>{label}</span>
      <b>{value}</b>
    </p>
  );
}
