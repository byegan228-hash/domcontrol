import { useMemo, useState } from "react";
import { complexes } from "../data/demo";
import { useAppStore } from "../store/AppStore";
import type { RequestPriority, ServiceRequest } from "../types";
import { Icon } from "../components/Icon";
import { Badge, exportCurrentPage } from "../components/ui";
import { ResidentModal } from "./ResidentHome";

type CategoryIcon =
  | "bolt"
  | "home"
  | "parking"
  | "ticket"
  | "alert"
  | "check"
  | "message"
  | "wallet";

const CATEGORIES: { name: string; icon: CategoryIcon; hint: string }[] = [
  { name: "Сантехника", icon: "bolt", hint: "Кран, труба, унитаз, вода" },
  { name: "Электрика", icon: "bolt", hint: "Свет, розетка, щиток" },
  { name: "Отопление", icon: "home", hint: "Батареи, стояк, тепло" },
  { name: "Лифт", icon: "home", hint: "Не работает или шумит" },
  { name: "Двери и домофон", icon: "home", hint: "Входная дверь, замок" },
  { name: "Уборка и двор", icon: "check", hint: "Мусор, снег, подъезд" },
  { name: "Парковка", icon: "parking", hint: "Место, шлагбаум, машина" },
  { name: "Другое", icon: "alert", hint: "Опишите своими словами" },
];

function simpleStatus(status: string) {
  if (status === "new" || status === "accepted" || status === "assigned")
    return { label: "Принята", step: 1, tone: "blue" };
  if (status === "inProgress" || status === "waitingMaterials")
    return { label: "В работе", step: 2, tone: "purple" };
  if (status === "completed" || status === "closed")
    return { label: "Выполнена", step: 3, tone: "green" };
  return { label: "Отклонена", step: 0, tone: "red" };
}

/** «Мои заявки» для жителя: понятный список без служебных колонок. */
export function ResidentRequests({
  onCreate,
  onOpen,
}: {
  onCreate: () => void;
  onOpen?: (id: string) => void;
}) {
  const { requests, user } = useAppStore();
  const [tab, setTab] = useState<"active" | "done">("active");
  const mine = requests.filter((item) => item.residentId === user?.id);
  const active = mine.filter((item) => simpleStatus(item.status).step < 3);
  const done = mine.filter((item) => simpleStatus(item.status).step >= 3);
  const list = tab === "active" ? active : done;

  return (
    <div className="resident-simple">
      <header className="resident-hero">
        <div>
          <span className="resident-hero-eyebrow">ЗАЯВКИ</span>
          <h1>Мои заявки</h1>
          <p>Сломалось в квартире или в доме — сообщите нам, мастер придёт.</p>
        </div>
        <div className="resident-hero-actions">
          <button className="btn secondary" onClick={() => exportCurrentPage("Мои заявки")}>
            <Icon name="download" /> Экспорт
          </button>
          <button className="btn primary" onClick={onCreate}>
            <Icon name="plus" /> Создать заявку
          </button>
        </div>
      </header>

      <section className="resident-stat-row">
        <div className="resident-stat">
          <b>{active.length}</b>
          <span>в работе</span>
        </div>
        <div className="resident-stat">
          <b>{done.length}</b>
          <span>выполнено</span>
        </div>
        <div className="resident-stat">
          <b>{mine.length}</b>
          <span>всего заявок</span>
        </div>
      </section>

      <div className="resident-segmented">
        <button className={tab === "active" ? "active" : ""} onClick={() => setTab("active")}>
          В работе <span>{active.length}</span>
        </button>
        <button className={tab === "done" ? "active" : ""} onClick={() => setTab("done")}>
          Выполненные <span>{done.length}</span>
        </button>
      </div>

      <section className="card resident-panel">
        {list.length === 0 && (
          <div className="resident-empty-block">
            <Icon name="check" size={24} />
            <b>{tab === "active" ? "Активных заявок нет" : "Выполненных пока нет"}</b>
            <span>
              {tab === "active"
                ? "Если что-то сломается — нажмите «Создать заявку»."
                : "Здесь появятся заявки, которые мы уже выполнили."}
            </span>
          </div>
        )}
        {list.map((request) => {
          const status = simpleStatus(request.status);
          return (
            <div
              className={`resident-request-item tall${onOpen ? " clickable" : ""}`}
              key={request.id}
              onClick={onOpen ? () => onOpen(request.id) : undefined}
            >
              <div>
                <b>{request.title}</b>
                <span>
                  {request.category} · {request.createdAt}
                </span>
                <div className="resident-steps">
                  {["Принята", "В работе", "Выполнена"].map((label, index) => (
                    <span
                      key={label}
                      className={`resident-step ${status.step > index ? "done" : ""}`}
                    >
                      {label}
                    </span>
                  ))}
                </div>
              </div>
              <Badge tone={status.tone}>{status.label}</Badge>
            </div>
          );
        })}
      </section>
    </div>
  );
}

/** Создание заявки — один экран, минимум полей. */
export function ResidentCreateRequest({
  onDone,
  onCancel,
}: {
  onDone: (request: ServiceRequest) => void;
  onCancel: () => void;
}) {
  const { addRequest, user } = useAppStore();
  const [category, setCategory] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [apartment, setApartment] = useState(user?.apartment ?? "");
  const [priority, setPriority] = useState<RequestPriority>("medium");
  const [photos, setPhotos] = useState<string[]>([]);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoError, setGeoError] = useState("");
  const [error, setError] = useState("");
  const complex = complexes.find((item) => item.id === user?.complexId);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!category) return setError("Выберите, что случилось");
    if (title.trim().length < 3) return setError("Напишите коротко тему — например «Течёт кран»");
    if (!apartment.trim()) return setError("Укажите номер квартиры");
    setError("");
    const created = addRequest({
      createdAt: new Date().toLocaleString("ru-RU"),
      category,
      title: title.trim(),
      description: description.trim() || title.trim(),
      complexId: user?.complexId ?? "comfort",
      address: complex?.address ?? "",
      apartment: apartment.trim(),
      residentId: user?.id ?? "res-1",
      residentName: `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim() || "Житель",
      residentPhone: user?.phone ?? "",
      priority,
      status: "new",
      dueAt: "Сегодня",
      photos,
    });
    onDone(created);
  };

  return (
    <div className="resident-simple">
      <button className="back" onClick={onCancel}>
        ← Назад к заявкам
      </button>
      <header className="resident-hero">
        <div>
          <span className="resident-hero-eyebrow">НОВАЯ ЗАЯВКА</span>
          <h1>Что случилось?</h1>
          <p>Выберите проблему и опишите в двух словах — этого достаточно.</p>
        </div>
      </header>

      <form className="card resident-form-card" onSubmit={submit}>
        {error && (
          <div className="form-error">
            <Icon name="alert" size={15} />
            {error}
          </div>
        )}

        <label className="resident-step-label">
          <span>1</span> Что случилось?
        </label>
        <div className="resident-category-grid">
          {CATEGORIES.map((item) => (
            <button
              type="button"
              key={item.name}
              className={category === item.name ? "active" : ""}
              onClick={() => setCategory(item.name)}
            >
              <Icon name={item.icon} size={18} />
              <b>{item.name}</b>
              <small>{item.hint}</small>
            </button>
          ))}
        </div>

        <label className="resident-step-label">
          <span>2</span> Описание
        </label>
        <input
          className="resident-input"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Например: течёт кран на кухне"
        />
        <textarea
          className="resident-textarea"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Если нужно, добавьте детали: где, когда началось, когда дома мастера ждать"
        />

        <label className="resident-step-label">
          <span>3</span> Куда прийти мастеру
        </label>
        <div className="resident-two-col">
          <label className="resident-field">
            Жилой комплекс
            <input value={complex?.name ?? "—"} readOnly />
          </label>
          <label className="resident-field">
            Квартира
            <input value={apartment} onChange={(event) => setApartment(event.target.value)} />
          </label>
        </div>

        <label className="resident-step-label">
          <span>4</span> Насколько срочно?
        </label>
        <div className="resident-segmented small">
          {(
            [
              ["low", "Не срочно"],
              ["medium", "Обычная"],
              ["high", "Срочно"],
            ] as [RequestPriority, string][]
          ).map(([value, label]) => (
            <button
              type="button"
              key={value}
              className={priority === value ? "active" : ""}
              onClick={() => setPriority(value)}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="resident-step-label">
          <span>5</span> Фото и место (по желанию)
        </label>
        <div className="resident-attach">
          <label className="resident-attach-btn">
            <input
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(event) => {
                const files = Array.from(event.target.files ?? []).slice(0, 5 - photos.length);
                files.forEach((file) => {
                  if (file.size > 3 * 1024 * 1024) return;
                  const reader = new FileReader();
                  reader.onload = () =>
                    setPhotos((current) =>
                      current.length >= 5 ? current : [...current, String(reader.result)],
                    );
                  reader.readAsDataURL(file);
                });
              }}
            />
            <Icon name="plus" size={16} /> Добавить фото ({photos.length}/5)
          </label>
          <button
            type="button"
            className="resident-attach-btn"
            onClick={() => {
              if (!("geolocation" in navigator)) {
                setGeoError("Браузер не поддерживает геолокацию");
                return;
              }
              navigator.geolocation.getCurrentPosition(
                (position) =>
                  setCoords({
                    lat: Number(position.coords.latitude.toFixed(5)),
                    lng: Number(position.coords.longitude.toFixed(5)),
                  }),
                () => setGeoError("Не удалось определить место — можно не указывать"),
                { timeout: 8000 },
              );
            }}
          >
            <Icon name="place" size={16} />
            {coords ? `Место: ${coords.lat}, ${coords.lng}` : "Отметить место"}
          </button>
        </div>
        {geoError && <p className="resident-hint">{geoError}</p>}
        {photos.length > 0 && (
          <div className="resident-photo-row">
            {photos.map((photo, index) => (
              <div key={index} className="resident-photo">
                <img src={photo} alt="Фото заявки" />
                <button
                  type="button"
                  onClick={() => setPhotos(photos.filter((_, i) => i !== index))}
                  aria-label="Удалить фото"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="resident-form-actions">
          <button type="button" className="btn secondary" onClick={onCancel}>
            Отмена
          </button>
          <button className="btn primary">
            <Icon name="check" /> Отправить заявку
          </button>
        </div>
        <p className="resident-hint">
          Нажимая «Отправить», вы передаёте заявку диспетчеру. Он её примет и назначит мастера —
          статус будет виден в «Мои заявки».
        </p>
      </form>
    </div>
  );
}

interface Announcement {
  title: string;
  text: string;
  date: string;
  type: "water" | "work" | "money" | "meeting";
}

const ANNOUNCEMENTS: Announcement[] = [
  {
    title: "Отключение горячей воды 15 февраля",
    text: "С 10:00 до 14:00 в 3 и 4 подъездах. Холодная вода останется.",
    date: "11.02",
    type: "water",
  },
  {
    title: "Обслуживание лифта в секции 3",
    text: "Завтра с 9:00 до 12:00 лифт будет остановлен. Пользуйтесь секцией 2.",
    date: "10.02",
    type: "work",
  },
  {
    title: "Новые тарифы с 1 марта",
    text: "Содержание жилья: 128 ₸/м². Подробности — у управляющего.",
    date: "08.02",
    type: "money",
  },
  {
    title: "Собрание собственников 20 февраля",
    text: "Во дворе в 19:00. Выберем ремонт подъездов и бюджет на год.",
    date: "07.02",
    type: "meeting",
  },
  {
    title: "Субботник во дворе",
    text: "22 марта в 10:00. Приходите с детьми — будут чай и игры.",
    date: "24.02",
    type: "work",
  },
];

const ANNOUNCEMENT_STYLE: Record<
  Announcement["type"],
  { label: string; tone: string; icon: CategoryIcon }
> = {
  water: { label: "Отключение", tone: "blue", icon: "bolt" },
  work: { label: "Работы", tone: "orange", icon: "home" },
  money: { label: "Оплата", tone: "purple", icon: "wallet" },
  meeting: { label: "Собрание", tone: "green", icon: "message" },
};

/** Объявления для жителя: только то, что касается дома, без таблиц. */
export function ResidentAnnouncements() {
  const { notifications, markNotification, user, announcements } = useAppStore();
  const complex = complexes.find((item) => item.id === user?.complexId);
  const [filter, setFilter] = useState<"all" | Announcement["type"]>("all");
  const source: Announcement[] =
    announcements.length > 0
      ? announcements.map((item) => {
          const date = new Date(item.date);
          return {
            title: item.title,
            text: item.text,
            date: Number.isNaN(date.getTime())
              ? item.date
              : date.toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit" }),
            type: item.kind,
          };
        })
      : ANNOUNCEMENTS;
  const list = filter === "all" ? source : source.filter((a) => a.type === filter);

  return (
    <div className="resident-simple">
      <header className="resident-hero">
        <div>
          <span className="resident-hero-eyebrow">ОБЪЯВЛЕНИЯ</span>
          <h1>Новости дома</h1>
          <p>{complex ? `ЖК «${complex.name}» · кв. ${user?.apartment}` : "Ваш дом"}</p>
        </div>
        <button className="btn secondary" onClick={() => markNotification()}>
          <Icon name="check" /> Прочитать всё
        </button>
      </header>

      <div className="resident-segmented">
        <button className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>
          Все
        </button>
        <button className={filter === "water" ? "active" : ""} onClick={() => setFilter("water")}>
          Отключения
        </button>
        <button className={filter === "work" ? "active" : ""} onClick={() => setFilter("work")}>
          Работы
        </button>
        <button className={filter === "money" ? "active" : ""} onClick={() => setFilter("money")}>
          Оплата
        </button>
        <button
          className={filter === "meeting" ? "active" : ""}
          onClick={() => setFilter("meeting")}
        >
          Собрания
        </button>
      </div>

      <div className="resident-announce-list">
        {list.map((item) => {
          const style = ANNOUNCEMENT_STYLE[item.type];
          return (
            <article className="card resident-announce" key={item.title}>
              <span className={`resident-announce-icon ${style.tone}`}>
                <Icon name={style.icon} size={16} />
              </span>
              <div>
                <div className="resident-announce-head">
                  <b>{item.title}</b>
                  <time>{item.date}</time>
                </div>
                <p>{item.text}</p>
              </div>
              <Badge tone={style.tone}>{style.label}</Badge>
            </article>
          );
        })}
      </div>

      <section className="card resident-panel">
        <div className="card-head">
          <div>
            <h3>Уведомления</h3>
            <p>Короткие сообщения от управляющей компании</p>
          </div>
        </div>
        {notifications.slice(0, 4).map((item) => (
          <div className="resident-request-item" key={item.id}>
            <div>
              <b>{item.title}</b>
              <span>{item.text}</span>
            </div>
            <small className="resident-muted">{item.date}</small>
          </div>
        ))}
      </section>
    </div>
  );
}

/** Коммунальные услуги: тарифы и передача показаний одним простым блоком. */
export function ResidentUtilities() {
  const { user } = useAppStore();
  const [saved, setSaved] = useState(false);
  const [meters, setMeters] = useState({ cold: "", hot: "", power: "" });
  const [lastSent, setLastSent] = useState("Не передавались");
  const [modalOpen, setModalOpen] = useState(false);

  const tariffs = useMemo(
    () => [
      { name: "Содержание и ремонт", value: "128 ₸ за м²" },
      { name: "Отопление", value: "по счётчику дома" },
      { name: "Холодная вода", value: "128 ₸ за м³" },
      { name: "Горячая вода", value: "489 ₸ за м³" },
      { name: "Электроэнергия", value: "24,9 ₸ за кВт·ч" },
      { name: "Вывоз мусора", value: "420 ₸ с человека" },
    ],
    [],
  );

  const submit = () => {
    setLastSent(new Date().toLocaleDateString("ru-RU"));
    setSaved(true);
    setModalOpen(false);
  };

  return (
    <div className="resident-simple">
      <header className="resident-hero">
        <div>
          <span className="resident-hero-eyebrow">КОММУНАЛЬНЫЕ УСЛУГИ</span>
          <h1>Показания счётчиков</h1>
          <p>Передавайте до 25 числа каждого месяца — этого достаточно.</p>
        </div>
      </header>

      <section className="resident-meter-card">
        <div>
          <small>ПОСЛЕДНЯЯ ПЕРЕДАЧА</small>
          <strong>{lastSent}</strong>
          <span>{saved ? "Спасибо! Показания приняты." : "Не забудьте передать за этот месяц"}</span>
        </div>
        <button className="resident-btn-light" onClick={() => setModalOpen(true)}>
          <Icon name="file" size={16} /> Передать показания
        </button>
      </section>

      <section className="card resident-panel">
        <div className="card-head">
          <div>
            <h3>Тарифы</h3>
            <p>Квартира {user?.apartment ?? "—"}</p>
          </div>
        </div>
        {tariffs.map((item) => (
          <div className="resident-price-row" key={item.name}>
            <span>{item.name}</span>
            <b>{item.value}</b>
          </div>
        ))}
        <p className="resident-hint">Точную сумму к оплате смотрите в разделе «Мои платежи».</p>
      </section>

      {modalOpen && (
        <ResidentModal
          title="Показания счётчиков"
          submit="Отправить"
          onClose={() => setModalOpen(false)}
          onSubmit={submit}
        >
          <label className="resident-field">
            Холодная вода, м³
            <input
              type="number"
              inputMode="decimal"
              value={meters.cold}
              onChange={(event) => setMeters({ ...meters, cold: event.target.value })}
              placeholder="Например, 12"
            />
          </label>
          <label className="resident-field">
            Горячая вода, м³
            <input
              type="number"
              inputMode="decimal"
              value={meters.hot}
              onChange={(event) => setMeters({ ...meters, hot: event.target.value })}
              placeholder="Например, 8"
            />
          </label>
          <label className="resident-field">
            Электроэнергия, кВт·ч
            <input
              type="number"
              inputMode="decimal"
              value={meters.power}
              onChange={(event) => setMeters({ ...meters, power: event.target.value })}
              placeholder="Например, 320"
            />
          </label>
        </ResidentModal>
      )}
    </div>
  );
}
