import { useState } from "react";
import type { Bill } from "../data/billing";
import { printReceipt } from "../data/receipt";
import { useAppStore } from "../store/AppStore";
import { Icon } from "../components/Icon";

const money = (value: number) => `${value.toLocaleString("ru-RU")} ₸`;

function formatCard(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(.{4})/g, "$1 ").trim();
}

function formatExpiry(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

/**
 * Демо-оплата счёта: проверяет поля карты, показывает разбивку по услугам
 * и после подтверждения отмечает счёт оплаченным. Деньги не списываются —
 * для реального эквайринга сюда подставляется редирект провайдера.
 */
export function PaymentModal({ bill, onClose }: { bill: Bill; onClose: () => void }) {
  const { user, payBill } = useAppStore();
  const [card, setCard] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [holder, setHolder] = useState("");
  const [error, setError] = useState("");
  const [processing, setProcessing] = useState(false);
  const [done, setDone] = useState(false);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (processing) return;
    const digits = card.replace(/\D/g, "");
    if (digits.length !== 16) return setError("Введите 16 цифр номера карты");
    const match = expiry.match(/^(0[1-9]|1[0-2])\/(\d{2})$/);
    if (!match) return setError("Срок действия — в формате ММ/ГГ");
    const expires = new Date(2000 + Number(match[2]), Number(match[1]), 1);
    if (expires < new Date()) return setError("Срок действия карты уже истёк");
    if (!/^\d{3}$/.test(cvc)) return setError("CVC — три цифры с обратной стороны карты");
    if (holder.trim().length < 3) return setError("Укажите имя владельца карты");

    setError("");
    setProcessing(true);
    window.setTimeout(() => {
      payBill(bill, "Банковская карта");
      setProcessing(false);
      setDone(true);
    }, 900);
  };

  if (done) {
    return (
      <div className="modal-backdrop">
        <div className="modal compact-modal resident-modal payment-success">
          <span className="payment-success-icon">
            <Icon name="check" size={26} />
          </span>
          <h2>Платёж прошёл</h2>
          <strong>{money(bill.amount)}</strong>
          <p>
            {bill.period} · кв. {bill.apartment}
          </p>
          <p className="resident-hint">
            Это демо-оплата: деньги не списывались. Квитанцию можно сохранить в PDF.
          </p>
          <div className="modal-actions">
            <button
              type="button"
              className="btn secondary"
              onClick={() =>
                printReceipt(user, {
                  amount: bill.amount,
                  period: bill.period,
                  rows: bill.services.map((service) => ({
                    name: service.name,
                    amount: service.amount,
                  })),
                })
              }
            >
              <Icon name="download" /> Скачать чек
            </button>
            <button type="button" className="btn primary" onClick={onClose}>
              Готово
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-backdrop" onMouseDown={() => !processing && onClose()}>
      <form
        className="modal compact-modal resident-modal payment-modal"
        onMouseDown={(event) => event.stopPropagation()}
        onSubmit={submit}
      >
        <div className="modal-head">
          <h2>Оплата коммунальных услуг</h2>
          <button
            type="button"
            onClick={() => !processing && onClose()}
            aria-label="Закрыть"
            disabled={processing}
          >
            <Icon name="close" />
          </button>
        </div>

        <p className="pay-month">
          {bill.period} · кв. {bill.apartment} · счёт {bill.id}
        </p>

        <div className="pay-list">
          {bill.services.map((service) => (
            <div className="pay-row" key={service.id}>
              <span>
                {service.name}
                <small className="payment-service-hint">{service.hint}</small>
              </span>
              <b>{money(service.amount)}</b>
            </div>
          ))}
        </div>
        <div className="pay-total">
          <span>Итого к оплате</span>
          <b>{money(bill.amount)}</b>
        </div>

        <div className="payment-method">
          <span className="payment-method-icon">
            <Icon name="wallet" size={16} />
          </span>
          <div>
            <b>Банковская карта</b>
            <small>Visa, Mastercard или UnionPay</small>
          </div>
          <span className="payment-method-check">
            <Icon name="check" size={13} />
          </span>
        </div>

        {error && (
          <div className="form-error">
            <Icon name="alert" size={15} />
            {error}
          </div>
        )}

        <label className="resident-field">
          Номер карты
          <input
            value={card}
            onChange={(event) => setCard(formatCard(event.target.value))}
            placeholder="0000 0000 0000 0000"
            inputMode="numeric"
            autoComplete="cc-number"
            disabled={processing}
          />
        </label>
        <div className="payment-card-row">
          <label className="resident-field">
            Срок действия
            <input
              value={expiry}
              onChange={(event) => setExpiry(formatExpiry(event.target.value))}
              placeholder="ММ/ГГ"
              inputMode="numeric"
              autoComplete="cc-exp"
              disabled={processing}
            />
          </label>
          <label className="resident-field">
            CVC
            <input
              value={cvc}
              onChange={(event) => setCvc(event.target.value.replace(/\D/g, "").slice(0, 3))}
              placeholder="123"
              inputMode="numeric"
              autoComplete="cc-csc"
              disabled={processing}
            />
          </label>
        </div>
        <label className="resident-field">
          Владелец карты
          <input
            value={holder}
            onChange={(event) => setHolder(event.target.value.toUpperCase())}
            placeholder="AIGERIM SADYKOVA"
            autoComplete="cc-name"
            disabled={processing}
          />
        </label>

        <p className="pay-note">
          Демо-оплата: деньги не списываются. Для проверки подойдут карта 4242 4242 4242 4242,
          срок 12/30 и CVC 123. В рабочей версии здесь будет платёжная страница банка.
        </p>

        <div className="modal-actions">
          <button
            type="button"
            className="btn secondary"
            onClick={onClose}
            disabled={processing}
          >
            Отмена
          </button>
          <button className="btn primary" disabled={processing}>
            {processing ? "Проводим платёж..." : `Оплатить ${money(bill.amount)}`}
          </button>
        </div>
      </form>
    </div>
  );
}
