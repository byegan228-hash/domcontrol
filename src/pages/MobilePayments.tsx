import { useState } from "react";
import { billsForResident, currentBillFor, fallbackBill, type Bill } from "../data/billing";
import { useAppStore } from "../store/AppStore";
import { PaymentModal } from "../components/PaymentModal";
import { Badge } from "../components/ui";

const money = (value: number) => `${value.toLocaleString("ru-RU")} ₸`;

/** Платежи жителя в мобильном интерфейсе: один счёт и одна кнопка оплаты. */
export function MobilePayments() {
  const { user, bills } = useAppStore();
  const [paying, setPaying] = useState<Bill | null>(null);
  const list = billsForResident(bills, user);
  const current = currentBillFor(bills, user) ?? fallbackBill(user);
  const unpaid = list.filter((bill) => !bill.paid);
  const debt = unpaid.reduce((sum, bill) => sum + bill.amount, 0);
  const dueBill = unpaid[0] ?? current;
  const allPaid = unpaid.length === 0;

  return (
    <div className="mobile-payments">
      <div className="mobile-page-head">
        <span />
        <h1>Платежи</h1>
        <span />
      </div>

      <div className={allPaid ? "resident-card-home paid" : "resident-card-home"}>
        <div>
          <small>{allPaid ? "ОПЛАЧЕНО" : "К ОПЛАТЕ"}</small>
          <strong>{money(allPaid ? current.amount : debt)}</strong>
          <span>
            {allPaid
              ? `${current.period} · спасибо, счёт закрыт`
              : `${dueBill.period} · квартира ${user?.apartment ?? "—"}`}
          </span>
        </div>
        {!allPaid && <button onClick={() => setPaying(dueBill)}>Оплатить</button>}
      </div>

      <h3 className="mobile-section-title">Счета и оплаты</h3>
      {list.length === 0 && (
        <p className="mobile-empty">Счетов пока нет. Они появятся здесь после начисления.</p>
      )}
      {list.map((bill) => (
        <div className="mobile-bill-row" key={bill.id}>
          <div>
            <b>{bill.period}</b>
            <span>
              {bill.services.length} услуг · счёт {bill.id}
              {bill.paidDate ? ` · ${bill.paidDate}` : ""}
            </span>
          </div>
          <div className="mobile-bill-side">
            <strong>{money(bill.amount)}</strong>
            {bill.paid ? (
              <Badge tone="green">Оплачено</Badge>
            ) : (
              <button onClick={() => setPaying(bill)}>Оплатить</button>
            )}
          </div>
        </div>
      ))}

      <p className="resident-hint">
        Один платёж закрывает сразу все услуги: воду, свет, отопление, содержание дома и вывоз
        мусора. Разбивка показывается перед подтверждением.
      </p>

      {paying && <PaymentModal bill={paying} onClose={() => setPaying(null)} />}
    </div>
  );
}
