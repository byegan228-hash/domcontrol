import { useState } from "react";
import { Icon, type IconName } from "../components/Icon";
import { InstallButton } from "../components/InstallButton";
import { useAppStore } from "../store/AppStore";
import { billsForResident, fallbackBill } from "../data/billing";
import {
  ResidentRequests,
  ResidentCreateRequest,
  ResidentAnnouncements,
  ResidentUtilities,
} from "./ResidentSections";
import { ResidentParking, ResidentMessages } from "./ResidentExtra";
import { ResidentProfile } from "./ResidentHome";
import { MobilePayments } from "./MobilePayments";
import { AiAssistantPage } from "./AiAssistantPage";
import type { RequestPriority } from "../types";
import { StatusBadge } from "../components/ui";

type MobilePage =
  | "home"
  | "requests"
  | "create"
  | "notifications"
  | "utilities"
  | "announcements"
  | "profile"
  | "messages"
  | "parking"
  | "request-detail"
  | "payments"
  | "ai"
  | "settings";

export function MobileApp({ onClose }: { onClose: () => void }) {
  const { requests, notifications, user, bills } = useAppStore();
  const [page, setPage] = useState<MobilePage>("home");
  const [selected, setSelected] = useState(requests[0]?.id);
  const [justCreated, setJustCreated] = useState<string | null>(null);
  const residentName = user ? `${user.firstName} ${user.lastName}`.trim() : "";
  const residentRequests = requests.filter(
    (item) => item.residentId === user?.id || (residentName && item.residentName === residentName),
  );
  const myBills = billsForResident(bills, user);
  const currentBill = myBills.find((bill) => !bill.paid) ?? myBills[0] ?? fallbackBill(user);
  const amount = currentBill.amount;
  const allPaid = myBills.length > 0 && myBills.every((bill) => bill.paid);
  const months = [
    "ЯНВАРЯ", "ФЕВРАЛЯ", "МАРТА", "АПРЕЛЯ", "МАЯ", "ИЮНЯ",
    "ИЮЛЯ", "АВГУСТА", "СЕНТЯБРЯ", "ОКТЯБРЯ", "НОЯБРЯ", "ДЕКАБРЯ",
  ];
  const dueLabel = `20 ${months[new Date().getMonth()]}`;
  const openRequest = (id: string) => {
    setSelected(id);
    setPage("request-detail");
  };
  const selectedRequest = requests.find((item) => item.id === selected);
  return (
    <div className="mobile-stage">
      <div className="mobile-device">
        <div className="mobile-status">
          <b>9:41</b>
          <span>● ● ▰</span>
        </div>
        <header>
          <div className="brand">
            <div className="brandmark">
              <Icon name="building" size={17} />
            </div>
            <b>DomControl</b>
          </div>
          <div className="mobile-header-actions">
            <InstallButton variant="icon" />
            <button onClick={() => setPage("notifications")} aria-label="Уведомления">
              <Icon name="bell" />
              {notifications.some((item) => !item.read) && <i />}
            </button>
          </div>
        </header>
        <main className={page !== "home" ? "resident-page-host" : undefined}>
          {page === "home" && (
            <MobileHome
              setPage={setPage}
              requests={residentRequests}
              openRequest={openRequest}
              userName={user?.firstName ?? ""}
              amount={amount}
              dueLabel={dueLabel}
              paid={allPaid}
              period={currentBill.period}
            />
          )}
          {page === "requests" && (
            <ResidentRequests onCreate={() => setPage("create")} onOpen={openRequest} />
          )}
          {page === "create" && (
            <ResidentCreateRequest
              onDone={() => setPage("requests")}
              onCancel={() => setPage("home")}
            />
          )}
          {page === "payments" && <MobilePayments />}
          {page === "utilities" && <ResidentUtilities />}
          {page === "parking" && <ResidentParking />}
          {page === "messages" && <ResidentMessages />}
          {page === "ai" && <AiAssistantPage />}
          {page === "announcements" && <ResidentAnnouncements />}
          {page === "notifications" && <MobileSection setPage={setPage} />}
          {(page === "profile" || page === "settings") && (
            <ResidentProfile onBack={() => setPage("home")} />
          )}
          {page === "request-detail" && selectedRequest && (
            <MobileRequestDetail
              request={selectedRequest}
              onBack={() => setPage("requests")}
              onMessage={() => setPage("messages")}
            />
          )}
        </main>
        <nav className="mobile-nav">
          <Nav
            active={page === "home"}
            icon="home"
            label="Главная"
            onClick={() => setPage("home")}
          />
          <Nav
            active={page === "requests" || page === "request-detail"}
            icon="ticket"
            label="Заявки"
            onClick={() => setPage("requests")}
          />
          <button className="center-action" onClick={() => setPage("create")}>
            <i>
              <Icon name="plus" />
            </i>
            <span>Создать</span>
          </button>
          <Nav
            active={page === "notifications"}
            icon="bell"
            label="Уведомления"
            onClick={() => setPage("notifications")}
          />
          <Nav
            active={page === "profile"}
            icon="user"
            label="Профиль"
            onClick={() => setPage("profile")}
          />
        </nav>
      </div>
      <button className="desktop-return" onClick={onClose}>
        Вернуться в Desktop
      </button>
    </div>
  );
}

function MobileHome({
  setPage,
  requests,
  openRequest,
  userName,
  amount,
  dueLabel,
  paid,
  period,
}: {
  setPage: (page: MobilePage) => void;
  requests: ReturnType<typeof useAppStore>["requests"];
  openRequest: (id: string) => void;
  userName: string;
  amount: number;
  dueLabel: string;
  paid: boolean;
  period: string;
}) {
  return (
    <>
      <div className="mobile-greeting">
        <span>Добрый день{userName ? `, ${userName}` : ""}</span>
        <h1>Всё о вашем доме</h1>
      </div>
      <div className={paid ? "resident-card-home paid" : "resident-card-home"}>
        <div>
          <small>{paid ? "ОПЛАЧЕНО" : `К ОПЛАТЕ ДО ${dueLabel}`}</small>
          <strong>{amount.toLocaleString("ru-RU")} ₸</strong>
          <span>{paid ? `${period} · чек в разделе «Платежи»` : "Коммунальные услуги · текущий месяц"}</span>
        </div>
        <button onClick={() => setPage("payments")}>{paid ? "История" : "Оплатить"}</button>
      </div>
      <h3 className="mobile-section-title">Быстрые действия</h3>
      <div className="quick-actions">
        <Quick icon="plus" text="Создать заявку" onClick={() => setPage("create")} />
        <Quick icon="wallet" text="Платежи" onClick={() => setPage("payments")} />
        <Quick icon="file" text="Показания" onClick={() => setPage("utilities")} />
        <Quick icon="bell" text="Объявления" onClick={() => setPage("announcements")} />
        <Quick icon="message" text="Сообщения" onClick={() => setPage("messages")} />
        <Quick icon="bolt" text="ИИ-помощник" onClick={() => setPage("ai")} />
      </div>
      <InstallButton variant="banner" />
      <div className="mobile-howto">
        <h3 className="mobile-section-title">Просто и по делу</h3>
        <p>
          <b>Оплатить</b> — нажмите «Оплатить» в синей карточке.
          <b> Заявка</b> — «Создать заявку», опишите проблему, мастер придёт.
          <b> Статус</b> — «Заявки» внизу: что принято и что уже сделано.
        </p>
      </div>
      <div className="mobile-section-head">
        <h3>Мои заявки</h3>
        <button onClick={() => setPage("requests")}>Все</button>
      </div>
      {requests.length === 0 && (
        <p className="mobile-empty">Заявок нет. Если что-то сломалось — «Создать заявку».</p>
      )}
      {requests.slice(0, 1).map((request) => (
        <button
          className="mobile-ticket mobile-card-button"
          key={request.id}
          onClick={() => openRequest(request.id)}
        >
          <div>
            <StatusBadge status={request.status} />
            <time>{request.createdAt.split(" ")[1]}</time>
          </div>
          <h3>{request.title}</h3>
          <p>
            {request.id} · {request.category}
          </p>
          <small>{request.dueAt}</small>
        </button>
      ))}
      <div className="mobile-section-head">
        <h3>Объявления</h3>
        <button onClick={() => setPage("announcements")}>Все</button>
      </div>
      <button className="announcement mobile-card-button" onClick={() => setPage("announcements")}>
        <div className="announce-date">
          <b>15</b>
          <span>ФЕВ</span>
        </div>
        <div>
          <h4>Плановое отключение воды</h4>
          <p>С 10:00 до 14:00 в 3 и 4 подъездах</p>
        </div>
      </button>
    </>
  );
}

function MobileRequests({
  requests,
  openRequest,
  justCreated,
}: {
  requests: ReturnType<typeof useAppStore>["requests"];
  openRequest: (id: string) => void;
  justCreated?: string | null;
}) {
  const [tab, setTab] = useState<"active" | "done">("active");
  const active = requests.filter((item) => item.status !== "completed" && item.status !== "closed");
  const done = requests.filter((item) => item.status === "completed" || item.status === "closed");
  const list = tab === "active" ? active : done;
  return (
    <>
      <MobileTitle title="Мои заявки" />
      {justCreated && (
        <div className="mobile-created-banner">
          <Icon name="check" size={16} />
          <span>
            <b>Заявка отправлена</b>
            Диспетчер примет её и назначит мастера.
          </span>
        </div>
      )}
      <div className="mobile-tabs">
        <button className={tab === "active" ? "active" : ""} onClick={() => setTab("active")}>
          Активные <span>{active.length}</span>
        </button>
        <button className={tab === "done" ? "active" : ""} onClick={() => setTab("done")}>
          Завершённые <span>{done.length}</span>
        </button>
      </div>
      {list.map((request) => (
        <button
          className="mobile-request mobile-card-button"
          key={request.id}
          onClick={() => openRequest(request.id)}
        >
          <div>
            <StatusBadge status={request.status} />
            <time>{request.createdAt}</time>
          </div>
          <h3>{request.title}</h3>
          <p>
            {request.id} · {request.category}
          </p>
          <span>
            <Icon name="clock" size={14} />
            {request.dueAt}
          </span>
        </button>
      ))}
    </>
  );
}

function MobileRequestDetail({
  request,
  onBack,
  onMessage,
}: {
  request: ReturnType<typeof useAppStore>["requests"][0];
  onBack: () => void;
  onMessage: () => void;
}) {
  return (
    <>
      <div className="mobile-page-head">
        <button onClick={onBack}>←</button>
        <h1>{request.id}</h1>
        <span />
      </div>
      <div className="mobile-detail-status">
        <StatusBadge status={request.status} />
        <span>{request.dueAt}</span>
      </div>
      <section className="mobile-detail-card">
        <small>{request.category}</small>
        <h2>{request.title}</h2>
        <p>{request.description}</p>
        <div>
          <span>Адрес</span>
          <b>
            {request.address}, кв. {request.apartment}
          </b>
        </div>
        <div>
          <span>Исполнитель</span>
          <b>{request.assigneeName || "Назначается"}</b>
        </div>
      </section>
      <section className="mobile-timeline">
        <h3>История заявки</h3>
        {request.history.map((item) => (
          <div key={item.id}>
            <i />
            <span>
              <b>{item.action}</b>
              <small>{item.date}</small>
            </span>
          </div>
        ))}
      </section>
      <button className="mobile-submit" onClick={onMessage}>
        <Icon name="message" />
        Написать диспетчеру
      </button>
    </>
  );
}

function MobileSection({ setPage }: { setPage: (page: MobilePage) => void }) {
  const { notifications, markNotification } = useAppStore();
  return (
    <>
      <MobileTitle title="Уведомления" />
      <div className="mobile-section-head">
        <h3>Все уведомления</h3>
        <button onClick={() => markNotification()}>Прочитать все</button>
      </div>
      {notifications.map((item) => (
        <button
          key={item.id}
          className="mobile-card-button mobile-request"
          onClick={() => {
            markNotification(item.id);
            const target =
              item.target === "finance"
                ? "payments"
                : item.target === "request"
                  ? "requests"
                  : item.target;
            if (
              target &&
              ["requests", "payments", "announcements", "messages", "utilities"].includes(target)
            ) {
              setPage(target as MobilePage);
            }
          }}
        >
          <div>
            <b>{item.read ? "Прочитано" : "Новое"}</b>
            <time>{item.date}</time>
          </div>
          <h3>{item.title}</h3>
          <p>{item.text}</p>
        </button>
      ))}
    </>
  );
}

function MobileTitle({ title }: { title: string }) {
  return (
    <div className="mobile-page-head">
      <span />
      <h1>{title}</h1>
      <span />
    </div>
  );
}
function Quick({ icon, text, onClick }: { icon: IconName; text: string; onClick: () => void }) {
  return (
    <button onClick={onClick}>
      <i>
        <Icon name={icon} />
      </i>
      <span>{text}</span>
    </button>
  );
}
function Nav({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: IconName;
  label: string;
  onClick: () => void;
}) {
  return (
    <button className={active ? "active" : ""} onClick={onClick}>
      <Icon name={icon} />
      <span>{label}</span>
    </button>
  );
}
