export interface MeterReading {
  id: string;
  month: string; // ISO: 2026-11
  cold: number | null;
  hot: number | null;
  power: number | null;
  created_at: string;
}

const KEY = "dc-meters";

export function loadMeterReadings(): MeterReading[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveMeterReadings(list: MeterReading[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* хранилище недоступно */
  }
}

export const MONTH_LABELS = [
  "Январь",
  "Февраль",
  "Март",
  "Апрель",
  "Май",
  "Июнь",
  "Июль",
  "Август",
  "Сентябрь",
  "Октябрь",
  "Ноябрь",
  "Декабрь",
];

export function monthKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function monthLabel(key: string) {
  const [year, month] = key.split("-");
  return `${MONTH_LABELS[Number(month) - 1]} ${year}`;
}

export const METERS = [
  { id: "cold", label: "Холодная вода", unit: "м³", tariff: 128, icon: "bolt" },
  { id: "hot", label: "Горячая вода", unit: "м³", tariff: 489, icon: "bolt" },
  { id: "power", label: "Электроэнергия", unit: "кВт·ч", tariff: 24.9, icon: "bolt" },
] as const;

export type MeterId = (typeof METERS)[number]["id"];

export type Warning = { level: "error" | "warn" | "info"; text: string };

/** Расход между двумя показаниями. */
export function consumption(prev: number | null, current: number | null) {
  if (prev === null || current === null) return null;
  return Math.round((current - prev) * 100) / 100;
}

/** Проверка расхода: рост, падение, скачок. */
export function checkReadings(
  previous: MeterReading | undefined,
  current: { cold: number | null; hot: number | null; power: number | null },
): Warning[] {
  const warnings: Warning[] = [];
  if (!previous) return warnings;

  for (const meter of METERS) {
    const prev = previous[meter.id];
    const now = current[meter.id];
    if (prev === null || now === null || prev === undefined || now === undefined) continue;

    if (now < prev) {
      warnings.push({
        level: "error",
        text: `${meter.label}: показания меньше прошлого месяца (было ${prev}, введено ${now}). Проверьте цифры.`,
      });
      continue;
    }

    const diff = now - prev;
    if (diff === 0) {
      warnings.push({
        level: "warn",
        text: `${meter.label}: расход 0. Если дома не жили — это нормально, иначе проверьте счётчик.`,
      });
      continue;
    }

    // Рост более чем в 3 раза относительно среднего расхода — подозрительный скачок
    const average = (prev + now) / 2;
    if (meter.id === "power" && diff > 800) {
      warnings.push({
        level: "warn",
        text: `${meter.label}: расход ${diff} кВт·ч — выше обычного. Убедитесь, что показания введены в кВт·ч.`,
      });
    }
    if (meter.id !== "power" && diff > 40) {
      warnings.push({
        level: "warn",
        text: `${meter.label}: расход ${diff} м³ за месяц — очень много. Проверьте, нет ли протечки (заявка в УК).`,
      });
    }
    if (average > 0 && diff > average * 4) {
      warnings.push({
        level: "warn",
        text: `${meter.label}: расход в 4 раза больше обычного. Возможно, ошибка в цифрах.`,
      });
    }
  }
  return warnings;
}

/** Стоимость по тарифам. */
export function readingsCost(diff: {
  cold: number | null;
  hot: number | null;
  power: number | null;
}) {
  const cold = (diff.cold ?? 0) * 128;
  const hot = (diff.hot ?? 0) * 489;
  const power = (diff.power ?? 0) * 24.9;
  return Math.round((cold + hot + power) * 100) / 100;
}
