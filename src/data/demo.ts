import type {
  AppNotification,
  CleaningTask,
  Employee,
  ParkingSpace,
  Payment,
  ResidentialComplex,
  ServiceRequest,
  User,
} from "../types";

export const complexes: ResidentialComplex[] = [
  {
    id: "comfort",
    name: "Триумф Астаны",
    address: "пр. Кабанбай батыра, 11",
    district: "район Нура, левый берег",
    buildings: 7,
    entrances: 7,
    apartments: 1180,
    residents: 2640,
    manager: "Саян Абдрахманов",
    paymentRate: 93,
    status: "active",
    color: "#3159d8",
    cover: "/complexes_real/triumph-astany.jpg",
    coverPosition: "center 35%",
  },
  {
    id: "north",
    name: "Бигвилль Поколение",
    address: "пр. Кабанбай батыра, 38",
    district: "район Есиль",
    buildings: 16,
    entrances: 32,
    apartments: 2860,
    residents: 5480,
    manager: "Карина Темирова",
    paymentRate: 88,
    status: "active",
    color: "#14a087",
    cover: "/complexes_real/bigville-pokolenie.jpg",
    coverPosition: "center 50%",
  },
  {
    id: "altyn",
    name: "Nexpo Classic Style",
    address: "ул. Турара Рыскулова, 1/1",
    district: "район Есиль",
    buildings: 5,
    entrances: 12,
    apartments: 940,
    residents: 1890,
    manager: "Азамат Мухамедов",
    paymentRate: 91,
    status: "active",
    color: "#8b5cf6",
    cover: "/complexes_real/nexpo-classic-style.jpg",
    coverPosition: "center 55%",
  },
  {
    id: "city",
    name: "Qasteev",
    address: "ул. Бухар жырау, 20В",
    district: "район Есиль",
    buildings: 6,
    entrances: 10,
    apartments: 720,
    residents: 1420,
    manager: "Мадина Сарсенова",
    paymentRate: 87,
    status: "maintenance",
    color: "#e19b3d",
    cover: "/complexes_real/qasteev.jpg",
    coverPosition: "center 55%",
  },
];

/** Все ЖК: демо-каталог + добавленные через «Добавить ЖК». */
export function allComplexes(): ResidentialComplex[] {
  return catalog.complexes;
}

/**
 * Каталог ЖК, редактируемый из интерфейса. Изменения живут в этом браузере
 * (localStorage), пока не подключена реальная база данных.
 */
interface CatalogState {
  complexes: ResidentialComplex[];
}
const CATALOG_KEY = "dc-complexes-v2";
const catalog: CatalogState = (() => {
  try {
    const raw = localStorage.getItem(CATALOG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CatalogState;
      if (Array.isArray(parsed.complexes) && parsed.complexes.length > 0) return parsed;
    }
  } catch {
    /* повреждённые данные — начинаем с демо-каталога */
  }
  return { complexes: complexes };
})();

function persistCatalog() {
  try {
    localStorage.setItem(CATALOG_KEY, JSON.stringify(catalog));
  } catch {
    /* переполнение хранилища не должно ронять интерфейс */
  }
}

/** Добавить новый ЖК в начало списка. */
export function addComplex(complex: ResidentialComplex): ResidentialComplex {
  catalog.complexes = [{ ...complex }, ...catalog.complexes];
  persistCatalog();
  return complex;
}

/** Сохранить изменения существующего ЖК. */
export function updateComplex(id: string, patch: Partial<ResidentialComplex>): void {
  catalog.complexes = catalog.complexes.map((item) =>
    item.id === id ? { ...item, ...patch } : item,
  );
  persistCatalog();
}

export const employees: Employee[] = [
  {
    id: "emp-1",
    name: "Данияр Нуртаев",
    position: "Сантехник",
    phone: "+7 701 245 88 32",
    complexId: "comfort",
    activeTasks: 6,
  },
  {
    id: "emp-2",
    name: "Арман Ибраев",
    position: "Электрик",
    phone: "+7 705 312 44 19",
    complexId: "north",
    activeTasks: 4,
  },
  {
    id: "emp-3",
    name: "Руслан Касымов",
    position: "Техник",
    phone: "+7 747 832 14 05",
    complexId: "city",
    activeTasks: 3,
  },
  {
    id: "emp-4",
    name: "Жанар Рахимова",
    position: "Старшая по клинингу",
    phone: "+7 702 540 72 11",
    complexId: "north",
    activeTasks: 5,
  },
];

export const users: User[] = [
  {
    id: "res-1",
    firstName: "Айгерим",
    lastName: "Садыкова",
    phone: "+7 707 123 45 67",
    email: "resident@domcontrol.kz",
    role: "resident",
    complexId: "comfort",
    apartmentId: "apt-24-115",
  },
  {
    id: "u-2",
    firstName: "Марат",
    lastName: "Алимов",
    phone: "+7 701 667 10 20",
    email: "marat@example.kz",
    role: "resident",
    complexId: "north",
    apartmentId: "apt-052",
  },
];

export const initialRequests: ServiceRequest[] = [
  {
    id: "DC-2481",
    createdAt: "2025-02-13 09:42",
    complexId: "comfort",
    address: "пр. Кабанбай батыра, 11",
    apartment: "24-115",
    residentId: "res-1",
    residentName: "Айгерим Садыкова",
    residentPhone: "+7 707 123 45 67",
    category: "Сантехника",
    title: "Протечка под раковиной",
    description:
      "При использовании воды под раковиной появилась протечка. Вода скапливается на полу.",
    priority: "critical",
    assigneeId: "emp-1",
    assigneeName: "Данияр Нуртаев",
    status: "new",
    dueAt: "Сегодня, 12:00",
    photos: ["photo-1", "photo-2"],
    comments: [],
    history: [
      {
        id: "h1",
        date: "09:42",
        user: "Айгерим Садыкова",
        action: "Заявка создана через мобильное приложение",
      },
    ],
  },
  {
    id: "DC-2480",
    createdAt: "2025-02-13 09:18",
    complexId: "north",
    address: "ул. Сыганак, 12",
    apartment: "52",
    residentId: "u-2",
    residentName: "Марат Алимов",
    residentPhone: "+7 701 667 10 20",
    category: "Электрика",
    title: "Не работает свет в коридоре",
    description: "Освещение на этаже не включается.",
    priority: "high",
    assigneeId: "emp-2",
    assigneeName: "Арман Ибраев",
    status: "inProgress",
    dueAt: "Сегодня, 16:00",
    photos: [],
    comments: [],
    history: [{ id: "h2", date: "09:25", user: "Айдана Сеитова", action: "Назначен Арман Ибраев" }],
  },
  {
    id: "DC-2479",
    createdAt: "2025-02-13 08:55",
    complexId: "altyn",
    address: "пр. Туран, 46",
    apartment: "107",
    residentId: "u-3",
    residentName: "Дана Жумабаева",
    residentPhone: "+7 775 450 21 09",
    category: "Лифты",
    title: "Посторонний шум при движении",
    description: "Лифт издаёт сильный шум между 5 и 6 этажами.",
    priority: "high",
    assigneeName: "ТОО «LiftPro»",
    status: "assigned",
    dueAt: "Сегодня, 18:00",
    photos: ["photo-3"],
    comments: [],
    history: [],
  },
  {
    id: "DC-2478",
    createdAt: "2025-02-12 18:32",
    complexId: "city",
    address: "ул. Алматы, 8",
    apartment: "31",
    residentId: "u-4",
    residentName: "Ерлан Омаров",
    residentPhone: "+7 777 510 23 81",
    category: "Отопление",
    title: "Низкая температура батарей",
    description: "Батареи едва тёплые второй день.",
    priority: "medium",
    assigneeId: "emp-3",
    assigneeName: "Руслан Касымов",
    status: "waitingMaterials",
    dueAt: "14 фев, 12:00",
    photos: [],
    comments: [],
    history: [],
  },
];

export const payments: Payment[] = [
  {
    id: "TX-10421",
    apartmentId: "24-115",
    resident: "Айгерим Садыкова",
    complexId: "comfort",
    type: "payment",
    amount: 42650,
    date: "13.02.2025",
    status: "paid",
    period: "Февраль 2025",
  },
  {
    id: "TX-10420",
    apartmentId: "52",
    resident: "Марат Алимов",
    complexId: "north",
    type: "charge",
    amount: 38240,
    date: "12.02.2025",
    status: "paid",
    period: "Февраль 2025",
  },
  {
    id: "TX-10419",
    apartmentId: "107",
    resident: "Дана Жумабаева",
    complexId: "altyn",
    type: "charge",
    amount: 51870,
    date: "11.02.2025",
    status: "partial",
    period: "Февраль 2025",
  },
  {
    id: "TX-10418",
    apartmentId: "31",
    resident: "Ерлан Омаров",
    complexId: "city",
    type: "charge",
    amount: 46120,
    date: "10.02.2025",
    status: "overdue",
    period: "Январь 2025",
  },
];

export const initialNotifications: AppNotification[] = [
  {
    id: "n1",
    type: "request",
    title: "Новая срочная заявка",
    text: "DC-2481 · Триумф Астаны, кв. 24-115",
    date: "2 мин",
    read: false,
    target: "requests",
  },
  {
    id: "n2",
    type: "payment",
    title: "Поступил платёж",
    text: "Квартира 24-115 · 42 650 ₸",
    date: "1 ч",
    read: false,
    target: "finance",
  },
  {
    id: "n3",
    type: "announcement",
    title: "Новое объявление",
    text: "Плановое отключение воды 15 февраля",
    date: "3 ч",
    read: true,
    target: "announcements",
  },
];

export const parkingSpaces: ParkingSpace[] = Array.from({ length: 20 }, (_, index) => ({
  id: `p-${index + 1}`,
  number: `A-${String(index + 1).padStart(2, "0")}`,
  apartment: index % 4 === 0 ? "—" : String(100 + index),
  owner: index % 4 === 0 ? "—" : ["А. Садыкова", "М. Алимов", "Д. Жумабаева"][index % 3],
  car: index % 4 === 0 ? "—" : ["Toyota Camry", "Kia Sportage", "Hyundai Tucson"][index % 3],
  status:
    index % 7 === 0
      ? "reserved"
      : index % 4 === 0
        ? "free"
        : index % 9 === 0
          ? "unavailable"
          : "occupied",
}));

export const cleaningTasks: CleaningTask[] = [
  {
    id: "cl-1",
    zone: "Подъезд №1 · этажи 1–9",
    employee: "Жанар Рахимова",
    date: "13.02.2025",
    time: "08:00–10:00",
    work: "Влажная уборка",
    status: "completed",
  },
  {
    id: "cl-2",
    zone: "Дворовая территория",
    employee: "Ермек Беков",
    date: "13.02.2025",
    time: "10:00–12:00",
    work: "Очистка территории",
    status: "inProgress",
  },
  {
    id: "cl-3",
    zone: "Паркинг · сектор A",
    employee: "Алия Исаева",
    date: "14.02.2025",
    time: "09:00–11:00",
    work: "Механизированная уборка",
    status: "planned",
  },
  {
    id: "cl-4",
    zone: "Подъезд №3 · этажи 1–12",
    employee: "Жанар Рахимова",
    date: "12.02.2025",
    time: "15:00–17:00",
    work: "Генеральная уборка",
    status: "overdue",
  },
];
