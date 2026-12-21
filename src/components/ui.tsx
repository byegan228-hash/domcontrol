import { priorityNames, statusNames } from "../localization/i18n";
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

/**
 * Exports the visible table on the current page (or KPI cards if there is no
 * table) as a CSV file. Keeps the "Экспорт" button useful on every screen
 * without duplicating export logic in each module.
 */
function exportCurrentPage(title: string) {
  const root = document.querySelector(".workspace");
  const rows: string[][] = [];
  const tableRows = root?.querySelectorAll(".simple-data .simple-row") ?? [];
  if (tableRows.length > 0) {
    tableRows.forEach((row) => {
      rows.push(
        [...row.children].map((cell) =>
          (cell as HTMLElement).innerText.replace(/\s+/g, " ").trim(),
        ),
      );
    });
  } else {
    const cards = root?.querySelectorAll(
      ".task-card, .task-progress-row, .material-row, .completed-row, .payment-feed-row, .debt-card, .charge-period-card, .manager-card",
    );
    if (cards && cards.length > 0) {
      rows.push(["Запись", "Данные"]);
      cards.forEach((card, index) => {
        const text = (card as HTMLElement).innerText
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean);
        rows.push([String(index + 1), text.join(" · ")]);
      });
    } else {
      rows.push(["Раздел", title], ["Дата", new Date().toLocaleString("ru-RU")]);
      root?.querySelectorAll(".kpi").forEach((card) => {
        const label = card.querySelector(".kpi-label")?.textContent?.trim() ?? "";
        const value = card.querySelector("strong")?.textContent?.trim() ?? "";
        if (label || value) rows.push([label, value]);
      });
    }
  }
  const csv = rows.map((row) => row.map(csvCell).join(";")).join("\r\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${title
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase() || "domcontrol"}.csv`;
  link.click();
  URL.revokeObjectURL(url);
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
