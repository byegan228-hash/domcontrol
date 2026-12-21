import { useState } from "react";
import { useAppStore } from "../store/AppStore";
import { Icon } from "../components/Icon";
import { Badge, PageHeader } from "../components/ui";

const KINDS = [
  ["water", "Отключение"],
  ["work", "Работы"],
  ["money", "Оплата"],
  ["meeting", "Собрание"],
] as const;

/** Объявления для сотрудников: публикация и снятие с публикации. */
export function AnnouncementsPage() {
  const { announcements, addAnnouncement, updateAnnouncement } = useAppStore();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>("work");

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !text.trim()) return;
    addAnnouncement({
      title: title.trim(),
      text: text.trim(),
      kind,
      published: true,
      author: "Управляющая компания",
    });
    setTitle("");
    setText("");
    setKind("work");
    setOpen(false);
  };

  return (
    <>
      <PageHeader
        eyebrow="DOMCONTROL"
        title="Объявления"
        description="Информирование жителей: отключения, работы, тарифы и собрания"
        action="Добавить"
        onAction={() => setOpen(true)}
      />

      <section className="card resident-panel">
        <div className="card-head">
          <div>
            <h3>Все объявления</h3>
            <p>{announcements.length} записей · изменения сразу видны жителям</p>
          </div>
        </div>
        {announcements.length === 0 && (
          <p className="resident-empty">Объявлений пока нет. Нажмите «Добавить».</p>
        )}
        {announcements.map((item) => (
          <div className="resident-request-item tall" key={item.id}>
            <div>
              <b>{item.title}</b>
              <span>{item.text}</span>
              <small className="resident-muted">
                {new Date(item.date).toLocaleString("ru-RU")} ·{" "}
                {KINDS.find(([id]) => id === item.kind)?.[1] ?? "Работы"}
              </small>
            </div>
            <div className="resident-profile-actions">
              <Badge tone={item.published ? "green" : "gray"}>
                {item.published ? "Опубликовано" : "Черновик"}
              </Badge>
              <button
                className="btn secondary"
                onClick={() => updateAnnouncement(item.id, { published: !item.published })}
              >
                {item.published ? "Снять" : "Опубликовать"}
              </button>
            </div>
          </div>
        ))}
      </section>

      {open && (
        <div className="modal-backdrop" onMouseDown={() => setOpen(false)}>
          <form
            className="confirm-modal card generic-add"
            onMouseDown={(event) => event.stopPropagation()}
            onSubmit={submit}
          >
            <h2>Новое объявление</h2>
            <p>Жители увидят его сразу после публикации.</p>
            <label>
              Заголовок
              <input
                autoFocus
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Например: отключение воды 15 февраля"
              />
            </label>
            <label>
              Текст
              <textarea
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder="Что, где и когда произойдёт"
                rows={4}
              />
            </label>
            <label>
              Тип
              <select value={kind} onChange={(event) => setKind(event.target.value as typeof kind)}>
                {KINDS.map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <div>
              <button type="button" className="btn secondary" onClick={() => setOpen(false)}>
                Отмена
              </button>
              <button className="btn primary">
                <Icon name="check" /> Опубликовать
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
