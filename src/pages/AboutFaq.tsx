import { useState } from "react";
import { complexes } from "../data/demo";
import { useAppStore } from "../store/AppStore";
import { Icon } from "../components/Icon";
import { Badge, PageHeader } from "../components/ui";

const CONTACT = {
  phone: "+7 7172 24 39 79",
  email: "info@domcontrol.kz",
  address: "г. Астана, пр. Кабанбай батыра, 11, офис управляющей компании",
  hours: "Пн–Сб 08:00–20:00",
  site: "domcontrol.kz",
  instagram: "@domcontrol.kz",
  telegram: "@domcontrol_support",
  emergencies: "+7 7172 24 39 80",
};

const STATS = [
  { value: "4", label: "жилых комплекса" },
  { value: "34", label: "дома под управлением" },
  { value: "5 700", label: "квартир" },
  { value: "11 430", label: "жителей" },
];

const TEAM = [
  { name: "Айдана Сеитова", role: "Руководитель управляющей компании", phone: "+7 701 000 00 02" },
  { name: "Саян Абдрахманов", role: "Управляющий ЖК «Триумф Астаны»", phone: "+7 701 000 00 03" },
  { name: "Карина Темирова", role: "Управляющий ЖК «Бигвилль Поколение»", phone: "+7 702 311 74 08" },
  { name: "Азамат Мухамедов", role: "Управляющий ЖК «Nexpo Classic Style»", phone: "+7 701 900 14 08" },
  { name: "Мадина Сарсенова", role: "Управляющий ЖК «Qasteev»", phone: "+7 705 620 09 77" },
  { name: "Алина Касенова", role: "Диспетчерская служба", phone: "+7 701 000 00 04" },
];

const SERVICES = [
  { icon: "ticket" as const, title: "Приём заявок 24/7", text: "Заявка из приложения сразу попадает диспетчеру, который назначает мастера." },
  { icon: "wallet" as const, title: "Начисления и оплата", text: "Единый счёт за коммунальные услуги, история платежей и задолженностей." },
  { icon: "file" as const, title: "Показания счётчиков", text: "Житель передаёт воду и электричество не выходя из дома, до 25 числа." },
  { icon: "parking" as const, title: "Парковка и пропуска", text: "Своё место, пропуска гостям без звонков охране." },
  { icon: "home" as const, title: "Содержание дома", text: "Уборка, лифты, отопление, текущий ремонт и пожарная безопасность." },
  { icon: "message" as const, title: "Связь с жителями", text: "Объявления, сообщения в УК и ответы на частые вопросы." },
];

export function AboutPage({ onOpenFaq }: { onOpenFaq: () => void }) {
  const { role } = useAppStore();
  return (
    <>
      <PageHeader
        eyebrow="О КОМПАНИИ"
        title="Nova Management"
        description="Управляющая компания жилых комплексов Астаны · Дом, в котором всё работает"
        action="Частые вопросы"
        onAction={onOpenFaq}
      />

      <section className="about-hero card">
        <div>
          <Badge tone="green">Работаем с 2019 года</Badge>
          <h2>Мы делаем жизнь в доме простой и предсказуемой</h2>
          <p>
            Nova Management управляет четырьмя жилыми комплексами столицы. Мы отвечаем за
            содержание домов, коммунальные начисления, текущий ремонт и связь с жителями.
            DomControl — наш рабочий инструмент: в нём жители платят счета, подают заявки и
            получают новости дома, а команда видит весь дом в одном окне.
          </p>
          <div className="about-actions">
            <button className="btn primary" onClick={onOpenFaq}>
              <Icon name="message" /> Частые вопросы
            </button>
            <a className="btn secondary" href={`tel:${CONTACT.phone.replace(/\s/g, "")}`}>
              <Icon name="user" /> Позвонить в офис
            </a>
          </div>
        </div>
        <div className="about-stats">
          {STATS.map((item) => (
            <div key={item.label}>
              <b>{item.value}</b>
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      </section>

      <h2 className="about-section-title">Что мы делаем</h2>
      <div className="about-services">
        {SERVICES.map((service) => (
          <article className="card about-service" key={service.title}>
            <span className="about-service-icon">
              <Icon name={service.icon} size={18} />
            </span>
            <h3>{service.title}</h3>
            <p>{service.text}</p>
          </article>
        ))}
      </div>

      <h2 className="about-section-title">Наши дома</h2>
      <div className="about-complexes">
        {complexes.map((item) => (
          <article className="card about-complex" key={item.id}>
            <div
              className="about-complex-photo"
              style={{
                backgroundImage: item.cover ? `url(${item.cover})` : undefined,
                backgroundPosition: item.coverPosition ?? "center",
              }}
            />
            <div>
              <b>ЖК «{item.name}»</b>
              <span>
                {item.address} · {item.buildings} домов · {item.apartments} квартир
              </span>
            </div>
            <Badge tone={item.status === "active" ? "green" : "orange"}>
              {item.status === "active" ? "Активен" : "На обслуживании"}
            </Badge>
          </article>
        ))}
      </div>

      <h2 className="about-section-title">Как с нами связаться</h2>
      <div className="about-contact-grid">
        <section className="card about-contact">
          <h3>Офис управляющей компании</h3>
          <p>
            {CONTACT.address}
            <br />
            {CONTACT.hours}
          </p>
          <div className="about-contact-links">
            <a href={`tel:${CONTACT.phone.replace(/\s/g, "")}`}>
              <Icon name="message" size={15} /> {CONTACT.phone}
            </a>
            <a href={`mailto:${CONTACT.email}`}>
              <Icon name="file" size={15} /> {CONTACT.email}
            </a>
            <a href={`https://${CONTACT.site}`} target="_blank" rel="noreferrer">
              <Icon name="grid" size={15} /> {CONTACT.site}
            </a>
          </div>
        </section>
        <section className="card about-contact">
          <h3>Диспетчерская</h3>
          <p>
            Аварии в квартире и подъезде — круглосуточно.
            <br />
            В приложении аварию можно оформить заявкой.
          </p>
          <div className="about-contact-links">
            <a href={`tel:${CONTACT.emergencies.replace(/\s/g, "")}`}>
              <Icon name="alert" size={15} /> {CONTACT.emergencies}
            </a>
            <a href={`https://t.me/${CONTACT.telegram.replace("@", "")}`} target="_blank" rel="noreferrer">
              <Icon name="message" size={15} /> Telegram {CONTACT.telegram}
            </a>
            <span>
              <Icon name="user" size={15} /> Instagram {CONTACT.instagram}
            </span>
          </div>
        </section>
      </div>

      <h2 className="about-section-title">Команда</h2>
      <div className="about-team">
        {TEAM.map((person) => (
          <div className="card about-person" key={person.name}>
            <span className="resident-avatar">
              {person.name
                .split(" ")
                .map((part) => part[0])
                .join("")}
            </span>
            <div>
              <b>{person.name}</b>
              <span>{person.role}</span>
              <a href={`tel:${person.phone.replace(/\s/g, "")}`}>{person.phone}</a>
            </div>
          </div>
        ))}
      </div>

      <section className="card about-legal">
        <h3>Реквизиты и юридическая информация</h3>
        <div>
          <p><span>Наименование</span><b>ТОО «Nova Management»</b></p>
          <p><span>БИН</span><b>1905 4000 1234</b></p>
          <p><span>Юридический адрес</span><b>г. Астана, пр. Кабанбай батыра, 11</b></p>
          <p><span>Руководитель</span><b>Айдана Сеитова</b></p>
          <p><span>Лицензия на управление жилым фондом</span><b>№ 0001234 от 12.03.2019</b></p>
        </div>
        <small>
          В демонстрационной версии реквизиты условные. В рабочей версии здесь будут реальные
          данные вашей управляющей компании.
        </small>
        {role === "resident" && (
          <p className="about-note">
            Житель может получить копию договора управления у управляющего ЖК или по адресу офиса.
          </p>
        )}
      </section>
    </>
  );
}

const FAQ_GROUPS: { title: string; items: { q: string; a: string }[] }[] = [
  {
    title: "Оплата и счета",
    items: [
      {
        q: "Где посмотреть, что я уже оплатил?",
        a: "Раздел «История платежей». Там два понятных состояния: «Оплачено» и «Не оплачено». Нажмите на счёт, чтобы увидеть сумму и дату.",
      },
      {
        q: "Как оплатить счёт?",
        a: "Откройте «История платежей», нажмите «Оплатить» у нужного месяца и подтвердите. В рабочей версии здесь подключён банк и карта; в демо деньги не списываются.",
      },
      {
        q: "Почему сумма меняется каждый месяц?",
        a: "Она зависит от показаний воды и электричества, погоды (отопление) и тарифа. Точная сумма за месяц указана в счёте.",
      },
      {
        q: "Что будет, если не оплатить вовремя?",
        a: "Появится задолженность, приложение покажет оранжевую плашку. Оплатить можно в любой момент — долг не «сгорает», но лучше до 20–25 числа.",
      },
    ],
  },
  {
    title: "Показания счётчиков",
    items: [
      {
        q: "Когда передавать показания?",
        a: "До 25 числа каждого месяца. В приложении: «Коммунальные услуги» → «Передать показания».",
      },
      {
        q: "Где взять текущие значения?",
        a: "На самом счётчике: посмотрите чёрные цифры (м³ или кВт·ч) и запишите число до запятой.",
      },
      {
        q: "Что если я не передал показания?",
        a: "Начисление сделают по среднему за последние месяцы. Передайте показания, и следующие счета станут точными.",
      },
    ],
  },
  {
    title: "Заявки и ремонт",
    items: [
      {
        q: "Как оформить заявку?",
        a: "«Создать обращение» → выберите, что случилось (сантехника, электрика, лифт…) → опишите проблему → отправьте. Диспетчер назначит мастера.",
      },
      {
        q: "Сколько ждать мастера?",
        a: "Аварии (протечка, нет электричества) — в тот же день. Обычные заявки — 1–3 рабочих дня. Статус виден в «Мои заявки».",
      },
      {
        q: "Можно ли отменить заявку?",
        a: "Да, напишите в «Сообщения» номер заявки — диспетчер закроет её.",
      },
      {
        q: "Кто отвечает за ремонт в квартире?",
        a: "Стояки, отопление, общая часть — управляющая компания. Ремонт внутри квартиры (краны после счётчика, обои) — собственник. Точнее — в договоре управления.",
      },
    ],
  },
  {
    title: "Парковка и дом",
    items: [
      {
        q: "Как заказать пропуск гостю?",
        a: "«Парковка» → «Пропуск гостю»: имя, номер машины, дата. Пропуск действует один день.",
      },
      {
        q: "Как получить своё парковочное место?",
        a: "Обратитесь к управляющему ЖК с заявлением. Свободные места выдаются по очереди.",
      },
      {
        q: "Как узнать новости дома?",
        a: "Раздел «Объявления»: отключения воды, работы, тарифы, собрания собственников.",
      },
    ],
  },
  {
    title: "Приложение и аккаунт",
    items: [
      {
        q: "Как установить приложение на телефон?",
        a: "Android: меню браузера → «Установить приложение». iPhone: «Поделиться» → «На экран «Домой»».",
      },
      {
        q: "Как сменить тему или язык?",
        a: "«Профиль» → «Настройки». Здесь же можно переключить светлую и тёмную тему и русский/казахский язык.",
      },
      {
        q: "Забыл пароль — что делать?",
        a: "Кнопка «Забыли пароль?» на экране входа. В рабочей версии придёт письмо, в демо используйте данные из карточки аккаунта.",
      },
      {
        q: "Кто видит мои данные?",
        a: "Только сотрудники вашей управляющей компании и вы. Работа с персональными данными описана в политике конфиденциальности.",
      },
    ],
  },
];

export function FaqPage({ onBack }: { onBack: () => void }) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("Все");
  const groups = ["Все", ...FAQ_GROUPS.map((item) => item.title)];
  const visible = FAQ_GROUPS.map((item) => ({
    ...item,
    items: item.items.filter(
      (entry) =>
        `${entry.q}${entry.a}`.toLowerCase().includes(query.toLowerCase()) &&
        (group === "Все" || group === item.title),
    ),
  })).filter((item) => item.items.length > 0);

  return (
    <>
      <button className="back" onClick={onBack}>
        ← На главную
      </button>
      <PageHeader
        eyebrow="ПОМОЩЬ"
        title="Частые вопросы"
        description="Коротко о том, как всё устроено: оплата, заявки, счётчики, парковка и приложение"
      />

      <section className="faq-search card">
        <div className="table-search">
          <Icon name="search" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Найдите ответ — например «оплатить» или «показания»"
          />
        </div>
        <div className="resident-segmented">
          {groups.map((item) => (
            <button key={item} className={group === item ? "active" : ""} onClick={() => setGroup(item)}>
              {item}
            </button>
          ))}
        </div>
      </section>

      {visible.length === 0 && (
        <section className="card resident-panel">
          <div className="resident-empty-block">
            <Icon name="search" size={22} />
            <b>Ничего не нашлось</b>
            <span>Попробуйте другой запрос или напишите в «Сообщения» — ответим.</span>
          </div>
        </section>
      )}

      {visible.map((section) => (
        <section className="card faq-section" key={section.title}>
          <h3>{section.title}</h3>
          {section.items.map((entry) => (
            <details key={entry.q}>
              <summary>{entry.q}</summary>
              <p>{entry.a}</p>
            </details>
          ))}
        </section>
      ))}

      <section className="card about-contact">
        <h3>Не нашли ответ?</h3>
        <p>
          Позвоните в диспетчерскую {CONTACT.emergencies} или напишите в приложении —
          раздел «Сообщения».
        </p>
        <div className="about-contact-links">
          <a href={`tel:${CONTACT.phone.replace(/\s/g, "")}`}>
            <Icon name="message" size={15} /> Офис: {CONTACT.phone}
          </a>
          <a href={`mailto:${CONTACT.email}`}>
            <Icon name="file" size={15} /> {CONTACT.email}
          </a>
        </div>
      </section>
    </>
  );
}
