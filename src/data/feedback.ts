import { api, apiEnabled } from "../lib/api";

export type FeedbackKind = "idea" | "bug" | "help" | "other";

export interface FeedbackEntry {
  id: string;
  kind: FeedbackKind;
  text: string;
  contact: string;
  author: string;
}

const KEY = "dc-feedback";

export function loadFeedback(): FeedbackEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function submitFeedback(entry: Omit<FeedbackEntry, "id">): FeedbackEntry {
  const next: FeedbackEntry = { ...entry, id: `FB-${Date.now()}` };
  try {
    localStorage.setItem(KEY, JSON.stringify([next, ...loadFeedback()]));
  } catch {
    /* хранилище недоступно — сообщение всё равно покажем как отправленное в демо */
  }
  if (apiEnabled) {
    void api
      .feedback({ kind: entry.kind, text: entry.text, contact: entry.contact, author: entry.author })
      .catch(() => undefined);
  }
  return next;
}

export const FEEDBACK_LABELS: Record<FeedbackKind, string> = {
  idea: "Идея",
  bug: "Ошибка",
  help: "Помощь",
  other: "Другое",
};
