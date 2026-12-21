import { useState } from "react";
import { complexes } from "../data/demo";
import { useAppStore } from "../store/AppStore";
import { Icon } from "../components/Icon";
import { Badge } from "../components/ui";
import { ResidentModal } from "./ResidentHome";

/** Парковка для жителя: своё место, пропуска гостям. */
export function ResidentParking() {
  const { user, parkingSpaces } = useAppStore();
  const mySpace = parkingSpaces.find((space) => space.apartment === user?.apartment);
  const [passes, setPasses] = useState<
    { id: number; guest: string; car: string; date: string }[]
  >([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ guest: "", car: "", date: "" });
  const [error, setError] = useState("");
  const complex = complexes.find((item) => item.id === user?.complexId);

  const submit = () => {
    if (!form.guest.trim() || !form.car.trim() || !form.date) {
      setError("Заполните имя гостя, номер машины и дату");
      return;
    }
    setPasses((current) => [
      { id: Date.now(), guest: form.guest.trim(), car: form.car.trim(), date: form.date },
      ...current,
    ]);
    setForm({ guest: "", car: "", date: "" });
    setError("");
    setOpen(false);
  };

  return (
    <div className="resident-simple">
      <header className="resident-hero">
        <div>
          <span className="resident-hero-eyebrow">ПАРКОВКА</span>
          <h1>Парковка</h1>
          <p>Ваше место и пропуска для гостей — без звонка охране.</p>
        </div>
        <button className="btn primary" onClick={() => setOpen(true)}>
          <Icon name="plus" /> Пропуск гостю
        </button>
      </header>

      <section className="resident-parking-card">
        <div>
          <small>ВАШЕ МЕСТО</small>
          <strong>{mySpace?.number ?? "—"}</strong>
          <span>
            {complex ? `ЖК «${complex.name}»` : "ЖК"} · уровень −1
            {mySpace?.car && mySpace.car !== "—" ? ` · ${mySpace.car}` : ""}
          </span>
        </div>
        <div className="resident-parking-status">
          <Badge tone={mySpace?.status === "unavailable" ? "red" : "green"}>
            {mySpace?.status === "unavailable" ? "Недоступно" : "Активно"}
          </Badge>
          <span>До 31 декабря</span>
        </div>
      </section>

      <section className="card resident-panel">
        <div className="card-head">
          <div>
            <h3>Мои пропуска гостям</h3>
            <p>Действуют один день</p>
          </div>
          <button className="link-button" onClick={() => setOpen(true)}>
            Добавить
          </button>
        </div>
        {passes.length === 0 && (
          <p className="resident-empty">
            Пропусков пока нет. Нажмите «Пропуск гостю», чтобы машина гостя въехала без проблем.
          </p>
        )}
        {passes.map((pass) => (
          <div className="resident-request-item" key={pass.id}>
            <div>
              <b>{pass.guest}</b>
              <span>
                {pass.car} · {pass.date}
              </span>
            </div>
            <Badge tone="blue">Пропуск готов</Badge>
          </div>
        ))}
      </section>

      <section className="card resident-panel">
        <h3>Правила простыми словами</h3>
        <p className="resident-hint">
          1. Одно место на квартиру по заявлению. 2. Гостям — пропуск через приложение или звонок
          охране. 3. Не занимайте чужое место: номер указан на разметке.
        </p>
      </section>

      {open && (
        <ResidentModal
          title="Пропуск для гостя"
          submit="Заказать"
          onClose={() => setOpen(false)}
          onSubmit={() => submit()}        >
          {error && (
            <div className="form-error">
              <Icon name="alert" size={15} />
              {error}
            </div>
          )}
          <label className="resident-field">
            Имя гостя
            <input
              value={form.guest}
              onChange={(event) => setForm({ ...form, guest: event.target.value })}
              placeholder="Иван"
            />
          </label>
          <label className="resident-field">
            Номер автомобиля
            <input
              value={form.car}
              onChange={(event) => setForm({ ...form, car: event.target.value })}
              placeholder="777 AA 15"
            />
          </label>
          <label className="resident-field">
            Дата визита
            <input
              type="date"
              value={form.date}
              onChange={(event) => setForm({ ...form, date: event.target.value })}
            />
          </label>
        </ResidentModal>
      )}
    </div>
  );
}

/** Сообщения для жителя: диалоги с УК и специалистами. */
export function ResidentMessages() {
  const { user, conversations, sendMessage } = useAppStore();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const active =
    conversations.find((item) => item.id === activeId) ?? conversations[0] ?? null;

  const send = (event: React.FormEvent) => {
    event.preventDefault();
    if (!text.trim() || !active) return;
    sendMessage(active.id, text);
    setText("");
  };

  return (
    <div className="resident-simple">
      <header className="resident-hero">
        <div>
          <span className="resident-hero-eyebrow">СООБЩЕНИЯ</span>
          <h1>Сообщения</h1>
          <p>Квартира {user?.apartment ?? "—"} · общий чат, УК и специалисты</p>
        </div>
      </header>

      <div className="resident-thread-tabs">
        {conversations.map((thread) => (
          <button
            key={thread.id}
            className={thread.id === active?.id ? "active" : ""}
            onClick={() => setActiveId(thread.id)}
          >
            <b>{thread.name}</b>
            <span>{thread.role}</span>
          </button>
        ))}
      </div>

      <section className="card resident-chat">
        <div className="resident-chat-messages">
          {active?.messages.map((message) => (
            <div
              className={`resident-bubble ${message.mine ? "mine" : ""}`}
              key={message.id}
              data-no-translate={message.mine ? "true" : undefined}
            >
              {!message.mine && active?.id === "conv-general" && message.sender && (
                <small className="resident-bubble-sender">{message.sender}</small>
              )}
              <p>{message.text}</p>
              <time>{message.time}</time>
            </div>
          ))}
          {!active && (
            <p className="resident-empty">Диалогов пока нет. Напишите первое сообщение.</p>
          )}
        </div>
        <form className="resident-chat-form" onSubmit={send}>
          <input
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Напишите сообщение..."
          />
          <button className="btn primary" disabled={!active}>
            <Icon name="chevron" />
          </button>
        </form>
      </section>

      <section className="card resident-panel">
        <h3>Частые вопросы</h3>
        <div className="resident-faq">
          <details>
            <summary>Не пришёл мастер по заявке</summary>
            <p>Напишите здесь номер заявки — диспетчер проверит и переназначит визит.</p>
          </details>
          <details>
            <summary>Как передать показания?</summary>
            <p>Раздел «Коммунальные услуги» → «Передать показания». Принимаем до 25 числа.</p>
          </details>
          <details>
            <summary>Хочу пропуск на машину гостя</summary>
            <p>Раздел «Парковка» → «Пропуск гостю». Укажите машину и дату.</p>
          </details>
        </div>
      </section>
    </div>
  );
}
