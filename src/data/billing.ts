import type { DemoAccount } from "../auth/accounts";
import { allComplexes } from "./demo";
import { getComplexExtra } from "./complexDetails";

/**
 * Начисления и оплата коммунальных услуг.
 *
 * В демо-режиме счета формируются из данных ЖК и хранятся в localStorage.
 * Сумма раскладывается на услуги так, чтобы разбивка всегда точно совпадала
 * с итогом. После подключения реального провайдера эту же модель можно
 * отправлять на сервер и сверять с ответом банка.
 */

export type ServiceId = "maintenance" | "heating" | "cold" | "hot" | "power" | "garbage";

export interface BillService {
  id: ServiceId;
  name: string;
  hint: string;
  amount: number;
}

export interface Bill {
  id: string;
  resident: string;
  apartment: string;
  complexId: string;
  period: string;
  /** Ключ периода в формате ГГГГ-ММ — нужен для сортировки. */
  periodKey: string;
  amount: number;
  paid: boolean;
  paidDate?: string;
  /** Каким способом оплачен счёт (для квитанции и истории). */
  method?: string;
  services: BillService[];
}

const MONTHS = [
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

const SERVICE_PARTS: { id: ServiceId; name: string; hint: string; share: number }[] = [
  {
    id: "maintenance",
    name: "Содержание и ремонт",
    hint: "Уборка, охрана, текущий ремонт дома",
    share: 0.34,
  },
  { id: "heating", name: "Отопление", hint: "Тепло в квартире и подъезде", share: 0.27 },
  { id: "cold", name: "Холодная вода", hint: "По счётчику или нормативу", share: 0.13 },
  { id: "hot", name: "Горячая вода", hint: "Подогрев и подача воды", share: 0.1 },
  { id: "power", name: "Электроэнергия", hint: "Свет в квартире и на ОДН", share: 0.1 },
  { id: "garbage", name: "Вывоз мусора", hint: "Твёрдые коммунальные отходы", share: 0.06 },
];

/** Раскладывает сумму счёта на услуги без расхождений в копейках. */
export function splitAmount(total: number): BillService[] {
  const amount = Math.max(0, Math.round(total));
  const services = SERVICE_PARTS.map((part) => ({
    ...part,
    amount: Math.round((amount * part.share) / 10) * 10,
  }));
  const sum = services.reduce((acc, item) => acc + item.amount, 0);
  const last = services[services.length - 1];
  if (last) last.amount = Math.max(0, last.amount + (amount - sum));
  return services.map(({ id, name, hint, amount: value }) => ({ id, name, hint, amount: value }));
}

function periodOf(date: Date) {
  return {
    label: `${MONTHS[date.getMonth()]} ${date.getFullYear()}`,
    key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
  };
}

/** Счета по всем квартирам на три последних месяца. */
export function buildBills(): Bill[] {
  const result: Bill[] = [];
  const now = new Date();

  allComplexes().forEach((complex) => {
    const extra = getComplexExtra(complex.id);
    if (!extra) return;

    extra.apartmentsList.forEach((apartment, apartmentIndex) => {
      for (let offset = 0; offset < 3; offset += 1) {
        const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
        const period = periodOf(date);
        const base =
          apartment.balance > 0
            ? apartment.balance
            : Math.round((Math.max(apartment.area, 30) * 320) / 10) * 10;
        // Небольшая разница по месяцам выглядит реалистичнее одного и того же числа.
        const variation = offset === 0 ? 0 : ((apartmentIndex % 5) - 2) * 120 * offset;
        const amount = Math.max(2500, Math.round((base + variation) / 10) * 10);
        const services = splitAmount(amount);
        const paid = offset !== 0 || apartmentIndex % 3 !== 0;

        result.push({
          id: `СЧ-${complex.id.slice(0, 2).toUpperCase()}-${String(apartmentIndex + 1).padStart(2, "0")}-${period.key}`,
          resident: apartment.owner,
          apartment: apartment.number,
          complexId: complex.id,
          period: period.label,
          periodKey: period.key,
          amount: services.reduce((sum, item) => sum + item.amount, 0),
          paid,
          paidDate: paid
            ? new Date(date.getFullYear(), date.getMonth(), 10).toLocaleDateString("ru-RU")
            : undefined,
          method: paid ? "Банковская карта" : undefined,
          services,
        });
      }
    });
  });

  return result.sort((a, b) => (a.periodKey < b.periodKey ? 1 : -1));
}

export function sortBills(bills: Bill[]): Bill[] {
  return [...bills].sort((a, b) => {
    if (a.periodKey === b.periodKey) return a.apartment.localeCompare(b.apartment, "ru");
    return a.periodKey < b.periodKey ? 1 : -1;
  });
}

/** Счета конкретного жителя: по ЖК и квартире, а не по имени. */
export function billsForResident(bills: Bill[], account: DemoAccount | null): Bill[] {
  if (!account) return [];
  const own = bills.filter(
    (bill) =>
      bill.complexId === account.complexId &&
      bill.apartment === account.apartment,
  );
  if (own.length > 0) return sortBills(own);
  const fullName = `${account.firstName} ${account.lastName}`.trim();
  return sortBills(bills.filter((bill) => bill.resident === fullName));
}

/** Текущий (самый свежий) счёт жителя. */
export function currentBillFor(bills: Bill[], account: DemoAccount | null): Bill | undefined {
  return billsForResident(bills, account)[0];
}

/** Заглушка, если по какой-то причине счёт не сформирован. */
export function fallbackBill(account: DemoAccount | null): Bill {
  const now = new Date();
  const period = periodOf(now);
  const amount = 42650;
  return {
    id: `СЧ-${account?.apartment ?? "—"}-${period.key}`,
    resident: `${account?.firstName ?? ""} ${account?.lastName ?? ""}`.trim() || "Житель",
    apartment: account?.apartment ?? "—",
    complexId: account?.complexId ?? "comfort",
    period: period.label,
    periodKey: period.key,
    amount,
    paid: false,
    services: splitAmount(amount),
  };
}
