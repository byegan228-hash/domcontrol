import { useState, type ReactNode } from "react";
import { complexes } from "../data/demo";
import { getComplexExtra } from "../data/complexDetails";
import { billsForResident, currentBillFor, fallbackBill } from "../data/billing";
import { useAppStore } from "../store/AppStore";
import { roleNames } from "../localization/i18n";
import { Icon } from "../components/Icon";
import { InstallButton } from "../components/InstallButton";
import { printReceipt } from "../data/receipt";
import { PaymentModal } from "../components/PaymentModal";
import { StatusBadge } from "../components/ui";

/** Лицевой счёт квартиры — один и тот же в доме, платежах и профиле. */
export function residentAccountLabel(complexId?: string, apartment?: string) {
  const complex = complexes.find((item) => item.id === complexId);
  const initials = (complex?.name ?? "ЖК").slice(0, 2).toUpperCase();
  return `${initials}-${apartment || "—"}`;
}

const phone = "+7 7172 24 39 79";

const monthNames = [
  "января", "февраля", "марта", "апреля", "мая", "июня",
  "июля", "августа", "сентября", "октября", "ноября", "декабря",
];

export function ResidentDashboard() {
  const { user, requests, notifications, markNotification, bills } = useAppStore();
  const [dialog, setDialog] = useState<"pay" | "meter" | "pass" | null>(null);
  const [meterSaved, setMeterSaved] = useState(false);
  const [passSaved, setPassSaved] = useState(false);

  const complex = complexes.find((item) => item.id === user?.complexId);
  const myBills = billsForResident(bills, user);
  const current = currentBillFor(bills, user) ?? fallbackBill(user);
  // Если остался старый долг, показываем его первым — иначе текущий счёт.
  const bill = myBills.find((item) => !item.paid) ?? current;
  const amount = bill.amount;
  const rows = bill.services;
  const paid = myBills.length > 0 && myBills.every((item) => item.paid);
  const downloadReceipt = () =>
    printReceipt(user, {
      amount,
      period: bill.period,
      rows: rows.map((row) => ({ name: row.name, amount: row.amount })),
    });
  const myRequests = requests.filter((item) => item.residentId === user?.id);
  const activeRequests = myRequests.filter(
    (item) => !["completed", "closed", "rejected"].includes(item.status),
  );
  const unread = notifications.filter((item) => !item.read).length;
  const dueDate = `20 ${monthNames[new Date().getMonth()]}`;

  return (
    <div className="resident-simple">
      <header className="resident-hero">
        <div>
          <span className="resident-hero-eyebrow">
            {complex ? `ЖК «${complex.name}»` : "Ваш дом"} · кв. {user?.apartment ?? "—"}
          </span>
          <h1>Добрый день, {user?.firstName ?? "житель"}</h1>
          <p>Оплата, заявки и объявления — всё в одном месте.</p>
        </div>
        <div className="resident-hero-account">
          <small>Лицевой счёт</small>
          <b>{residentAccountLabel(user?.complexId, user?.apartment)}</b>
        </div>
      </header>

      <section className={paid ? "resident-pay-card paid" : "resident-pay-card"}>
        <div>
          <small>{paid ? "Оплачено" : `Нужно оплатить до ${dueDate}`}</small>
          <strong>
            {paid ? `${amount.toLocaleString("ru-RU")} ₸` : `${amount.toLocaleString("ru-RU")} ₸`}
          </strong>
          <span>
            {paid ? "Спасибо! Счёт закрыт, чек в «Истории платежей»" : "Коммунальные услуги за текущий месяц"}
          </span>
        </div>
        <div className="resident-pay-actions">
          {paid ? (
            <>
              <button className="resident-btn-light" onClick={downloadReceipt}>
                <Icon name="download" size={16} /> Скачать чек
              </button>
              <button className="resident-btn-glass" onClick={() => setDialog("meter")}>
                <Icon name="file" size={16} /> Показания
              </button>
            </>
          ) : (
            <>
              <button className="resident-btn-light" onClick={() => setDialog("pay")}>
                <Icon name="wallet" size={16} /> Оплатить
              </button>
              <button className="resident-btn-glass" onClick={() => setDialog("meter")}>
                <Icon name="file" size={16} /> Показания
              </button>
            </>
          )}
        </div>
      </section>

      <h2 className="resident-section-title">Что нужно сделать?</h2>
      <div className="resident-todo-grid">
        <button
          className="resident-todo"
          onClick={() => (paid ? downloadReceipt() : setDialog("pay"))}
        >
          <span className="resident-todo-icon blue">
            <Icon name="wallet" />
          </span>
          <b>{paid ? "Счёт оплачен" : "Оплатить счёт"}</b>
          <span>
            {paid ? bill.period : `До ${dueDate}`} · {amount.toLocaleString("ru-RU")} ₸
          </span>
          <em>{paid ? "Скачать чек →" : "Оплатить →"}</em>
        </button>
        <button className="resident-todo" onClick={() => setDialog("meter")}>
          <span className="resident-todo-icon purple">
            <Icon name="file" />
          </span>
          <b>Передать показания</b>
          <span>Вода и электричество</span>
          <em className={meterSaved ? "done" : ""}>{meterSaved ? "Отправлено ✓" : "Заполнить →"}</em>
        </button>
        <button className="resident-todo" onClick={() => setDialog("pass")}>
          <span className="resident-todo-icon green">
            <Icon name="parking" />
          </span>
          <b>Пропуск гостю</b>
          <span>На один день, без звонка охране</span>
          <em className={passSaved ? "done" : ""}>{passSaved ? "Пропуск готов ✓" : "Заказать →"}</em>
        </button>
      </div>

      <h2 className="resident-section-title">Как этим пользоваться</h2>
      <div className="resident-howto">
        <div>
          <span>1</span>
          <b>Оплата</b>
          <p>Нажмите «Оплатить», проверьте сумму и подтвердите. Чек будет в «Истории платежей».</p>
        </div>
        <div>
          <span>2</span>
          <b>Заявка в УК</b>
          <p>Кнопка «Создать заявку»: выберите проблему, опишите её. Диспетчер назначит мастера.</p>
        </div>
        <div>
          <span>3</span>
          <b>Статус заявки</b>
          <p>В «Мои заявки» видно, что происходит: принята, в работе или выполнена.</p>
        </div>
        <div>
          <span>4</span>
          <b>Новости дома</b>
          <p>«Объявления» — отключения и собрания. «Сообщения» — написать в УК.</p>
        </div>
      </div>

      <div className="resident-bottom">
        <section className="card resident-panel">
          <div className="card-head">
            <div>
              <h3>Мои заявки</h3>
              <p>
                {activeRequests.length > 0
                  ? `${activeRequests.length} в работе`
                  : "Нет активных заявок"}
              </p>
            </div>
            <span className="resident-bell">
              <Icon name="bell" size={16} />
              {unread > 0 && <i />}
            </span>
          </div>
          {myRequests.length === 0 && (
            <p className="resident-empty">
              Заявок пока нет. Если что-то сломалось — нажмите «Создать заявку».
            </p>
          )}
          {myRequests.slice(0, 4).map((item) => (
            <div key={item.id} className="resident-request-item">
              <div>
                <b>{item.title}</b>
                <span>
                  {item.category} · {item.assigneeName || "мастер назначается"}
                </span>
              </div>
              <StatusBadge status={item.status} />
            </div>
          ))}
        </section>

        <section className="card resident-panel">
          <div className="card-head">
            <div>
              <h3>Новости дома</h3>
              <p>От управляющей компании</p>
            </div>
            {unread > 0 && (
              <button className="link-button" onClick={() => markNotification()}>
                Прочитано
              </button>
            )}
          </div>
          <div className="resident-news">
            {notifications.slice(0, 3).map((item) => (
              <div key={item.id}>
                <b>{item.title}</b>
                <span>{item.text}</span>
                <small>{item.date}</small>
              </div>
            ))}
          </div>
        </section>
      </div>

      {dialog === "pay" && <PaymentModal bill={bill} onClose={() => setDialog(null)} />}

      {dialog === "meter" && (
        <ResidentModal
          title="Показания счётчиков"
          submit="Отправить"
          onClose={() => setDialog(null)}
          onSubmit={() => {
            setMeterSaved(true);
            setDialog(null);
          }}
        >
          <label className="resident-field">
            Холодная вода, м³
            <input type="number" inputMode="decimal" placeholder="Например, 12" />
          </label>
          <label className="resident-field">
            Горячая вода, м³
            <input type="number" inputMode="decimal" placeholder="Например, 8" />
          </label>
          <label className="resident-field">
            Электроэнергия, кВт·ч
            <input type="number" inputMode="decimal" placeholder="Например, 320" />
          </label>
        </ResidentModal>
      )}

      {dialog === "pass" && (
        <ResidentModal
          title="Пропуск для гостя"
          submit="Заказать"
          onClose={() => setDialog(null)}
          onSubmit={() => {
            setPassSaved(true);
            setDialog(null);
          }}
        >
          <label className="resident-field">
            Имя гостя
            <input placeholder="Иван" />
          </label>
          <label className="resident-field">
            Номер автомобиля
            <input placeholder="777 AA 15" />
          </label>
          <label className="resident-field">
            Дата визита
            <input type="date" />
          </label>
        </ResidentModal>
      )}
    </div>
  );
}

/** Экран «Профиль» жителя: квартира, счёт, контакты УК и выход. */
export function ResidentProfile({
  onBack,
  onFeedback,
  onWhatsNew,
}: {
  onBack: () => void;
  onFeedback?: () => void;
  onWhatsNew?: () => void;
}) {
  const { user, logout, theme, setTheme, language, setLanguage } = useAppStore();
  const [editOpen, setEditOpen] = useState(false);
  const complex = complexes.find((item) => item.id === user?.complexId);
  const extra = complex ? getComplexExtra(complex.id) : undefined;
  const fields: [string, string][] = [
    ["Квартира", user?.apartment ? `кв. ${user.apartment}` : "—"],
    ["Жилой комплекс", complex ? `ЖК «${complex.name}»` : "—"],
    ["Лицевой счёт", residentAccountLabel(user?.complexId, user?.apartment)],
    ["Телефон", user?.phone || "—"],
    ["Электронная почта", user?.email || "—"],
    ["Статус", roleNames.RU[user?.role ?? "resident"]],
  ];
  return (
    <div className="resident-simple">
      <button className="back" onClick={onBack}>
        ← На главную
      </button>
      <h1 className="resident-profile-title">Мой профиль</h1>
      <section className="card resident-panel">
        <div className="resident-profile-head">
          <span className="resident-avatar">
            {user?.firstName?.[0] ?? ""}
            {user?.lastName?.[0] ?? ""}
          </span>
          <div>
            <b>
              {user?.firstName} {user?.lastName}
            </b>
            <span>
              {complex ? `ЖК «${complex.name}»` : "Житель"}
              {user?.apartment ? ` · кв. ${user.apartment}` : ""}
            </span>
          </div>
        </div>
        <div className="resident-profile-fields">
          {fields.map(([label, value]) => (
            <div key={label}>
              <span>{label}</span>
              <b>{value}</b>
            </div>
          ))}
        </div>
        <div className="resident-profile-actions">
          <button className="btn secondary" onClick={() => setEditOpen(true)}>
            <Icon name="settings" />
            Изменить данные
          </button>
          {onFeedback && (
            <button className="btn secondary" onClick={onFeedback}>
              <Icon name="message" />
              Написать нам
            </button>
          )}
          {onWhatsNew && (
            <button className="btn secondary" onClick={onWhatsNew}>
              <Icon name="bolt" />
              Что нового
            </button>
          )}
          <button className="btn ghost" onClick={logout}>
            <Icon name="logout" />
            Выйти
          </button>
        </div>
      </section>

      <section className="card resident-panel">
        <h3>Управляющая компания</h3>
        <p className="resident-hint">
          Офис: {extra?.phone ?? phone} · {extra?.workingHours ?? "Пн–Сб 08:00–20:00"}
        </p>
        <p className="resident-hint">
          Авария в квартире или подъезде — звоните в диспетчерскую или создайте заявку в приложении.
        </p>
      </section>

      <section className="card resident-panel resident-settings">
        <h3>Настройки</h3>
        <div className="resident-setting-row">
          <div>
            <b>Тема</b>
            <span>Светлая или тёмная страница</span>
          </div>
          <div className="settings-switch">
            <button
              className={theme === "light" ? "active" : ""}
              onClick={() => setTheme("light")}
            >
              ☀ Светлая
            </button>
            <button className={theme === "dark" ? "active" : ""} onClick={() => setTheme("dark")}>
              ☾ Тёмная
            </button>
          </div>
        </div>
        <div className="resident-setting-row">
          <div>
            <b>Язык</b>
            <span>Русский или казахский</span>
          </div>
          <div className="settings-switch">
            <button
              className={language === "RU" ? "active" : ""}
              onClick={() => setLanguage("RU")}
            >
              Русский
            </button>
            <button
              className={language === "KZ" ? "active" : ""}
              onClick={() => setLanguage("KZ")}
            >
              Қазақша
            </button>
          </div>
        </div>
        <div className="resident-setting-row">
          <div>
            <b>Приложение</b>
            <span>Android APK или Windows — та же база и данные</span>
          </div>
          <InstallButton variant="inline" />
        </div>
        <p className="resident-hint">
          Настройки сохраняются на этом устройстве и применяются ко всем разделам.
        </p>
      </section>

      {editOpen && (
        <ResidentModal
          title="Изменить данные"
          submit="Сохранить"
          onClose={() => setEditOpen(false)}
          onSubmit={() => setEditOpen(false)}
        >
          <label className="resident-field">
            Телефон
            <input defaultValue={user?.phone ?? ""} placeholder="+7 7__ ___ __ __" />
          </label>
          <label className="resident-field">
            Электронная почта
            <input defaultValue={user?.email ?? ""} />
          </label>
          <p className="resident-hint">
            В демо-версии данные не меняются. В рабочей — сохранятся в личный кабинет.
          </p>
        </ResidentModal>
      )}
    </div>
  );
}

export function ResidentModal({
  title,
  children,
  onClose,
  onSubmit,
  submit,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  onSubmit: (event?: React.FormEvent) => void;
  submit: string;
}) {
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form
        className="modal compact-modal resident-modal"
        onMouseDown={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(event);
        }}
      >
        <div className="modal-head">
          <h2>{title}</h2>
          <button type="button" onClick={onClose} aria-label="Закрыть">
            <Icon name="close" />
          </button>
        </div>
        {children}
        <div className="modal-actions">
          <button type="button" className="btn secondary" onClick={onClose}>
            Отмена
          </button>
          <button className="btn primary">{submit}</button>
        </div>
      </form>
    </div>
  );
}
