import { useState } from "react";
import { complexes } from "../data/demo";
import { billsForResident, sortBills, type Bill } from "../data/billing";
import { printReceipt } from "../data/receipt";
import { useAppStore } from "../store/AppStore";
import { Icon } from "../components/Icon";
import { PaymentModal } from "../components/PaymentModal";
import { Badge, KpiCard, PageHeader } from "../components/ui";

type Filter = "all" | "paid" | "unpaid";

const money = (value: number) => `${value.toLocaleString("ru-RU")} ₸`;

export function BillsPage() {
  const { role, user, bills } = useAppStore();
  const isResident = role === "resident";
  const [tab, setTab] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [complexFilter, setComplexFilter] = useState(user?.complexId ?? "all");
  const [paying, setPaying] = useState<Bill | null>(null);

  const scoped = isResident
    ? billsForResident(bills, user)
    : sortBills(bills).filter(
        (bill) => complexFilter === "all" || bill.complexId === complexFilter,
      );

  const visible = scoped.filter(
    (bill) =>
      `${bill.resident}${bill.apartment}${bill.period}${bill.id}`
        .toLowerCase()
        .includes(query.toLowerCase()) && (tab === "all" || (tab === "paid") === bill.paid),
  );

  const total = scoped.reduce((sum, bill) => sum + bill.amount, 0);
  const paidSum = scoped.filter((bill) => bill.paid).reduce((sum, bill) => sum + bill.amount, 0);
  const unpaidSum = total - paidSum;
  const unpaidCount = scoped.filter((bill) => !bill.paid).length;
  const complexName = complexes.find((item) => item.id === user?.complexId)?.name;

  const downloadReceipt = (bill: Bill) =>
    printReceipt(user, {
      amount: bill.amount,
      period: bill.period,
      rows: bill.services.map((service) => ({ name: service.name, amount: service.amount })),
    });

  return (
    <>
      <PageHeader
        eyebrow={isResident ? "МОИ ПЛАТЕЖИ" : "ПЛАТЕЖИ"}
        title={isResident ? "Мои платежи" : "Платежи жителей"}
        description={
          isResident
            ? `Квартира ${user?.apartment ?? "—"}${complexName ? ` · ${complexName}` : ""} · один платёж за все услуги`
            : "Кто оплатил, а кто ещё нет — с разбивкой по услугам"
        }
      />

      <section className={`kpi-grid ${isResident ? "kpi-grid-3" : ""}`}>
        <KpiCard label="Всего начислено" value={money(total)} change="" icon="file" />
        <KpiCard label="Оплачено" value={money(paidSum)} change="" icon="check" tone="green" />
        <KpiCard
          label="Не оплачено"
          value={money(unpaidSum)}
          change=""
          icon="alert"
          tone={unpaidSum > 0 ? "orange" : "green"}
        />
      </section>

      {isResident && unpaidSum > 0 && (
        <section className="bill-reminder">
          <div>
            <b>Есть неоплаченный счёт на {money(unpaidSum)}</b>
            <span>Оплатите его, чтобы не было задолженности.</span>
          </div>
          <button
            className="resident-btn-light"
            onClick={() => {
              const firstUnpaid = scoped.find((bill) => !bill.paid);
              if (firstUnpaid) setPaying(firstUnpaid);
            }}
          >
            <Icon name="wallet" size={16} /> Оплатить
          </button>
        </section>
      )}

      <section className="card payments-card">
        <div className="payments-tabs">
          <button className={tab === "all" ? "active" : ""} onClick={() => setTab("all")}>
            Все <span>{scoped.length}</span>
          </button>
          <button className={tab === "paid" ? "active paid" : "paid"} onClick={() => setTab("paid")}>
            Оплачено <span>{scoped.length - unpaidCount}</span>
          </button>
          <button
            className={tab === "unpaid" ? "active unpaid" : "unpaid"}
            onClick={() => setTab("unpaid")}
          >
            Не оплачено <span>{unpaidCount}</span>
          </button>
        </div>

        <div className="table-tools">
          <div className="table-search">
            <Icon name="search" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={isResident ? "Поиск по месяцам..." : "Житель, квартира, месяц..."}
            />
          </div>
          {!isResident && (
            <select value={complexFilter} onChange={(event) => setComplexFilter(event.target.value)}>
              <option value="all">Все ЖК</option>
              {complexes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="payments-list">
          {visible.slice(0, 60).map((bill) => (
            <div className={`payment-row ${bill.paid ? "is-paid" : "is-unpaid"}`} key={bill.id}>
              <span className={`payment-mark ${bill.paid ? "paid" : "unpaid"}`}>
                <Icon name={bill.paid ? "check" : "clock"} size={15} />
              </span>
              <span className="payment-main">
                <b>Коммунальные услуги · {bill.period}</b>
                <small>
                  Счёт {bill.id} · {bill.services.length} услуг
                  {bill.paid && bill.paidDate ? ` · оплачен ${bill.paidDate}` : ""}
                  {!isResident ? ` · ${bill.resident}, кв. ${bill.apartment}` : ""}
                </small>
              </span>
              <b className="payment-amount">{money(bill.amount)}</b>
              {bill.paid ? (
                <>
                  <Badge tone="green">Оплачено</Badge>
                  {isResident && (
                    <button className="bill-pay-btn ghost" onClick={() => downloadReceipt(bill)}>
                      Чек
                    </button>
                  )}
                </>
              ) : isResident ? (
                <>
                  <Badge tone="red">Не оплачено</Badge>
                  <button className="bill-pay-btn" onClick={() => setPaying(bill)}>
                    Оплатить
                  </button>
                </>
              ) : (
                <Badge tone="red">Не оплачено</Badge>
              )}
            </div>
          ))}
          {visible.length === 0 && (
            <p className="payments-empty">
              {tab === "unpaid" ? "Отлично — все счета оплачены." : "Здесь пока нет счетов."}
            </p>
          )}
          {visible.length > 60 && (
            <p className="payments-empty">Показаны первые 60 счетов из {visible.length}.</p>
          )}
        </div>
      </section>

      {paying && <PaymentModal bill={paying} onClose={() => setPaying(null)} />}
    </>
  );
}
