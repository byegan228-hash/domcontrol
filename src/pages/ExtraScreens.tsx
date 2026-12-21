import { useState } from "react";
import { CHANGELOG } from "../data/changelog";
import { Icon } from "../components/Icon";
import { useAppStore } from "../store/AppStore";

/** Оценка работы мастера после выполненной заявки. */
export function RateMaster({
  requestId,
  masterName,
  onDone,
}: {
  requestId: string;
  masterName?: string;
  onDone: () => void;
}) {
  const keys = "dc-ratings";
  const { updateRequest } = useAppStore();
  const [score, setScore] = useState(0);
  const [comment, setComment] = useState("");
  const [sent, setSent] = useState(false);

  const save = () => {
    if (!score) return;
    try {
      const all = JSON.parse(localStorage.getItem(keys) ?? "{}");
      localStorage.setItem(
        keys,
        JSON.stringify({ ...all, [requestId]: { score, comment, date: new Date().toISOString() } }),
      );
    } catch {
      /* хранилище недоступно */
    }
    updateRequest(
      requestId,
      {},
      `Оценка мастера ${masterName ? `(${masterName}) ` : ""}${score} из 5${comment ? `: «${comment}»` : ""}`,
    );
    setSent(true);
    setTimeout(onDone, 900);
  };

  if (sent) {
    return (
      <div className="rate-card done">
        <Icon name="check" size={22} />
        <b>Спасибо за оценку!</b>
        <span>Мы передали её мастеру и управляющей компании.</span>
      </div>
    );
  }

  return (
    <div className="rate-card">
      <b>Как всё прошло?</b>
      <span>{masterName ? `Мастер ${masterName} выполнил заявку` : "Заявка выполнена"}</span>
      <div className="rate-stars">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            className={score >= value ? "on" : ""}
            onClick={() => setScore(value)}
            aria-label={`Оценка ${value}`}
          >
            ★
          </button>
        ))}
      </div>
      <input
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        placeholder="Комментарий (по желанию)"
      />
      <button className="btn primary" onClick={save} disabled={!score}>
        Отправить оценку
      </button>
    </div>
  );
}

/** Окно «Что нового» после обновления приложения. */
export function WhatsNew({ onClose }: { onClose: () => void }) {
  const entry = CHANGELOG[0];
  if (!entry) return null;
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal compact-modal whats-new" onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal-head">
          <h2>Что нового в DomControl</h2>
          <button onClick={onClose} aria-label="Закрыть">
            <Icon name="close" />
          </button>
        </div>
        <p className="whats-new-meta">
          Версия {entry.version} · {entry.date}
        </p>
        <ul>
          {entry.items.map((item) => (
            <li key={item}>
              <Icon name="check" size={14} /> {item}
            </li>
          ))}
        </ul>
        <button className="btn primary wide" onClick={onClose}>
          Понятно
        </button>
      </div>
    </div>
  );
}
