import { useEffect, useRef, useState } from "react";
import { api, apiEnabled } from "../lib/api";
import { useAppStore } from "../store/AppStore";
import { Icon } from "../components/Icon";

interface AiMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  source?: string;
}

const SUGGESTIONS: Record<string, string[]> = {
  resident: [
    "Сколько у меня открытых заявок?",
    "Какая задолженность по счетам?",
    "Какое у меня парковочное место?",
    "Что нового в объявлениях?",
  ],
  technician: [
    "Какие задания новые?",
    "Сколько заданий в работе?",
    "Какие задания ждут материалы?",
    "Что по парковке?",
  ],
  accountant: [
    "Какая общая задолженность?",
    "Сколько начислено и оплачено?",
    "Какие последние объявления?",
    "Что по уборке?",
  ],
  dispatcher: [
    "Сколько новых заявок?",
    "Какие критические заявки?",
    "Что по парковке?",
    "Какие задания ждут материалы?",
  ],
  manager: [
    "Сколько открытых заявок?",
    "Что по парковке?",
    "Что по уборке?",
    "Какие последние объявления?",
  ],
  director: [
    "Сколько активных заявок?",
    "Какая собираемость и долг?",
    "Что по парковке и уборке?",
    "Какие последние объявления?",
  ],
  superadmin: [
    "Сколько пользователей?",
    "Сколько активных заявок?",
    "Какая задолженность?",
    "Что по парковке?",
  ],
};

export function AiAssistantPage() {
  const { user, role, language } = useAppStore();
  const storageKey = `dc-ai-chat-${user?.id ?? "guest"}`;
  const [messages, setMessages] = useState<AiMessage[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch {
      /* ignore */
    }
    return [
      {
        id: "greeting",
        role: "assistant",
        text: `Здравствуйте${user?.firstName ? `, ${user.firstName}` : ""}! Я ИИ-помощник DomControl. Спросите меня о заявках, счетах, парковке, уборке, объявлениях или показаниях.`,
      },
    ];
  });
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(messages.slice(-30)));
    } catch {
      /* ignore */
    }
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, storageKey]);

  const send = async (value?: string) => {
    const text = (value ?? input).trim();
    if (!text || loading) return;
    if (!apiEnabled) {
      setMessages((current) => [
        ...current,
        { id: crypto.randomUUID(), role: "user", text },
        {
          id: crypto.randomUUID(),
          role: "assistant",
          text: "ИИ-помощник работает через общий сервер DomControl. Сейчас приложение запущено в локальном демо-режиме без сервера.",
          source: "local",
        },
      ]);
      setInput("");
      return;
    }
    const history = messages
      .filter((item) => item.id !== "greeting")
      .slice(-8)
      .map((item) => ({ role: item.role, content: item.text }));
    const userMessage: AiMessage = { id: crypto.randomUUID(), role: "user", text };
    setMessages((current) => [...current, userMessage]);
    setInput("");
    setLoading(true);
    try {
      const result = await api.askAi({ message: text, language, history });
      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          text: result.reply,
          source: result.source,
        },
      ]);
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          text:
            error instanceof Error
              ? `Не удалось получить ответ: ${error.message}`
              : "Не удалось получить ответ. Попробуйте ещё раз.",
          source: "error",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const suggestions = SUGGESTIONS[role] ?? SUGGESTIONS.manager;

  return (
    <div className="ai-page">
      <div className="ai-hero card">
        <div className="ai-hero-icon">
          <Icon name="bolt" size={22} />
        </div>
        <div>
          <small>ARTIFICIAL INTELLIGENCE</small>
          <h1>ИИ-помощник DomControl</h1>
          <p>
            Задайте вопрос по вашему ЖК — помощник использует актуальные данные из базы Neon:
            заявки, счета, парковку, уборку, объявления и показания.
          </p>
        </div>
      </div>

      <section className="ai-chat card">
        <div className="ai-messages">
          {messages.map((message) => (
            <div className={`ai-message ${message.role}`} key={message.id}>
              <span className="ai-avatar">
                {message.role === "assistant" ? <Icon name="bolt" size={15} /> : (user?.firstName?.[0] ?? "Я")}
              </span>
              <div className="ai-bubble">
                <p>{message.text}</p>
                {message.role === "assistant" && message.source && message.id !== "greeting" && (
                  <small>
                    {message.source === "gateway"
                      ? "Ответ сгенерирован нейросетью"
                      : "Локальный ИИ-ассистент"}
                  </small>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="ai-message assistant">
              <span className="ai-avatar">
                <Icon name="bolt" size={15} />
              </span>
              <div className="ai-bubble ai-typing">
                <i />
                <i />
                <i />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="ai-suggestions">
          {suggestions.map((item) => (
            <button key={item} onClick={() => send(item)} disabled={loading}>
              {item}
            </button>
          ))}
        </div>

        <form
          className="ai-input-row"
          onSubmit={(event) => {
            event.preventDefault();
            void send();
          }}
        >
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Напишите вопрос ИИ-помощнику..."
          />
          <button className="btn primary" disabled={loading || !input.trim()}>
            <Icon name="send" size={16} /> Отправить
          </button>
        </form>
      </section>
    </div>
  );
}
