import { useState } from "react";
import { Icon } from "../components/Icon";
import { useAppStore } from "../store/AppStore";

export function MessagesPage() {
  const { conversations, sendMessage } = useAppStore();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [newOpen, setNewOpen] = useState(false);
  const [newRecipient, setNewRecipient] = useState("");
  const [newText, setNewText] = useState("");
  const [text, setText] = useState("");

  const items = conversations;
  const active = items.find((item) => item.id === activeId) ?? items[0] ?? null;
  const filtered = items.filter((item) =>
    `${item.name}${item.role}${item.text}`.toLowerCase().includes(search.toLowerCase()),
  );

  const send = () => {
    if (!text.trim() || !active) return;
    sendMessage(active.id, text);
    setText("");
  };

  const initials = (name: string) =>
    name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2);

  return (
    <>
      <div className="page-head">
        <div>
          <small>COMMUNICATIONS</small>
          <h1>Сообщения</h1>
          <p>Общение с жителями и сотрудниками · сообщения сохраняются</p>
        </div>
        <button className="btn primary" onClick={() => setNewOpen(true)}>
          <Icon name="plus" />
          Новый диалог
        </button>
      </div>
      <div className="messenger card">
        <aside className="conversation-list">
          <div className="table-search">
            <Icon name="search" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Поиск диалогов"
            />
          </div>
          {filtered.map((item) => (
            <button
              className={active?.id === item.id ? "active" : ""}
              key={item.id}
              onClick={() => setActiveId(item.id)}
            >
              <div className="avatar">{initials(item.name)}</div>
              <span>
                <b>{item.name}</b>
                <small>{item.role}</small>
                <em>{item.text}</em>
              </span>
              <time>
                {item.time}
                {item.unread > 0 && <i>{item.unread}</i>}
              </time>
            </button>
          ))}
          {filtered.length === 0 && (
            <div className="conversation-empty">Диалогов пока нет</div>
          )}
        </aside>
        <section className="chat">
          {active ? (
            <>
              <header>
                <div className="avatar">{initials(active.name)}</div>
                <span>
                  <b>{active.name}</b>
                  <small>{active.role} · в сети</small>
                </span>
                <button>
                  <Icon name="more" />
                </button>
              </header>
              <main>
                <div className="chat-date">Сегодня</div>
                {active.messages.map((message) => (
                  <div className={`bubble ${message.mine ? "mine" : ""}`} key={message.id}>
                    {!message.mine && active.id === "conv-general" && message.sender && (
                      <small className="bubble-sender">{message.sender}</small>
                    )}
                    <p>{message.text}</p>
                    <time>{message.time}</time>
                  </div>
                ))}
              </main>
              <footer>
                <button>
                  <Icon name="plus" />
                </button>
                <input
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  onKeyDown={(event) => event.key === "Enter" && send()}
                  placeholder="Написать сообщение..."
                />
                <button className="send-button" onClick={send}>
                  <Icon name="chevron" />
                </button>
              </footer>
            </>
          ) : (
            <div className="chat-empty">
              <Icon name="message" />
              <b>Нет диалогов</b>
              <p>Создайте новый диалог, чтобы написать жителю или сотруднику.</p>
            </div>
          )}
        </section>
      </div>

      {newOpen && (
        <div className="modal-backdrop" onMouseDown={() => setNewOpen(false)}>
          <form
            className="modal compact-modal"
            onMouseDown={(event) => event.stopPropagation()}
            onSubmit={(event) => {
              event.preventDefault();
              if (!newRecipient.trim()) return;
              sendMessage(
                undefined,
                newText.trim() || "Здравствуйте!",
                newRecipient.trim(),
              );
              setNewRecipient("");
              setNewText("");
              setNewOpen(false);
            }}
          >
            <div className="modal-head">
              <h2>Новый диалог</h2>
              <button type="button" onClick={() => setNewOpen(false)} aria-label="Закрыть">
                <Icon name="close" />
              </button>
            </div>
            <label className="resident-field">
              Кому
              <input
                value={newRecipient}
                onChange={(event) => setNewRecipient(event.target.value)}
                placeholder="Имя жителя или сотрудника"
                autoFocus
              />
            </label>
            <label className="resident-field">
              Первое сообщение
              <input
                value={newText}
                onChange={(event) => setNewText(event.target.value)}
                placeholder="Текст сообщения"
              />
            </label>
            <div className="modal-actions">
              <button type="button" className="btn secondary" onClick={() => setNewOpen(false)}>
                Отмена
              </button>
              <button className="btn primary">Создать диалог</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

export function NotificationsPage() {
  const { notifications, markNotification } = useAppStore();
  return (
    <>
      <div className="page-head">
        <div>
          <small>NOTIFICATIONS CENTER</small>
          <h1>Уведомления</h1>
          <p>{notifications.filter((item) => !item.read).length} непрочитанных уведомления</p>
        </div>
        <button className="btn secondary" onClick={() => markNotification()}>
          <Icon name="check" />
          Прочитать все
        </button>
      </div>
      <section className="card notification-page">
        {notifications.map((item) => (
          <button
            className={item.read ? "" : "unread"}
            key={item.id}
            onClick={() => markNotification(item.id)}
          >
            <div className={`notification-type ${item.type}`}>
              <Icon
                name={
                  item.type === "payment"
                    ? "wallet"
                    : item.type === "message"
                      ? "message"
                      : item.type === "announcement"
                        ? "bell"
                        : "ticket"
                }
              />
            </div>
            <span>
              <b>{item.title}</b>
              <p>{item.text}</p>
            </span>
            <time>{item.date}</time>
            <Icon name="chevron" size={15} />
          </button>
        ))}
      </section>
    </>
  );
}
