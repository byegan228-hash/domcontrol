import { useMemo, useState } from "react";
import { useAppStore } from "../store/AppStore";
import { Icon } from "../components/Icon";
import { Badge, KpiCard, PageHeader } from "../components/ui";
import { complexes, employees } from "../data/demo";

const money = (value: number) => `${Math.round(value).toLocaleString("ru-RU")} ₸`;

const formatDate = (value: string) => {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleDateString("ru-RU");
};

function downloadCsv(name: string, rows: (string | number)[][]) {
  const csv = rows
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(";"))
    .join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

/** Отчёты: реальные показатели из заявок, счетов и инфраструктуры. */
export function ReportsPage() {
  const { user, requests, bills, parkingSpaces, cleaningTasks } = useAppStore();

  const scoped = useMemo(() => {
    const byComplex = <T extends { complexId?: string }>(items: T[]) =>
      !user?.complexId
        ? items
        : items.filter((item) => item.complexId === user.complexId);
    return {
      requests: byComplex(requests),
      bills: byComplex(bills),
    };
  }, [user?.complexId, requests, bills]);

  const closed = scoped.requests.filter(
    (item) => item.status === "completed" || item.status === "closed",
  ).length;
  const totalBilled = scoped.bills.reduce((sum, bill) => sum + bill.amount, 0);
  const totalPaid = scoped.bills
    .filter((bill) => bill.paid)
    .reduce((sum, bill) => sum + bill.amount, 0);
  const collection = totalBilled > 0 ? Math.round((totalPaid / totalBilled) * 100) : 0;
  const overdue = scoped.requests.filter((item) => item.priority === "critical").length;
  const freeParking = parkingSpaces.filter((space) => space.status === "free").length;
  const doneCleaning = cleaningTasks.filter((task) => task.status === "completed").length;

  const reports = [
    {
      id: "R-01",
      title: "Сбор платежей за декабрь",
      kind: "Финансы",
      period: "Декабрь 2026",
      value: `${collection}% собрано`,
      updated: "Сегодня",
      status: collection >= 90 ? "Готов" : "В работе",
    },
    {
      id: "R-02",
      title: "Заявки и сроки выполнения",
      kind: "Заявки",
      period: "Декабрь 2026",
      value: `${closed} закрыто`,
      updated: "Сегодня",
      status: "Готов",
    },
    {
      id: "R-03",
      title: "Загрузка сотрудников",
      kind: "Персонал",
      period: "Текущая неделя",
      value: `${employees.length} сотрудников`,
      updated: "Сегодня",
      status: "Готов",
    },
    {
      id: "R-04",
      title: "Парковка и уборка",
      kind: "Инфраструктура",
      period: "Декабрь 2026",
      value: `${freeParking} свободно · ${doneCleaning} уборок`,
      updated: "Сегодня",
      status: "Готов",
    },
    {
      id: "R-05",
      title: "Критические обращения",
      kind: "Заявки",
      period: "Декабрь 2026",
      value: `${overdue} в работе`,
      updated: "Сегодня",
      status: overdue > 0 ? "В работе" : "Готов",
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="DOMCONTROL"
        title="Отчёты"
        description="Регламентная и управленческая отчётность по вашему ЖК"
      />

      <section className="kpi-grid">
        <KpiCard
          label="Собираемость"
          value={`${collection}%`}
          change={totalBilled ? money(totalBilled) : ""}
          icon="wallet"
          tone="green"
        />
        <KpiCard label="Закрыто заявок" value={String(closed)} change="" icon="check" tone="purple" />
        <KpiCard label="Критические" value={String(overdue)} change="" icon="alert" tone="orange" />
        <KpiCard
          label="Отчётов готово"
          value={`${reports.filter((item) => item.status === "Готов").length}/${reports.length}`}
          change=""
          icon="file"
        />
      </section>

      <section className="card module-table">
        <div className="card-head">
          <div>
            <h3>Доступные отчёты</h3>
            <p>{reports.length} отчётов · данные обновляются из базы</p>
          </div>
        </div>
        <div className="simple-data">
          <div className="simple-row report-row head">
            <span>ОТЧЁТ</span>
            <span>ПЕРИОД</span>
            <span>ПОКАЗАТЕЛЬ</span>
            <span>СТАТУС</span>
          </div>
          {reports.map((item) => (
            <button
              type="button"
              className="simple-row report-row"
              key={item.id}
              onClick={() =>
                downloadCsv(`domcontrol-${item.id.toLowerCase()}.csv`, [
                  ["Отчёт", item.title],
                  ["Тип", item.kind],
                  ["Период", item.period],
                  ["Показатель", item.value],
                  ["Статус", item.status],
                ])
              }
              title="Скачать отчёт в CSV"
            >
              <span className="cell-with-note">
                <b>{item.title}</b>
                <small>{item.kind}</small>
              </span>
              <span>{item.period}</span>
              <span>{item.value}</span>
              <Badge tone={item.status === "Готов" ? "green" : "orange"}>{item.status}</Badge>
            </button>
          ))}
        </div>
      </section>
    </>
  );
}

const MANAGER_CONTACTS: Record<string, string> = {
  comfort: "+7 701 902 33 17",
  north: "+7 705 447 60 28",
  city: "+7 702 118 44 90",
  park: "+7 747 230 61 05",
};

/** Управляющие: руководители ЖК, а не общий список сотрудников. */
export function ManagersPage() {
  const { user } = useAppStore();
  const scoped = useMemo(
    () =>
      !user?.complexId ? complexes : complexes.filter((item) => item.id === user.complexId),
    [user?.complexId],
  );
  const average = Math.round(
    scoped.reduce((sum, item) => sum + item.paymentRate, 0) / Math.max(1, scoped.length),
  );
  const residents = scoped.reduce((sum, item) => sum + item.residents, 0);

  return (
    <>
      <PageHeader
        eyebrow="DOMCONTROL"
        title="Управляющие"
        description="Ответственные руководители жилых комплексов"
      />

      <section className="kpi-grid">
        <KpiCard label="Жилых комплексов" value={String(scoped.length)} change="" icon="building" />
        <KpiCard label="Управляющих" value={String(scoped.length)} change="" icon="user" tone="purple" />
        <KpiCard label="Средняя собираемость" value={`${average}%`} change="" icon="wallet" tone="green" />
        <KpiCard label="Жителей" value={residents.toLocaleString("ru-RU")} change="" icon="users" tone="orange" />
      </section>

      <section className="manager-grid">
        {scoped.map((item) => (
          <article className="card manager-card" key={item.id}>
            <div className="manager-card-head">
              <div className="manager-avatar">{item.manager.slice(0, 1)}</div>
              <div>
                <h3>{item.manager}</h3>
                <p>Управляющий ЖК</p>
              </div>
              <Badge tone={item.status === "active" ? "green" : "orange"}>
                {item.status === "active" ? "Активен" : "Обслуживание"}
              </Badge>
            </div>
            <b className="manager-complex">{item.name}</b>
            <span className="manager-address">{item.address}</span>
            <div className="manager-stats">
              <span>
                <b>{item.residents.toLocaleString("ru-RU")}</b>
                жителей
              </span>
              <span>
                <b>{item.apartments.toLocaleString("ru-RU")}</b>
                квартир
              </span>
              <span>
                <b>{item.paymentRate}%</b>
                собираемость
              </span>
            </div>
            <a className="manager-phone" href={`tel:${MANAGER_CONTACTS[item.id] ?? ""}`}>
              <Icon name="phone" />
              {MANAGER_CONTACTS[item.id] ?? "+7 701 000 00 00"}
            </a>
          </article>
        ))}
      </section>
    </>
  );
}

const COMPANIES = [
  { id: "c1", name: "Nova Management", inn: "180 240 015 672", complexes: 4, users: 42, status: "Активна" },
  { id: "c2", name: "Astana Facility Group", inn: "190 540 220 118", complexes: 3, users: 28, status: "Активна" },
  { id: "c3", name: "Comfort Service KZ", inn: "170 830 411 905", complexes: 2, users: 16, status: "Проверка" },
  { id: "c4", name: "Capital House", inn: "200 110 780 233", complexes: 1, users: 9, status: "Активна" },
];

/** Управляющие компании платформы. */
export function CompaniesPage() {
  return (
    <>
      <PageHeader
        eyebrow="DOMCONTROL"
        title="Управляющие компании"
        description="Организации, подключённые к платформе"
      />
      <section className="kpi-grid">
        <KpiCard label="Компаний" value={String(COMPANIES.length)} change="" icon="building" />
        <KpiCard
          label="Жилых комплексов"
          value={String(COMPANIES.reduce((sum, item) => sum + item.complexes, 0))}
          change=""
          icon="home"
          tone="purple"
        />
        <KpiCard
          label="Сотрудников"
          value={String(COMPANIES.reduce((sum, item) => sum + item.users, 0))}
          change=""
          icon="users"
          tone="green"
        />
        <KpiCard
          label="На проверке"
          value={String(COMPANIES.filter((item) => item.status === "Проверка").length)}
          change=""
          icon="alert"
          tone="orange"
        />
      </section>
      <section className="card module-table">
        <div className="card-head">
          <div>
            <h3>Подключённые компании</h3>
            <p>{COMPANIES.length} организаций в системе</p>
          </div>
        </div>
        <div className="simple-data">
          <div className="simple-row company-row head">
            <span>КОМПАНИЯ</span>
            <span>БИН</span>
            <span> ЖК / СОТРУДНИКИ</span>
            <span>СТАТУС</span>
          </div>
          {COMPANIES.map((item) => (
            <div className="simple-row company-row" key={item.id}>
              <b>{item.name}</b>
              <span>{item.inn}</span>
              <span>
                {item.complexes} ЖК · {item.users} сотрудников
              </span>
              <Badge tone={item.status === "Активна" ? "green" : "orange"}>{item.status}</Badge>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

const TARIFFS = [
  { id: "t1", service: "Холодная вода", provider: "Астана Су Арнасы", tariff: 78.4, unit: "м³", norm: "4,2 м³/чел" },
  { id: "t2", service: "Горячая вода", provider: "Астана Су Арнасы", tariff: 412.6, unit: "м³", norm: "3,1 м³/чел" },
  { id: "t3", service: "Электроэнергия", provider: "Астанаэнергосбыт", tariff: 24.9, unit: "кВт·ч", norm: "180 кВт·ч" },
  { id: "t4", service: "Отопление", provider: "Теплотранзит", tariff: 198.2, unit: "м²", norm: "по площади" },
  { id: "t5", service: "Содержание жилья", provider: "Nova Management", tariff: 128, unit: "м²", norm: "по площади" },
  { id: "t6", service: "Вывоз ТБО", provider: "Экосистема", tariff: 320, unit: "чел", norm: "1 чел" },
];

/** Коммунальные услуги для сотрудников: тарифы и поставщики. */
export function UtilitiesPage() {
  const { bills } = useAppStore();
  const paid = bills.filter((bill) => bill.paid).reduce((sum, bill) => sum + bill.amount, 0);
  const debt = bills.filter((bill) => !bill.paid).reduce((sum, bill) => sum + bill.amount, 0);
  const [query, setQuery] = useState("");
  const visible = TARIFFS.filter((item) =>
    `${item.service}${item.provider}`.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <>
      <PageHeader
        eyebrow="DOMCONTROL"
        title="Коммунальные услуги"
        description="Тарифы, поставщики и начисления по вашему ЖК"
      />
      <section className="kpi-grid">
        <KpiCard label="Оплачено" value={money(paid)} change="" icon="check" tone="green" />
        <KpiCard label="Задолженность" value={money(debt)} change="" icon="alert" tone="orange" />
        <KpiCard label="Услуг" value={String(TARIFFS.length)} change="" icon="bolt" tone="purple" />
        <KpiCard label="Счетов" value={String(bills.length)} change="" icon="file" />
      </section>
      <section className="card module-table">
        <div className="card-head">
          <div>
            <h3>Тарифы и поставщики</h3>
            <p>{visible.length} услуг · действуют с 1 января 2026</p>
          </div>
        </div>
        <div className="table-tools">
          <div className="table-search">
            <Icon name="search" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Услуга или поставщик..."
            />
          </div>
        </div>
        <div className="simple-data">
          <div className="simple-row tariff-row head">
            <span>УСЛУГА</span>
            <span>ПОСТАВЩИК</span>
            <span>ТАРИФ</span>
            <span>НОРМА</span>
          </div>
          {visible.map((item) => (
            <div className="simple-row tariff-row" key={item.id}>
              <b>{item.service}</b>
              <span>{item.provider}</span>
              <span>
                <b>{item.tariff.toLocaleString("ru-RU")} ₸</b>
                <small> за {item.unit}</small>
              </span>
              <span>{item.norm}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

/** История работ техника: завершённые заявки и уборки. */
export function HistoryPage() {
  const { requests, cleaningTasks } = useAppStore();
  const doneRequests = requests.filter(
    (item) => item.status === "completed" || item.status === "closed",
  );
  const doneCleaning = cleaningTasks.filter((task) => task.status === "completed");
  const rows = [
    ...doneRequests.map((item) => ({
      id: item.id,
      object: `кв. ${item.apartment}`,
      work: item.title,
      executor: item.assigneeName ?? "Не назначен",
      date: formatDate(item.createdAt),
    })),
    ...doneCleaning.map((item) => ({
      id: item.id,
      object: item.zone,
      work: item.work,
      executor: item.employee,
      date: item.date,
    })),
  ];

  return (
    <>
      <PageHeader
        eyebrow="DOMCONTROL"
        title="История работ"
        description="Завершённые задания и уборки"
      />
      <section className="kpi-grid">
        <KpiCard label="Завершено заявок" value={String(doneRequests.length)} change="" icon="check" tone="green" />
        <KpiCard label="Уборок выполнено" value={String(doneCleaning.length)} change="" icon="home" tone="purple" />
        <KpiCard label="Всего работ" value={String(rows.length)} change="" icon="file" />
        <KpiCard label="В работе" value={String(requests.length - doneRequests.length)} change="" icon="clock" tone="orange" />
      </section>
      <section className="card module-table">
        <div className="card-head">
          <div>
            <h3>Выполненные работы</h3>
            <p>{rows.length} записей</p>
          </div>
        </div>
        <div className="simple-data">
          <div className="simple-row history-row head">
            <span>ОБЪЕКТ</span>
            <span>РАБОТА</span>
            <span>ИСПОЛНИТЕЛЬ</span>
            <span>ДАТА</span>
          </div>
          {rows.map((item) => (
            <div className="simple-row history-row" key={`${item.id}-${item.work}`}>
              <b>{item.object}</b>
              <span>{item.work}</span>
              <span>{item.executor}</span>
              <span>{item.date}</span>
            </div>
          ))}
          {rows.length === 0 && (
            <div className="simple-row">
              <b>Работ пока нет</b>
              <span>Завершённые задания появятся здесь</span>
              <span>—</span>
              <span>—</span>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
