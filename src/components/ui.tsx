import { priorityNames, statusNames } from "../localization/i18n";
import { saveFile } from "../lib/download";
import { useAppStore } from "../store/AppStore";
import type { RequestPriority, RequestStatus } from "../types";
import { Icon, type IconName } from "./Icon";

export function Badge({ children, tone = "blue" }: { children: React.ReactNode; tone?: string }) {
  return <span className={`badge ${tone}`}>{children}</span>;
}

export function StatusBadge({ status }: { status: RequestStatus }) {
  const { language } = useAppStore();
  const tone =
    status === "new"
      ? "blue"
      : status === "inProgress" || status === "assigned"
        ? "purple"
        : status === "completed" || status === "closed"
          ? "green"
          : status === "waitingMaterials"
            ? "orange"
            : status === "rejected"
              ? "red"
              : "gray";
  return (
    <Badge tone={tone}>
      <span className="status-dot" />
      {statusNames[language][status]}
    </Badge>
  );
}

export function PriorityBadge({ priority }: { priority: RequestPriority }) {
  const { language } = useAppStore();
  return (
    <Badge
      tone={
        priority === "critical"
          ? "red"
          : priority === "high"
            ? "orange"
            : priority === "medium"
              ? "blue"
              : "gray"
      }
    >
      {priorityNames[language][priority]}
    </Badge>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
  onAction,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="page-head">
      <div>
        {eyebrow && <small>{eyebrow}</small>}
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <div className="head-buttons">
        <button className="btn secondary" onClick={() => exportCurrentPage(title)}>
          <Icon name="download" />
          Экспорт
        </button>
        {action && (
          <button className="btn primary" onClick={onAction}>
            <Icon name="plus" />
            {action}
          </button>
        )}
      </div>
    </div>
  );
}

function csvCell(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

function cleanText(value: string | null | undefined) {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

function rowCells(row: Element): string[] {
  const cells =
    row.tagName === "TR" ? [...row.querySelectorAll(":scope > th, :scope > td")] : [...row.children];
  return cells.map((cell) => cleanText((cell as HTMLElement).innerText));
}

function normalizeTable(headers: string[], dataRows: string[][]): string[][] | null {
  if (dataRows.length === 0) return null;
  const width = Math.max(headers.length, ...dataRows.map((row) => row.length));
  if (!width) return null;
  // Оставляем только колонки, где есть данные (пустые иконки/стрелки не нужны).
  const keep: number[] = [];
  for (let column = 0; column < width; column += 1) {
    if (dataRows.some((row) => cleanText(row[column]).length > 0)) keep.push(column);
  }
  if (keep.length === 0) return null;
  const header = keep.map(
    (column, index) => cleanText(headers[column]) || `Колонка ${index + 1}`,
  );
  return [header, ...dataRows.map((row) => keep.map((column) => cleanText(row[column])))];
}

const EMPTY_ROW =
  /^(ничего не найдено|здесь пока нет данных|нет данных|записей нет|пользователи не найдены|жители не найдены|сотрудники не найдены|заявок нет)/i;

/** Собирает строки всех видимых таблиц и списков текущего раздела. */
function collectTables(root: Element): string[][][] {
  const tables: string[][][] = [];
  const handled = new Set<Element>();

  const headRows = root.querySelectorAll(
    ".simple-row.head, .tr.th, .permission-row.head, .registry-row.head, .comparison-head, thead tr",
  );
  headRows.forEach((headRow) => {
    const parent = headRow.parentElement;
    if (!parent || handled.has(parent)) return;
    let dataRows: Element[] = [];
    if (headRow.classList.contains("comparison-head")) {
      dataRows = [...parent.children].filter((child) => child.tagName === "BUTTON");
    } else if (headRow.tagName === "TR") {
      dataRows = [...(parent.parentElement ?? parent).querySelectorAll("tr")].filter(
        (row) => row !== headRow,
      );
    } else {
      const rowClass = ["simple-row", "tr", "permission-row", "registry-row"].find((name) =>
        headRow.classList.contains(name),
      );
      if (rowClass) {
        dataRows = [...parent.children].filter(
          (child) =>
            child !== headRow &&
            child.classList.contains(rowClass) &&
            !child.classList.contains("head"),
        );
      }
    }
    const rows = dataRows
      .map((row) => rowCells(row))
      .filter((cells) => {
        const text = cleanText(cells.join(" "));
        return text.length > 0 && !EMPTY_ROW.test(text);
      });
    const table = normalizeTable(rowCells(headRow), rows);
    if (table) {
      tables.push(table);
      handled.add(parent);
    }
  });

  // Списки без строки-заголовка: пользователи, журнал, роли, последние обращения.
  const plainGroups: [string, string][] = [
    [".people-list", ".people-row"],
    [".audit-list", ".audit-row"],
    [".role-users", ".role-user-row"],
    [".ops-list", "button"],
    [".service-list", ".service-row"],
  ];
  plainGroups.forEach(([containerSelector, rowSelector]) => {
    root.querySelectorAll(containerSelector).forEach((container) => {
      if (handled.has(container)) return;
      const dataRows = [...container.children].filter(
        (child) =>
          child.matches(rowSelector) &&
          !child.classList.contains("head") &&
          !child.classList.contains("empty"),
      );
      const rows = dataRows
        .map((row) => rowCells(row))
        .filter((cells) => {
          const text = cleanText(cells.join(" "));
          return text.length > 0 && !EMPTY_ROW.test(text);
        });
      const table = normalizeTable([], rows);
      if (table) {
        tables.push(table);
        handled.add(container);
      }
    });
  });

  return tables;
}

const CARD_SELECTOR = [
  ".task-card",
  ".task-progress-row",
  ".material-row",
  ".completed-row",
  ".payment-row",
  ".payment-feed-row",
  ".debt-card",
  ".charge-period-card",
  ".manager-card",
  ".resident-request-item",
  ".resident-card-home",
  ".mobile-ticket",
  ".mobile-request",
  ".announcement",
  ".notice",
  ".employee-score",
  ".attention-row",
  ".event-row",
].join(", ");

/**
 * Экспортирует данные текущего раздела в CSV: таблицы (заявки, реестры,
 * отчёты, права), списки или карточки; если данных нет — KPI и дату.
 * Работает в браузере, Android-приложении и Windows-приложении.
 */
export function exportCurrentPage(title: string) {
  const root =
    document.querySelector<HTMLElement>(".workspace") ??
    document.querySelector<HTMLElement>(".mobile-device main") ??
    document.querySelector<HTMLElement>(".mobile-stage") ??
    document.body;

  const rows: string[][] = [];
  const tables = collectTables(root);
  if (tables.length > 0) {
    const primary = tables.reduce((best, current) =>
      current.length > best.length ? current : best,
    );
    rows.push(...primary);
  } else {
    const kpis = [...root.querySelectorAll<HTMLElement>(".kpi")];
    if (kpis.length > 0) {
      rows.push(["Показатель", "Значение"]);
      kpis.forEach((card) => {
        const label = cleanText(card.querySelector(".kpi-label")?.textContent);
        const value = cleanText(card.querySelector("strong")?.textContent);
        if (label || value) rows.push([label, value]);
      });
    }
    const cards = [...root.querySelectorAll<HTMLElement>(CARD_SELECTOR)];
    const cardRows = cards
      .map((card) =>
        (card.innerText || "")
          .split(/\n+/)
          .map((line) => cleanText(line))
          .filter(Boolean)
          .join(" · "),
      )
      .filter((text) => text.length > 0);
    if (cardRows.length > 0) {
      if (rows.length > 0) rows.push([]);
      rows.push(["№", "Запись"]);
      cardRows.forEach((text, index) => rows.push([String(index + 1), text]));
    }
    if (rows.length === 0) {
      rows.push(["Раздел", title], ["Дата", new Date().toLocaleString("ru-RU")]);
    }
  }

  const csv = rows
    .map((row) => row.map((cell) => csvCell(cleanText(cell))).join(";"))
    .join("\r\n");
  const filename = `${title
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase() || "domcontrol"}.csv`;
  saveFile(filename, "\uFEFF" + csv, "text/csv;charset=utf-8");
}

export function KpiCard({
  label,
  value,
  change,
  icon,
  tone = "blue",
}: {
  label: string;
  value: string;
  change: string;
  icon: IconName;
  tone?: string;
}) {
  return (
    <div className="kpi card">
      <div className={`kpi-icon ${tone}`}>
        <Icon name={icon} />
      </div>
      <div className="kpi-label">{label}</div>
      <strong>{value}</strong>
      {change ? (
        <div className="kpi-meta">
          <span className={change.startsWith("+") ? "positive" : "negative"}>{change}</span> за 30
          дней
        </div>
      ) : null}
    </div>
  );
}

export function ConfirmModal({
  title,
  text,
  confirm,
  onClose,
}: {
  title: string;
  text: string;
  confirm: () => void;
  onClose: () => void;
}) {
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="confirm-modal card" onMouseDown={(event) => event.stopPropagation()}>
        <div className="confirm-icon">
          <Icon name="alert" />
        </div>
        <h2>{title}</h2>
        <p>{text}</p>
        <div>
          <button className="btn secondary" onClick={onClose}>
            Отмена
          </button>
          <button className="btn danger-button" onClick={confirm}>
            Подтвердить
          </button>
        </div>
      </div>
    </div>
  );
}
