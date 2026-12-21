import type { DemoAccount } from "../auth/accounts";
import { complexes } from "./demo";

export interface ReceiptData {
  amount: number;
  period: string;
  rows: { name: string; amount: number }[];
}

declare global {
  interface Window {
    AndroidFiles?: {
      saveReceipt: (base64: string, filename: string, mime: string) => void;
    };
  }
}

/**
 * Формирует квитанцию и сразу сохраняет её файлом (без нового окна/вкладки).
 * В браузере и Windows — обычное скачивание, в Android — через нативный мост.
 */
export function printReceipt(user: DemoAccount | null, data: ReceiptData) {
  const complex = complexes.find((item) => item.id === user?.complexId);
  const number = `КВ-${Date.now().toString().slice(-8)}`;
  const filename = `Квитанция_${data.period.replace(/\s+/g, "_")}_${number}.html`;
  const html = `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8" />
<title>Квитанция ${number}</title>
<style>
  body { font-family: Manrope, Arial, sans-serif; color: #15161c; padding: 32px; max-width: 720px; margin: auto; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  .muted { color: #5a5e6e; font-size: 13px; }
  .row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #e7e9f0; font-size: 14px; }
  .total { display: flex; justify-content: space-between; padding: 14px 0; font-size: 18px; font-weight: 800; border-top: 2px solid #15161c; margin-top: 8px; }
  .head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 24px; }
  .badge { background: #a8c97f; color: #14210a; padding: 6px 12px; border-radius: 999px; font-size: 12px; font-weight: 800; }
  .foot { margin-top: 28px; font-size: 11px; color: #8b8fa0; line-height: 1.6; }
  @media print { body { padding: 0; } .noprint { display: none; } }
</style>
</head>
<body>
  <div class="head">
    <div>
      <h1>Домконтроль · Квитанция</h1>
      <div class="muted">${complex ? `ЖК «${complex.name}», ${complex.address}` : ""}</div>
    </div>
    <div class="badge">Оплачено</div>
  </div>
  <div class="row"><span>Квитанция</span><b>${number}</b></div>
  <div class="row"><span>Плательщик</span><b>${user?.firstName ?? ""} ${user?.lastName ?? ""}</b></div>
  <div class="row"><span>Квартира</span><b>кв. ${user?.apartment ?? "—"}</b></div>
  <div class="row"><span>Период</span><b>${data.period}</b></div>
  <div class="row"><span>Дата оплаты</span><b>${new Date().toLocaleDateString("ru-RU")}</b></div>
  <h2 style="font-size:15px;margin:24px 0 8px">Из чего состоит сумма</h2>
  ${data.rows
    .map(
      (row) =>
        `<div class="row"><span>${row.name}</span><b>${row.amount.toLocaleString("ru-RU")} ₸</b></div>`,
    )
    .join("")}
  <div class="total"><span>Итого</span><b>${data.amount.toLocaleString("ru-RU")} ₸</b></div>
  <p class="foot">
    Демонстрационная квитанция. В рабочей версии документ формируется после подтверждения
    платежа банком и подписывается управляющей компанией.<br />
    Сохранить в PDF: в окне печати выберите «Сохранить как PDF».
  </p>
  <button class="noprint" onclick="window.print()" style="margin-top:18px;padding:12px 20px;border:0;border-radius:10px;background:#15161c;color:#fff;font-size:14px;font-weight:700;cursor:pointer">
    Сохранить в PDF / Печать
  </button>
</body>
</html>`;
  if (typeof window === "undefined") return false;

  // Android WebView: сохраняем через нативный мост в папку «Загрузки».
  if (window.AndroidFiles?.saveReceipt) {
    const bytes = new TextEncoder().encode(html);
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    window.AndroidFiles.saveReceipt(btoa(binary), filename, "text/html");
    return true;
  }

  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return true;
}
