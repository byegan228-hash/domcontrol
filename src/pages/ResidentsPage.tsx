import { useMemo, useState } from "react";
import { useAppStore } from "../store/AppStore";
import { Icon } from "../components/Icon";
import { Badge, KpiCard, PageHeader } from "../components/ui";
import { complexes, users } from "../data/demo";

interface ResidentRow {
  id: string;
  name: string;
  complexId: string;
  apartment: string;
  phone: string;
  balance: number;
  kind: "owner" | "tenant";
  requests: number;
  since: string;
}

const EXTRA_RESIDENTS: ResidentRow[] = [
  {
    id: "res-2",
    name: "Ерлан Омаров",
    complexId: "comfort",
    apartment: "12-48",
    phone: "+7 701 554 20 18",
    balance: 0,
    kind: "owner",
    requests: 1,
    since: "2019",
  },
  {
    id: "res-3",
    name: "Алия Мусина",
    complexId: "comfort",
    apartment: "31-88",
    phone: "+7 702 781 33 42",
    balance: 12480,
    kind: "owner",
    requests: 2,
    since: "2021",
  },
  {
    id: "res-4",
    name: "Гульнара Ахметова",
    complexId: "comfort",
    apartment: "27-207",
    phone: "+7 705 209 51 60",
    balance: 0,
    kind: "tenant",
    requests: 0,
    since: "2024",
  },
  {
    id: "res-5",
    name: "Серик Нурланов",
    complexId: "comfort",
    apartment: "18-96",
    phone: "+7 747 118 07 25",
    balance: 3980,
    kind: "owner",
    requests: 3,
    since: "2018",
  },
  {
    id: "res-6",
    name: "Мадина Ержанова",
    complexId: "north",
    apartment: "5-214",
    phone: "+7 700 664 90 13",
    balance: 0,
    kind: "owner",
    requests: 1,
    since: "2022",
  },
  {
    id: "res-7",
    name: "Тимур Смагулов",
    complexId: "north",
    apartment: "8-102",
    phone: "+7 708 230 45 77",
    balance: 8760,
    kind: "tenant",
    requests: 0,
    since: "2025",
  },
  {
    id: "res-8",
    name: "Динара Кабылова",
    complexId: "city",
    apartment: "3-45",
    phone: "+7 701 887 12 39",
    balance: 0,
    kind: "owner",
    requests: 2,
    since: "2020",
  },
];

const RESIDENTS: ResidentRow[] = [
  ...users.map((item, index) => ({
    id: item.id,
    name: `${item.firstName} ${item.lastName}`,
    complexId: item.complexId ?? "comfort",
    apartment: item.apartmentId?.replace(/^apt-/, "") ?? "—",
    phone: item.phone,
    balance: index === 0 ? 0 : 6120,
    kind: "owner" as const,
    requests: index === 0 ? 2 : 1,
    since: index === 0 ? "2021" : "2023",
  })),
  ...EXTRA_RESIDENTS,
];

const complexName = (id: string) =>
  complexes.find((item) => item.id === id)?.name ?? "Не привязан";

const money = (value: number) =>
  value === 0 ? "Нет долга" : `${value.toLocaleString("ru-RU")} ₸`;

/** Жители: собственники и арендаторы, отдельно от сотрудников. */
export function ResidentsPage() {
  const { user } = useAppStore();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<"all" | ResidentRow["kind"]>("all");

  const scoped = useMemo(() => {
    if (!user || user.role === "director" || user.role === "superadmin") return RESIDENTS;
    return RESIDENTS.filter((item) => !user.complexId || item.complexId === user.complexId);
  }, [user]);

  const visible = scoped.filter((item) => {
    const haystack = `${item.name}${item.apartment}${item.phone}${complexName(item.complexId)}`;
    return (
      haystack.toLowerCase().includes(query.toLowerCase()) &&
      (kind === "all" || item.kind === kind)
    );
  });

  const withDebt = scoped.filter((item) => item.balance > 0).length;
  const debtTotal = scoped.reduce((sum, item) => sum + item.balance, 0);
  const owners = scoped.filter((item) => item.kind === "owner").length;

  return (
    <>
      <PageHeader
        eyebrow="DOMCONTROL"
        title="Жители"
        description="Собственники и арендаторы помещений по всем ЖК"
      />

      <section className="kpi-grid">
        <KpiCard label="Всего жителей" value={String(scoped.length)} change="" icon="users" />
        <KpiCard label="Собственники" value={String(owners)} change="" icon="home" tone="purple" />
        <KpiCard label="С задолженностью" value={String(withDebt)} change="" icon="alert" tone="orange" />
        <KpiCard
          label="Общий долг"
          value={`${Math.round(debtTotal / 1000)} тыс ₸`}
          change=""
          icon="wallet"
          tone="green"
        />
      </section>

      <section className="card module-table registry-module">
        <div className="card-head">
          <div>
            <h3>Реестр жителей</h3>
            <p>{visible.length} записей · данные по помещениям и балансу</p>
          </div>
        </div>
        <div className="table-tools">
          <div className="table-search">
            <Icon name="search" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Имя, квартира, телефон или ЖК..."
            />
          </div>
          <select value={kind} onChange={(event) => setKind(event.target.value as typeof kind)}>
            <option value="all">Все жители</option>
            <option value="owner">Собственники</option>
            <option value="tenant">Арендаторы</option>
          </select>
        </div>
        <div className="registry-data">
          <div className="registry-row head">
            <span>ЖИТЕЛЬ</span>
            <span>ЖК</span>
            <span>ПОМЕЩЕНИЕ</span>
            <span>БАЛАНС</span>
            <span>СТАТУС</span>
          </div>
          {visible.map((item) => (
            <div className="registry-row" key={item.id}>
              <div className="registry-cell">
                <i className="registry-avatar resident-avatar">{item.name.slice(0, 1)}</i>
                <div>
                  <b>{item.name}</b>
                  <small>{item.phone}</small>
                </div>
              </div>
              <span>{complexName(item.complexId)}</span>
              <span>
                <b>кв. {item.apartment}</b>
                <small>{item.requests} обращ.</small>
              </span>
              <span className={item.balance > 0 ? "registry-debt" : "registry-ok"}>
                {money(item.balance)}
              </span>
              <Badge tone={item.kind === "owner" ? "blue" : "purple"}>
                {item.kind === "owner" ? "Собственник" : "Арендатор"}
              </Badge>
            </div>
          ))}
          {visible.length === 0 && <div className="registry-empty">Жители не найдены</div>}
        </div>
      </section>
    </>
  );
}
