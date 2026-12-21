import { complexes, employees, payments } from "../data/demo";
import { roleNames } from "../localization/i18n";
import { useAppStore } from "../store/AppStore";
import type { Role } from "../types";
import { Icon, type IconName } from "../components/Icon";
import { KpiCard, PageHeader, StatusBadge } from "../components/ui";

const money = (value: number) => `${Math.round(value).toLocaleString("ru-RU")} ₸`;

interface Config {
  eyebrow: [string, string];
  title: [string, string];
  description: [string, string];
  kpis: [string, string, IconName, string][];
}

const configs: Record<Role, Config> = {
  superadmin: {
    eyebrow: ["УПРАВЛЕНИЕ ПЛАТФОРМОЙ", "ПЛАТФОРМАНЫ БАСҚАРУ"],
    title: ["Состояние DomControl", "DomControl күйі"],
    description: [
      "Глобальная статистика и состояние сервисов",
      "Жаһандық статистика және қызметтер күйі",
    ],
    kpis: [
      ["Управляющих компаний", "24", "building", "blue"],
      ["Жилых комплексов", "86", "home", "green"],
      ["Пользователей", "38 420", "users", "purple"],
      ["Активных заявок", "1 284", "ticket", "orange"],
    ],
  },
  director: {
    eyebrow: ["NOVA MANAGEMENT", "NOVA MANAGEMENT"],
    title: ["Обзор компании", "Компанияға шолу"],
    description: [
      "Результаты работы всех жилых комплексов",
      "Барлық тұрғын үй кешендерінің жұмыс нәтижелері",
    ],
    kpis: [
      ["Активные заявки", "248", "ticket", "blue"],
      ["Выполнено в срок", "91,8%", "check", "green"],
      ["Собираемость", "88,7%", "wallet", "purple"],
      ["Задолженность", "18,4 млн ₸", "alert", "orange"],
    ],
  },
  manager: {
    eyebrow: ["ЖК «ТРИУМФ АСТАНЫ»", "«ТРИУМФ АСТАНЫ» ТҮК"],
    title: ["Панель управляющего", "Басқарушы панелі"],
    description: [
      "Инфраструктура, жители и текущие работы",
      "Инфрақұрылым, тұрғындар және ағымдағы жұмыстар",
    ],
    kpis: [
      ["Квартир", "1 248", "home", "blue"],
      ["Жителей", "2 936", "users", "green"],
      ["Открытых заявок", "64", "ticket", "purple"],
      ["Просрочено", "7", "alert", "orange"],
    ],
  },
  dispatcher: {
    eyebrow: ["ОПЕРАЦИОННЫЙ ЦЕНТР", "ОПЕРАЦИЯЛЫҚ ОРТАЛЫҚ"],
    title: ["Рабочий стол диспетчера", "Диспетчердің жұмыс үстелі"],
    description: [
      "Обращения, требующие внимания прямо сейчас",
      "Дәл қазір назар аударуды қажет ететін өтінімдер",
    ],
    kpis: [
      ["Новые", "18", "plus", "blue"],
      ["Срочные", "7", "alert", "orange"],
      ["Без исполнителя", "12", "users", "purple"],
      ["Просроченные", "9", "clock", "orange"],
    ],
  },
  accountant: {
    eyebrow: ["ФИНАНСОВЫЙ КОНТУР", "ҚАРЖЫЛЫҚ КОНТУР"],
    title: ["Рабочий стол бухгалтера", "Бухгалтердің жұмыс үстелі"],
    description: [
      "Начисления, оплаты и платёжная дисциплина",
      "Есептеулер, төлемдер және төлем тәртібі",
    ],
    kpis: [
      ["Начислено", "298,4 млн ₸", "file", "blue"],
      ["Оплачено", "264,7 млн ₸", "check", "green"],
      ["Задолженность", "33,7 млн ₸", "alert", "orange"],
      ["Переплата", "4,2 млн ₸", "wallet", "purple"],
    ],
  },
  technician: {
    eyebrow: ["МОЯ СМЕНА · ДО 20:00", "МЕНІҢ АУЫСЫМ · 20:00 ДЕЙІН"],
    title: ["Мои задания", "Менің тапсырмаларым"],
    description: [
      "Данияр Нуртаев · сантехник · Триумф Астаны",
      "Данияр Нұртаев · сантехник · Триумф Астаны",
    ],
    kpis: [
      ["Назначено", "6", "ticket", "blue"],
      ["В работе", "2", "clock", "purple"],
      ["Срочные", "1", "alert", "orange"],
      ["Выполнено сегодня", "4", "check", "green"],
    ],
  },
  resident: {
    eyebrow: ["ЖК «ТРИУМФ АСТАНЫ» · КВ. 24-115", "«ТРИУМФ АСТАНЫ» ТҮК · 24-115 ПӘТЕР"],
    title: ["Добрый день, Айгерим", "Қайырлы күн, Айгерім"],
    description: [
      "пр. Кабанбай батыра, 11 · подъезд 3",
      "Қабанбай батыр даңғылы, 11 · 3-кіреберіс",
    ],
    kpis: [
      ["К оплате", "42 650 ₸", "wallet", "orange"],
      ["Активные заявки", "1", "ticket", "blue"],
      ["Последний платёж", "39 840 ₸", "check", "green"],
      ["Парковочное место", "A-18", "parking", "purple"],
    ],
  },
};

export function RoleDashboard({
  onNavigate,
  onOpenRequest,
}: {
  onNavigate: (page: string) => void;
  onOpenRequest: (id: string) => void;
}) {
  const { role, language, requests, user, bills, madePayments, parkingSpaces, directory } =
    useAppStore();
  const config = configs[role];
  const l = language === "RU" ? 0 : 1;
  const visibleRequests =
    role === "technician"
      ? requests.filter((item) => item.assigneeId === user?.id)
      : role === "resident"
        ? requests.filter((item) => item.residentId === user?.id)
        : role === "manager"
          ? requests.filter((item) => item.complexId === (user?.complexId ?? "comfort"))
          : requests;
  const activeStatuses: string[] = ["new", "accepted", "assigned", "inProgress", "waitingMaterials"];
  const activeRequests = visibleRequests.filter((item) => activeStatuses.includes(item.status));
  const doneRequests = visibleRequests.filter(
    (item) => item.status === "completed" || item.status === "closed",
  );
  const charged = bills.reduce((sum, bill) => sum + bill.amount, 0);
  const paid = bills.filter((bill) => bill.paid).reduce((sum, bill) => sum + bill.amount, 0);
  const debt = bills.filter((bill) => !bill.paid).reduce((sum, bill) => sum + bill.amount, 0);
  const collection = charged > 0 ? Math.round((paid / charged) * 100) : 0;
  const myComplex = complexes.find((item) => item.id === user?.complexId) ?? complexes[0];
  const myParking = parkingSpaces.find((space) => space.apartment === user?.apartment)?.number;

  const kpiByRole: Record<Role, typeof config.kpis> = {
    superadmin: [
      ["Управляющих компаний", "1", "building", "blue"],
      ["Жилых комплексов", String(complexes.length), "home", "green"],
      ["Пользователей", String(directory.length || 7), "users", "purple"],
      ["Активных заявок", String(activeRequests.length), "ticket", "orange"],
    ],
    director: [
      ["Активные заявки", String(activeRequests.length), "ticket", "blue"],
      ["Выполнено", String(doneRequests.length), "check", "green"],
      ["Собираемость", `${collection}%`, "wallet", "purple"],
      ["Задолженность", money(debt), "alert", "orange"],
    ],
    manager: [
      ["Квартир", myComplex?.apartments.toLocaleString("ru-RU") ?? "—", "home", "blue"],
      ["Жителей", myComplex?.residents.toLocaleString("ru-RU") ?? "—", "users", "green"],
      ["Открытых заявок", String(activeRequests.length), "ticket", "purple"],
      [
        "Просрочено",
        String(activeRequests.filter((item) => item.priority === "critical").length),
        "alert",
        "orange",
      ],
    ],
    dispatcher: [
      ["Новые", String(visibleRequests.filter((item) => item.status === "new").length), "plus", "blue"],
      [
        "Срочные",
        String(visibleRequests.filter((item) => item.priority === "critical").length),
        "alert",
        "orange",
      ],
      [
        "Без исполнителя",
        String(visibleRequests.filter((item) => !item.assigneeId).length),
        "users",
        "purple",
      ],
      ["В работе", String(activeRequests.length), "clock", "orange"],
    ],
    accountant: [
      ["Начислено", money(charged), "file", "blue"],
      ["Оплачено", money(paid), "check", "green"],
      ["Задолженность", money(debt), "alert", "orange"],
      ["Платежей", String(madePayments.length || 2), "wallet", "purple"],
    ],
    technician: [
      ["Назначено", String(visibleRequests.length), "ticket", "blue"],
      [
        "В работе",
        String(visibleRequests.filter((item) => ["accepted", "assigned", "inProgress"].includes(item.status)).length),
        "clock",
        "purple",
      ],
      [
        "Срочные",
        String(visibleRequests.filter((item) => item.priority === "critical" || item.priority === "high").length),
        "alert",
        "orange",
      ],
      ["Выполнено", String(doneRequests.length), "check", "green"],
    ],
    resident: [
      ["К оплате", money(debt), "wallet", "orange"],
      ["Активные заявки", String(activeRequests.length), "ticket", "blue"],
      [
        "Последний платёж",
        money(madePayments[0]?.amount ?? paid),
        "check",
        "green",
      ],
      ["Парковочное место", myParking ?? "—", "parking", "purple"],
    ],
  };
  const kpiValues = kpiByRole[role] ?? config.kpis;
  return (
    <>
      <PageHeader
        eyebrow={config.eyebrow[l]}
        title={config.title[l]}
        description={`${config.description[l]} · ${roleNames[language][role]}`}
        action={
          role === "resident"
            ? language === "RU"
              ? "Создать обращение"
              : "Өтінім жасау"
            : role === "dispatcher"
              ? language === "RU"
                ? "Новая заявка"
                : "Жаңа өтінім"
              : undefined
        }
        onAction={() => onNavigate("create-request")}
      />
      <section className="kpi-grid">
        {kpiValues.map(([label, value, icon, tone]) => (
          <KpiCard
            key={label}
            label={language === "RU" ? label : localizeMetric(label)}
            value={value}
            change=""
            icon={icon}
            tone={tone}
          />
        ))}
      </section>
      {role === "superadmin" ? (
        <SuperadminContent onNavigate={onNavigate} />
      ) : role === "director" ? (
        <DirectorContent onNavigate={onNavigate} />
      ) : role === "accountant" ? (
        <AccountantContent />
      ) : role === "resident" ? (
        <ResidentContent
          onNavigate={onNavigate}
          requests={visibleRequests}
          onOpen={onOpenRequest}
        />
      ) : (
        <OperationsContent
          role={role}
          requests={visibleRequests}
          onNavigate={onNavigate}
          onOpen={onOpenRequest}
        />
      )}
    </>
  );
}

function OperationsContent({
  role,
  requests,
  onNavigate,
  onOpen,
}: {
  role: Role;
  requests: ReturnType<typeof useAppStore>["requests"];
  onNavigate: (page: string) => void;
  onOpen: (id: string) => void;
}) {
  return (
    <div className="role-dashboard-grid">
      <section className="card role-main-panel">
        <div className="card-head">
          <div>
            <h3>
              {role === "technician"
                ? "Назначенные задания"
                : role === "manager"
                  ? "Состояние инфраструктуры"
                  : "Последние обращения"}
            </h3>
            <p>Обновлено только что</p>
          </div>
          <button className="text-button" onClick={() => onNavigate("requests")}>
            Все записи <Icon name="chevron" size={14} />
          </button>
        </div>
        <div className="ops-list">
          {requests.slice(0, 5).map((item) => (
            <button key={item.id} onClick={() => onOpen(item.id)}>
              <PriorityMark priority={item.priority} />
              <div>
                <b>
                  {item.id} · {item.category}
                </b>
                <span>{item.title}</span>
              </div>
              <div>
                <b>
                  {item.address}, кв. {item.apartment}
                </b>
                <span>{item.dueAt}</span>
              </div>
              <StatusBadge status={item.status} />
              <Icon name="chevron" size={15} />
            </button>
          ))}
        </div>
      </section>
      <aside className="card attention-panel">
        <div className="card-head">
          <div>
            <h3>{role === "manager" ? "Инфраструктура" : "Требует внимания"}</h3>
            <p>Контрольные показатели</p>
          </div>
        </div>
        {[
          "Лифтовое оборудование",
          "Пожарные системы",
          "Сроки выполнения",
          "Загрузка сотрудников",
        ].map((label, index) => (
          <div className="attention-row" key={label}>
            <span>
              <i className={index === 2 ? "warn" : ""} />
              {label}
            </span>
            <b>{[98, 100, 87, 74][index]}%</b>
            <div>
              <i style={{ width: `${[98, 100, 87, 74][index]}%` }} />
            </div>
          </div>
        ))}
      </aside>
    </div>
  );
}

function SuperadminContent({ onNavigate }: { onNavigate: (page: string) => void }) {
  return (
    <div className="role-dashboard-grid">
      <section className="card role-main-panel">
        <div className="card-head">
          <div>
            <h3>Использование платформы</h3>
            <p>Активные пользователи за 30 дней</p>
          </div>
        </div>
        <PlatformChart />
      </section>
      <aside className="card attention-panel">
        <div className="card-head">
          <div>
            <h3>Состояние сервисов</h3>
            <p>Мониторинг инфраструктуры</p>
          </div>
        </div>
        {["API и авторизация", "База данных", "Уведомления", "Хранилище файлов"].map((item) => (
          <div className="service-row" key={item}>
            <span>
              <i />
              {item}
            </span>
            <b>Работает</b>
          </div>
        ))}
      </aside>
      <section className="card system-events">
        <div className="card-head">
          <div>
            <h3>Последние системные события</h3>
            <p>Действия администраторов и компаний</p>
          </div>
          <button className="text-button" onClick={() => onNavigate("audit")}>
            Открыть журнал
          </button>
        </div>
        {[
          "Создана управляющая компания «Capital Service»",
          "Обновлены права роли «Диспетчер»",
          "Импортировано 384 лицевых счёта",
          "Добавлен ЖК «Avenue 5»",
        ].map((item, index) => (
          <div className="event-row" key={item}>
            <div className="event-icon">
              <Icon name={index === 1 ? "key" : "building"} size={15} />
            </div>
            <span>
              <b>{item}</b>
              <small>{index + 1} ч назад · Системный администратор</small>
            </span>
          </div>
        ))}
      </section>
    </div>
  );
}

function DirectorContent({ onNavigate }: { onNavigate: (page: string) => void }) {
  const { requests } = useAppStore();
  const rows = complexes.map((item) => {
    const list = requests.filter((request) => request.complexId === item.id);
    const done = list.filter(
      (request) => request.status === "completed" || request.status === "closed",
    ).length;
    return {
      item,
      count: list.length,
      onTime: list.length ? Math.round((done / list.length) * 100) : 0,
    };
  });
  return (
    <div className="role-dashboard-grid">
      <section className="card role-main-panel">
        <div className="card-head">
          <div>
            <h3>Сравнение жилых комплексов</h3>
            <p>Ключевые показатели по текущим данным</p>
          </div>
          <button className="text-button" onClick={() => onNavigate("complexes")}>
            Все ЖК
          </button>
        </div>
        <div className="comparison-table">
          <div className="comparison-head">
            <span>Жилой комплекс</span>
            <span>Заявки</span>
            <span>Выполнено</span>
            <span>Оплаты</span>
          </div>
          {rows.map(({ item, count, onTime }) => (
            <button key={item.id} onClick={() => onNavigate(`complex:${item.id}`)}>
              <span>
                <i style={{ background: item.color }} />
                <b>{item.name}</b>
                <small>{item.apartments} квартир</small>
              </span>
              <b>{count}</b>
              <b>{onTime}%</b>
              <b>{item.paymentRate}%</b>
            </button>
          ))}
        </div>
      </section>
      <aside className="card attention-panel">
        <div className="card-head">
          <div>
            <h3>Эффективность команды</h3>
            <p>{employees.length} сотрудников на смене</p>
          </div>
        </div>
        {employees.map((employee, index) => (
          <div className="employee-score" key={employee.id}>
            <div className="avatar">
              {employee.name
                .split(" ")
                .map((part) => part[0])
                .join("")}
            </div>
            <span>
              <b>{employee.name}</b>
              <small>
                {employee.position} · {employee.activeTasks} задач
              </small>
            </span>
            <strong>{[96, 92, 89, 87][index]}%</strong>
          </div>
        ))}
      </aside>
    </div>
  );
}

function AccountantContent() {
  const { madePayments } = useAppStore();
  const list = madePayments.length > 0 ? madePayments : payments;
  return (
    <div className="role-dashboard-grid">
      <section className="card role-main-panel">
        <div className="card-head">
          <div>
            <h3>Последние финансовые операции</h3>
            <p>Все жилые комплексы</p>
          </div>
        </div>
        <div className="finance-compact">
          {list.map((item) => (
            <div key={item.id}>
              <span>
                <b>{item.id}</b>
                <small>
                  {item.resident} · кв. {item.apartmentId}
                </small>
              </span>
              <span>{item.date}</span>
              <strong>{item.amount.toLocaleString("ru-RU")} ₸</strong>
              <em className={item.status}>
                {item.status === "paid"
                  ? "Оплачено"
                  : item.status === "partial"
                    ? "Частично"
                    : "Просрочено"}
              </em>
            </div>
          ))}
        </div>
      </section>
      <aside className="card attention-panel">
        <div className="card-head">
          <div>
            <h3>Собираемость по ЖК</h3>
            <p>Февраль 2025</p>
          </div>
        </div>
        {complexes.map((item) => (
          <div className="attention-row" key={item.id}>
            <span>{item.name}</span>
            <b>{item.paymentRate}%</b>
            <div>
              <i style={{ width: `${item.paymentRate}%` }} />
            </div>
          </div>
        ))}
      </aside>
    </div>
  );
}

function ResidentContent({
  onNavigate,
  requests,
  onOpen,
}: {
  onNavigate: (page: string) => void;
  requests: ReturnType<typeof useAppStore>["requests"];
  onOpen: (id: string) => void;
}) {
  return (
    <div className="resident-dashboard">
      <section className="resident-balance card">
        <div>
          <small>К ОПЛАТЕ ДО 20 ФЕВРАЛЯ</small>
          <strong>42 650 ₸</strong>
          <span>Коммунальные услуги · февраль</span>
        </div>
        <button className="btn primary" onClick={() => onNavigate("utilities")}>
          Оплатить
        </button>
      </section>
      <section className="resident-actions">
        {[
          ["create-request", "plus", "Создать обращение"],
          ["utilities", "bolt", "Передать показания"],
          ["parking", "parking", "Заказать пропуск"],
          ["messages", "message", "Написать в УК"],
        ].map(([page, icon, label]) => (
          <button className="card" key={page} onClick={() => onNavigate(page)}>
            <i>
              <Icon name={icon as IconName} />
            </i>
            <b>{label}</b>
            <span>
              Перейти <Icon name="chevron" size={12} />
            </span>
          </button>
        ))}
      </section>
      <section className="card role-main-panel">
        <div className="card-head">
          <div>
            <h3>Мои активные заявки</h3>
            <p>Статус обращений в реальном времени</p>
          </div>
        </div>
        <div className="ops-list">
          {requests.map((item) => (
            <button key={item.id} onClick={() => onOpen(item.id)}>
              <PriorityMark priority={item.priority} />
              <div>
                <b>
                  {item.id} · {item.category}
                </b>
                <span>{item.title}</span>
              </div>
              <div>
                <b>{item.dueAt}</b>
                <span>{item.assigneeName || "Назначается"}</span>
              </div>
              <StatusBadge status={item.status} />
              <Icon name="chevron" size={15} />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

function PriorityMark({ priority }: { priority: string }) {
  return <i className={`priority-mark ${priority}`} />;
}
function PlatformChart() {
  return (
    <div className="platform-chart">
      {[42, 58, 51, 68, 74, 71, 86, 92, 88, 103, 114, 126].map((height, index) => (
        <div key={index}>
          <i style={{ height: `${height}px` }} />
          <span>{index + 1}</span>
        </div>
      ))}
    </div>
  );
}
function localizeMetric(label: string) {
  return (
    (
      {
        "Активные заявки": "Белсенді өтінімдер",
        "Выполнено в срок": "Уақытында орындалды",
        Задолженность: "Берешек",
        Пользователей: "Пайдаланушылар",
        Жителей: "Тұрғындар",
        Новые: "Жаңа",
        Срочные: "Шұғыл",
        "К оплате": "Төлеуге",
      } as Record<string, string>
    )[label] || label
  );
}
