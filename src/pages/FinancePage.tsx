import { useMemo, useState } from "react";
import { complexes, payments } from "../data/demo";
import { useAppStore } from "../store/AppStore";
import { Icon } from "../components/Icon";
import { Badge, KpiCard, PageHeader } from "../components/ui";

type Filter = "all" | "paid" | "unpaid";

/** Простое состояние: оплачено или нет. «Частично» считаем неоплаченным остатком. */
type State = "paid" | "unpaid";

function stateOf(status: string): State {
  return status === "paid" ? "paid" : "unpaid";
}

const money = (value: number) => `${value.toLocaleString("ru-RU")} ₸`;

const initials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2);

export function FinancePage({ mode = "all" }: { mode?: string }) {
  const { role, user, madePayments, bills, addBill } = useAppStore();
  const isResident = role === "resident";
  const [selected, setSelected] = useState<(typeof payments)[0] | null>(null);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<Filter>("all");
  const [complexFilter, setComplexFilter] = useState(user?.complexId ?? "all");
  const [items, setItems] = useState(payments);
  const [charging, setCharging] = useState(false);
  const [reminded, setReminded] = useState<string[]>([]);
  const [chargeForm, setChargeForm] = useState({
    resident: "",
    apartment: "",
    complex: complexes[0]?.id ?? "comfort",
    amount: "",
    period: "Февраль 2025",
  });

  // Платежи, сделанные жителями в приложении, показываем бухгалтеру сразу.
  const allItems = useMemo(() => [...madePayments, ...items], [madePayments, items]);

  const scoped = allItems.filter((item) => {
    if (isResident) return item.resident === `${user?.firstName} ${user?.lastName}`.trim();
    if (complexFilter !== "all" && item.complexId !== complexFilter) return false;
    return true;
  });

  const visible = scoped.filter(
    (item) =>
      `${item.resident}${item.apartmentId}${item.id}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (tab === "all" || stateOf(item.status) === tab) &&
      (mode === "all" ||
        (mode === "charges" && item.type === "charge") ||
        (mode === "payments" && item.type === "payment") ||
        (mode === "debts" && item.status !== "paid")),
  );

  const totals = {
    charged: scoped.reduce((sum, item) => sum + item.amount, 0),
    paid: scoped
      .filter((item) => item.status === "paid")
      .reduce((sum, item) => sum + item.amount, 0),
    unpaid: scoped
      .filter((item) => item.status !== "paid")
      .reduce((sum, item) => sum + item.amount, 0),
  };

  const scopedBills = useMemo(() => {
    const source = bills;
    if (isResident) {
      return source.filter(
        (bill) => bill.resident === `${user?.firstName} ${user?.lastName}`.trim(),
      );
    }
    return complexFilter === "all"
      ? source
      : source.filter((bill) => bill.complexId === complexFilter);
  }, [bills, complexFilter, isResident, user?.firstName, user?.lastName]);

  const scopedPayments = useMemo(() => {
    const list = madePayments.length > 0 ? madePayments : allItems.filter((item) => item.type === "payment");
    return complexFilter === "all"
      ? list
      : list.filter((item) => item.complexId === complexFilter);
  }, [allItems, complexFilter, madePayments]);

  const createCharge = (event: React.FormEvent) => {
    event.preventDefault();
    const amount = Number(chargeForm.amount.replace(/\s/g, "").replace(",", "."));
    if (!chargeForm.resident.trim() || !chargeForm.apartment.trim() || !(amount > 0)) return;
    setItems((current) => [
      {
        ...current[0],
        id: `OP-${String(current.length + 3200).padStart(4, "0")}`,
        resident: chargeForm.resident.trim(),
        apartmentId: chargeForm.apartment.trim(),
        complexId: chargeForm.complex,
        amount,
        period: chargeForm.period,
        type: "charge",
        status: "overdue",
        date: new Date().toLocaleDateString("ru-RU"),
      },
      ...current,
    ]);
    addBill({
      resident: chargeForm.resident.trim(),
      apartment: chargeForm.apartment.trim(),
      complexId: chargeForm.complex,
      amount,
      period: chargeForm.period,
    });
    setCharging(false);
    setChargeForm((current) => ({ ...current, resident: "", apartment: "", amount: "" }));
  };

  if (selected) return <PaymentDetail payment={selected} onBack={() => setSelected(null)} />;

  const title =
    mode === "debts"
      ? "Задолженности"
      : mode === "payments"
        ? "Оплаты"
        : mode === "charges"
          ? "Начисления"
          : isResident
            ? "Мои платежи"
            : "Финансы и операции";

  const description =
    mode === "charges"
      ? "Начисления по периодам, услугам и жилым комплексам"
      : mode === "payments"
        ? "История поступивших платежей и способы оплаты"
        : mode === "debts"
          ? "Должники, суммы и просроченные периоды"
          : isResident
            ? `Квартира ${user?.apartment ?? "—"} · ${complexes.find((item) => item.id === user?.complexId)?.name ?? ""}`
            : "Оплаты и задолженности по объектам";

  const kpis =
    mode === "charges"
      ? [
          { label: "Начислено", value: money(scopedBills.reduce((s, b) => s + b.amount, 0)), icon: "file" as const, tone: "blue" },
          { label: "Оплачено", value: money(scopedBills.filter((b) => b.paid).reduce((s, b) => s + b.amount, 0)), icon: "check" as const, tone: "green" },
          { label: "К доплате", value: money(scopedBills.filter((b) => !b.paid).reduce((s, b) => s + b.amount, 0)), icon: "alert" as const, tone: "orange" },
          { label: "Периодов", value: String(new Set(scopedBills.map((b) => b.period)).size), icon: "calendar" as const, tone: "purple" },
        ]
      : mode === "payments"
        ? [
            { label: "Оплачено", value: money(scopedPayments.reduce((s, p) => s + p.amount, 0)), icon: "wallet" as const, tone: "green" },
            { label: "Платежей", value: String(scopedPayments.length), icon: "file" as const, tone: "blue" },
            { label: "Средний платёж", value: money(scopedPayments.length ? scopedPayments.reduce((s, p) => s + p.amount, 0) / scopedPayments.length : 0), icon: "chart" as const, tone: "purple" },
            { label: "Способов оплаты", value: "3", icon: "check" as const, tone: "orange" },
          ]
        : mode === "debts"
          ? [
              { label: "Общий долг", value: money(scopedBills.filter((b) => !b.paid).reduce((s, b) => s + b.amount, 0)), icon: "alert" as const, tone: "orange" },
              { label: "Должников", value: String(new Set(scopedBills.filter((b) => !b.paid).map((b) => `${b.resident}-${b.apartment}`)).size), icon: "users" as const, tone: "purple" },
              { label: "Средний долг", value: money(scopedBills.filter((b) => !b.paid).length ? scopedBills.filter((b) => !b.paid).reduce((s, b) => s + b.amount, 0) / scopedBills.filter((b) => !b.paid).length : 0), icon: "wallet" as const, tone: "blue" },
              { label: "Просрочено", value: String(scopedBills.filter((b) => !b.paid).length), icon: "clock" as const, tone: "green" },
            ]
          : isResident
            ? [
                { label: "Начислено", value: money(totals.charged), icon: "file" as const, tone: "blue" },
                { label: "Оплачено", value: money(totals.paid), icon: "check" as const, tone: "green" },
                { label: "Не оплачено", value: money(totals.unpaid), icon: "alert" as const, tone: "orange" },
              ]
            : [
                { label: "Начислено", value: money(totals.charged), icon: "file" as const, tone: "blue" },
                { label: "Оплачено", value: money(totals.paid), icon: "check" as const, tone: "green" },
                { label: "Долг", value: money(totals.unpaid), icon: "alert" as const, tone: "orange" },
              ];

  const paidCount = scoped.filter((item) => item.status === "paid").length;
  const unpaidCount = scoped.length - paidCount;

  return (
    <>
      <PageHeader
        eyebrow={isResident ? "МОИ ПЛАТЕЖИ" : "ФИНАНСЫ"}
        title={title}
        description={description}
        action={!isResident && (mode === "charges" || mode === "all") ? "Создать начисление" : undefined}
        onAction={() => setCharging(true)}
      />

      <section className={`kpi-grid ${isResident ? "kpi-grid-3" : ""}`}>
        {kpis.map((item) => (
          <KpiCard key={item.label} label={item.label} value={item.value} change="" icon={item.icon} tone={item.tone} />
        ))}
      </section>

      {mode === "charges" ? (
        <ChargesView
          bills={scopedBills}
          query={query}
          setQuery={setQuery}
          complexFilter={complexFilter}
          setComplexFilter={setComplexFilter}
        />
      ) : mode === "payments" ? (
        <PaymentsView
          payments={scopedPayments}
          query={query}
          setQuery={setQuery}
          complexFilter={complexFilter}
          setComplexFilter={setComplexFilter}
        />
      ) : mode === "debts" ? (
        <DebtsView
          bills={scopedBills}
          reminded={reminded}
          onRemind={(id) => setReminded((current) => [...current, id])}
        />
      ) : (
        <section className="card payments-card">
          <div className="payments-tabs">
            <button className={tab === "all" ? "active" : ""} onClick={() => setTab("all")}>
              Все операции <span>{scoped.length}</span>
            </button>
            <button className={tab === "paid" ? "active paid" : "paid"} onClick={() => setTab("paid")}>
              Оплачено <span>{paidCount}</span>
            </button>
            <button className={tab === "unpaid" ? "active unpaid" : "unpaid"} onClick={() => setTab("unpaid")}>
              Не оплачено <span>{unpaidCount}</span>
            </button>
          </div>

          <div className="table-tools">
            <div className="table-search">
              <Icon name="search" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={isResident ? "Поиск по операциям..." : "Житель, квартира, операция..."}
              />
            </div>
            {!isResident && (
              <select value={complexFilter} onChange={(event) => setComplexFilter(event.target.value)}>
                <option value="all">Все ЖК</option>
                {complexes.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </select>
            )}
          </div>

          <div className="payments-list">
            {visible.map((item) => (
              <button className="payment-row" key={item.id} onClick={() => setSelected(item)}>
                <span className={`payment-mark ${stateOf(item.status)}`}>
                  <Icon name={item.status === "paid" ? "check" : "clock"} size={15} />
                </span>
                <span className="payment-main">
                  <b>{item.type === "charge" ? "Начисление" : "Оплата"} за {item.period}</b>
                  <small>
                    {item.type === "charge" ? "Начисление" : "Платёж"} {item.id} · {item.date}
                    {!isResident && ` · ${item.resident}, кв. ${item.apartmentId}`}
                  </small>
                </span>
                <b className="payment-amount">{money(item.amount)}</b>
                <Badge tone={item.status === "paid" ? "green" : "red"}>
                  {item.status === "paid" ? "Оплачено" : "Не оплачено"}
                </Badge>
              </button>
            ))}
            {visible.length === 0 && <p className="payments-empty">Здесь пока нет операций.</p>}
          </div>
        </section>
      )}

      {charging && (
        <div className="modal-backdrop" onMouseDown={() => setCharging(false)}>
          <form className="confirm-modal card generic-add" onMouseDown={(e) => e.stopPropagation()} onSubmit={createCharge}>
            <h2>Создать начисление</h2>
            <p>Начисление появится в списке операций.</p>
            <label>Житель<input autoFocus value={chargeForm.resident} onChange={(e) => setChargeForm({ ...chargeForm, resident: e.target.value })} placeholder="Фамилия и имя" /></label>
            <label>Квартира<input value={chargeForm.apartment} onChange={(e) => setChargeForm({ ...chargeForm, apartment: e.target.value })} placeholder="24-115" /></label>
            <label>Жилой комплекс<select value={chargeForm.complex} onChange={(e) => setChargeForm({ ...chargeForm, complex: e.target.value })}>{complexes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <label>Сумма, ₸<input value={chargeForm.amount} onChange={(e) => setChargeForm({ ...chargeForm, amount: e.target.value })} placeholder="42 650" inputMode="numeric" /></label>
            <div>
              <button type="button" className="btn secondary" onClick={() => setCharging(false)}>Отмена</button>
              <button className="btn primary">Начислить</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

function FinanceFilters({
  query,
  setQuery,
  complexFilter,
  setComplexFilter,
  placeholder,
}: {
  query: string;
  setQuery: (value: string) => void;
  complexFilter: string;
  setComplexFilter: (value: string) => void;
  placeholder: string;
}) {
  return (
    <div className="table-tools">
      <div className="table-search">
        <Icon name="search" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={placeholder} />
      </div>
      <select value={complexFilter} onChange={(e) => setComplexFilter(e.target.value)}>
        <option value="all">Все ЖК</option>
        {complexes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
    </div>
  );
}

function ChargesView({
  bills,
  query,
  setQuery,
  complexFilter,
  setComplexFilter,
}: {
  bills: ReturnType<typeof useAppStore>["bills"];
  query: string;
  setQuery: (value: string) => void;
  complexFilter: string;
  setComplexFilter: (value: string) => void;
}) {
  const filtered = bills.filter((bill) =>
    `${bill.resident}${bill.apartment}${bill.period}`.toLowerCase().includes(query.toLowerCase()),
  );
  const periods = Array.from(new Set(filtered.map((bill) => bill.period))).map((period) => {
    const list = filtered.filter((bill) => bill.period === period);
    const charged = list.reduce((sum, bill) => sum + bill.amount, 0);
    const paid = list.filter((bill) => bill.paid).reduce((sum, bill) => sum + bill.amount, 0);
    return { period, count: list.length, charged, paid, debt: charged - paid };
  });
  const services = [
    { label: "Содержание жилья", share: 44 },
    { label: "Холодная и горячая вода", share: 24 },
    { label: "Электроэнергия", share: 18 },
    { label: "Отопление и ТБО", share: 14 },
  ];

  return (
    <div className="finance-mode-layout">
      <section className="card finance-mode-card">
        <FinanceFilters query={query} setQuery={setQuery} complexFilter={complexFilter} setComplexFilter={setComplexFilter} placeholder="Житель, квартира, период..." />
        <div className="charge-period-list">
          {periods.map((item) => (
            <article className="charge-period-card" key={item.period}>
              <div className="charge-period-head">
                <div>
                  <b>{item.period}</b>
                  <span>{item.count} квартир</span>
                </div>
                <Badge tone={item.debt === 0 ? "green" : "orange"}>
                  {item.debt === 0 ? "Закрыт" : "Есть долг"}
                </Badge>
              </div>
              <div className="charge-period-money">
                <span>Начислено<b>{money(item.charged)}</b></span>
                <span>Оплачено<b>{money(item.paid)}</b></span>
                <span>Остаток<b>{money(item.debt)}</b></span>
              </div>
              <div className="charge-progress">
                <i style={{ width: `${item.charged ? Math.round((item.paid / item.charged) * 100) : 0}%` }} />
              </div>
            </article>
          ))}
          {periods.length === 0 && <p className="payments-empty">Начислений пока нет.</p>}
        </div>
      </section>

      <section className="card finance-side-card">
        <h3>Структура начислений</h3>
        <p>Из чего складывается счёт за месяц</p>
        <div className="charge-breakdown-list">
          {services.map((item) => (
            <div key={item.label}>
              <span>{item.label}</span>
              <b>{item.share}%</b>
              <i><em style={{ width: `${item.share}%` }} /></i>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function PaymentsView({
  payments: list,
  query,
  setQuery,
  complexFilter,
  setComplexFilter,
}: {
  payments: ReturnType<typeof useAppStore>["madePayments"];
  query: string;
  setQuery: (value: string) => void;
  complexFilter: string;
  setComplexFilter: (value: string) => void;
}) {
  const methods = ["Kaspi Gold", "Карта Halyk", "Перевод"];
  const filtered = list.filter((payment) =>
    `${payment.resident}${payment.apartmentId}${payment.id}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <section className="card finance-mode-card">
      <FinanceFilters query={query} setQuery={setQuery} complexFilter={complexFilter} setComplexFilter={setComplexFilter} placeholder="Житель, квартира, платёж..." />
      <div className="payment-feed">
        {filtered.map((payment, index) => (
          <div className="payment-feed-row" key={payment.id}>
            <span className="payment-feed-icon"><Icon name="wallet" size={16} /></span>
            <div>
              <b>{payment.resident}</b>
              <span>кв. {payment.apartmentId} · {payment.period}</span>
            </div>
            <span className="payment-method">{methods[index % methods.length]}</span>
            <span className="payment-feed-date">{payment.date}</span>
            <b className="payment-feed-amount">{money(payment.amount)}</b>
            <Badge tone="green">Зачислено</Badge>
          </div>
        ))}
        {filtered.length === 0 && <p className="payments-empty">Платежей пока нет.</p>}
      </div>
    </section>
  );
}

function DebtsView({
  bills,
  reminded,
  onRemind,
}: {
  bills: ReturnType<typeof useAppStore>["bills"];
  reminded: string[];
  onRemind: (id: string) => void;
}) {
  const debtors = bills
    .filter((bill) => !bill.paid)
    .map((bill, index) => ({ ...bill, days: 12 + index * 9 }));
  return (
    <section className="card finance-mode-card">
      <div className="finance-note">
        <Icon name="alert" size={16} />
        <span>Напоминания отправляются жителям с задолженностью. Всего должников: {debtors.length}.</span>
      </div>
      <div className="debt-grid">
        {debtors.map((debt) => (
          <article className="debt-card" key={debt.id}>
            <div className="debt-card-head">
              <span className="debt-avatar">{initials(debt.resident)}</span>
              <div>
                <b>{debt.resident}</b>
                <span>кв. {debt.apartment}</span>
              </div>
              <Badge tone="red">{debt.days} дней</Badge>
            </div>
            <div className="debt-amount">{money(debt.amount)}</div>
            <div className="debt-meta">
              <span>Период: {debt.period}</span>
              <span>{complexes.find((item) => item.id === debt.complexId)?.name}</span>
            </div>
            <button
              className={reminded.includes(debt.id) ? "btn secondary" : "btn primary"}
              onClick={() => onRemind(debt.id)}
              disabled={reminded.includes(debt.id)}
            >
              <Icon name={reminded.includes(debt.id) ? "check" : "message"} />
              {reminded.includes(debt.id) ? "Напоминание отправлено" : "Напомнить"}
            </button>
          </article>
        ))}
        {debtors.length === 0 && <p className="payments-empty">Задолженностей нет.</p>}
      </div>
    </section>
  );
}

function PaymentDetail({ payment, onBack }: { payment: (typeof payments)[0]; onBack: () => void }) {
  const paid = payment.status === "paid";
  return (
    <>
      <button className="back" onClick={onBack}>← Назад к платежам</button>
      <PageHeader
        eyebrow={payment.id}
        title={`Квартира ${payment.apartmentId}`}
        description={`${payment.resident} · ${complexes.find((item) => item.id === payment.complexId)?.name}`}
      />
      <div className="payment-detail-grid">
        <section className="card account-balance">
          <small>{paid ? "СТАТУС" : "К ОПЛАТЕ"}</small>
          <strong>{paid ? "Оплачено" : money(payment.amount)}</strong>
          <span>{payment.type === "charge" ? "Начисление" : "Оплата"} за {payment.period} · {payment.date}</span>
          <div>
            <Info label="Лицевой счёт" value={`КС-${payment.apartmentId}`} />
            <Info label="Сумма" value={money(payment.amount)} />
            <Info label="Статус" value={paid ? "Оплачено" : "Не оплачено"} />
          </div>
        </section>
        <section className="card charge-breakdown">
          <h3>Детали операции</h3>
          <div><span>Тип</span><b>{payment.type === "charge" ? "Начисление" : "Оплата"}</b></div>
          <div><span>Период</span><b>{payment.period}</b></div>
          <div><span>Дата</span><b>{payment.date}</b></div>
          <div className="total"><span>Итого</span><b>{money(payment.amount)}</b></div>
        </section>
      </div>
    </>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return <p><span>{label}</span><b>{value}</b></p>;
}
