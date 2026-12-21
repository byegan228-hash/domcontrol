import { useState } from "react";
import { submitFeedback, type FeedbackKind } from "../data/feedback";
import { Icon, type IconName } from "../components/Icon";
import { PageHeader } from "../components/ui";
import { useAppStore } from "../store/AppStore";

const KINDS: { id: FeedbackKind; title: string; hint: string; icon: IconName }[] = [
  { id: "idea", title: "Идея", hint: "Что улучшить в доме или приложении", icon: "bolt" },
  { id: "bug", title: "Не работает", hint: "Кнопка, счёт или раздел", icon: "alert" },
  { id: "help", title: "Нужна помощь", hint: "Вопрос по дому или оплате", icon: "message" },
  { id: "other", title: "Другое", hint: "Просто напишите нам", icon: "file" },
];

/** Форма обратной связи: идеи, ошибки и вопросы по дому. */
export function FeedbackPage({ onBack }: { onBack: () => void }) {
  const { user } = useAppStore();
  const [kind, setKind] = useState<FeedbackKind>("idea");
  const [text, setText] = useState("");
  const [contact, setContact] = useState(user?.phone ?? "");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const send = (event: React.FormEvent) => {
    event.preventDefault();
    if (text.trim().length < 5) {
      setError("Напишите чуть подробнее — хотя бы пару слов");
      return;
    }
    submitFeedback({
      kind,
      text: text.trim(),
      contact: contact.trim(),
      author: `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim() || "Гость",
    });
    setSent(true);
    setError("");
  };

  return (
    <>
      <button className="back" onClick={onBack}>
        ← Назад
      </button>
      <PageHeader
        eyebrow="ОБРАТНАЯ СВЯЗЬ"
        title="Написать нам"
        description="Идея, ошибка или вопрос — сообщение получит управляющая компания"
      />

      {sent ? (
        <section className="card resident-panel">
          <div className="resident-empty-block">
            <Icon name="check" size={24} />
            <b>Спасибо! Сообщение отправлено</b>
            <span>
              Мы сохранили обращение и ответим по указанному контакту. Обычно это занимает рабочий
              день.
            </span>
            <div className="resident-profile-actions">
              <button
                className="btn secondary"
                onClick={() => {
                  setSent(false);
                  setText("");
                }}
              >
                Написать ещё
              </button>
              <button className="btn primary" onClick={onBack}>
                Готово
              </button>
            </div>
          </div>
        </section>
      ) : (
        <form className="card resident-form-card" onSubmit={send}>
          {error && (
            <div className="form-error">
              <Icon name="alert" size={15} />
              {error}
            </div>
          )}
          <label className="resident-step-label">
            <span>1</span> Тема
          </label>
          <div className="resident-category-grid feedback-kinds">
            {KINDS.map((item) => (
              <button
                type="button"
                key={item.id}
                className={kind === item.id ? "active" : ""}
                onClick={() => setKind(item.id)}
              >
                <Icon name={item.icon} size={18} />
                <b>{item.title}</b>
                <small>{item.hint}</small>
              </button>
            ))}
          </div>

          <label className="resident-step-label">
            <span>2</span> Сообщение
          </label>
          <textarea
            className="resident-textarea"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Опишите своими словами. Если это ошибка — что вы нажали и что произошло."
          />

          <label className="resident-step-label">
            <span>3</span> Как с вами связаться
          </label>
          <input
            className="resident-input"
            value={contact}
            onChange={(event) => setContact(event.target.value)}
            placeholder="Телефон или электронная почта"
          />

          <div className="resident-form-actions">
            <button type="button" className="btn secondary" onClick={onBack}>
              Отмена
            </button>
            <button className="btn primary">
              <Icon name="check" /> Отправить
            </button>
          </div>
        </form>
      )}
    </>
  );
}
