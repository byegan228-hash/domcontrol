export interface ChangelogEntry {
  version: string;
  date: string;
  items: string[];
}

/** Мелкие обновления приложения — показываются один раз после обновления. */
export const CHANGELOG: ChangelogEntry[] = [
  {
    version: "2.0",
    date: "25.11.2026",
    items: [
      "Новый тёмный дизайн с мягким зелёным акцентом в обеих темах",
      "Оплата: понятный расчёт, поле карты и кнопка с суммой",
      "Чек об оплате можно скачать в PDF",
      "Оценка мастера после выполненной заявки",
      "Фото «до и после» в заявках",
      "Быстрое повторение прошлой заявки",
    ],
  },
];

const KEY = "dc-changelog-seen";

export function lastSeenVersion(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function markChangelogSeen(version: string) {
  try {
    localStorage.setItem(KEY, version);
  } catch {
    /* хранилище недоступно — просто не показываем повторно в этой сессии */
  }
}

export function hasNewVersion(): boolean {
  return lastSeenVersion() !== CHANGELOG[0]?.version;
}
