/**
 * Реалистичные данные по каждому жилому комплексу Астаны.
 * Используются во вкладках карточки ЖК: общая информация, дома и подъезды,
 * квартиры, жители, сотрудники, заявки, финансы, коммунальные услуги,
 * парковка, уборка, объявления.
 *
 * Данные о комплексах (адреса, этажность, класс, застройщик, годы сдачи)
 * взяты из открытых источников: сайт застройщика BI Group / BAZIS-A,
 * каталоги korter.kz, kn.kz, krisha.kz и 2ГИС.
 * Жилищный фонд, начисления, заявки и сотрудники — демонстрационные
 * значения для работы платформы.
 */

export type HouseStatus = "ok" | "attention";

export interface ComplexHouse {
  number: string;
  address: string;
  floors: number;
  entrances: number;
  apartments: number;
  year: number;
  lifts: number;
  area: number;
  status: HouseStatus;
  note: string;
}

export type ApartmentStatus = "owner" | "tenant" | "debt";

export interface ComplexApartment {
  number: string;
  house: string;
  area: number;
  residents: number;
  owner: string;
  phone: string;
  balance: number;
  status: ApartmentStatus;
}

export type ResidentType = "owner" | "tenant" | "privileged";

export interface ComplexResident {
  name: string;
  apartment: string;
  phone: string;
  type: ResidentType;
  since: string;
}

export interface ComplexStaff {
  name: string;
  position: string;
  phone: string;
  shift: string;
  load: number;
}

export interface ComplexRequestRow {
  number: string;
  title: string;
  category: string;
  assignee: string;
  created: string;
  status: string;
  tone: "blue" | "purple" | "orange" | "green" | "red";
}

export interface ComplexFinanceRow {
  period: string;
  charged: number;
  collected: number;
  debt: number;
  collectionRate: number;
}

export interface ComplexUtilityRow {
  name: string;
  provider: string;
  tariff: string;
  consumers: string;
}

export interface ComplexParkingRow {
  number: string;
  apartment: string;
  owner: string;
  car: string;
  status: "Свободно" | "Занято" | "Резерв" | "Недоступно";
}

export interface ComplexCleaningRow {
  zone: string;
  employee: string;
  schedule: string;
  lastDone: string;
  status: "Выполнено" | "В работе" | "Запланировано" | "Просрочено";
}

export interface ComplexAnnouncement {
  title: string;
  date: string;
  audience: string;
  views: number;
  status: "Опубликовано" | "Черновик";
}

export interface ComplexExtra {
  city: string;
  district: string;
  developer: string;
  buildClass: string;
  builtYear: string;
  totalArea: number;
  livingArea: number;
  commercialArea: number;
  parkingPlaces: number;
  greenArea: string;
  cover: string;
  coverPosition?: string;
  phone: string;
  email: string;
  workingHours: string;
  entranceCode: string;
  lifts: number;
  cctv: number;
  fireSystems: number;
  intercoms: number;
  meters: string;
  houses: ComplexHouse[];
  apartmentsList: ComplexApartment[];
  residentsList: ComplexResident[];
  staff: ComplexStaff[];
  requestList: ComplexRequestRow[];
  finance: ComplexFinanceRow[];
  utilities: ComplexUtilityRow[];
  parking: ComplexParkingRow[];
  cleaning: ComplexCleaningRow[];
  announcements: ComplexAnnouncement[];
}

const complexDetailsSeed: Record<string, ComplexExtra> = {
  // ── ЖК «Триумф Астаны» · BAZIS-A, 2006–2007 ────────────────────────
  comfort: {
    city: "Астана",
    district: "район Нура, левый берег",
    developer: "Корпорация BAZIS-A",
    buildClass: "Премиум",
    builtYear: "2006–2007",
    totalArea: 294500,
    livingArea: 231000,
    commercialArea: 18400,
    parkingPlaces: 410,
    greenArea: "1,2 га",
    cover: "/complexes_real/triumph-astany.jpg",
    coverPosition: "center 35%",
    phone: "+7 7172 24 39 79",
    email: "triumph@nova-management.kz",
    workingHours: "Пн–Сб 08:00–20:00",
    entranceCode: "1107#",
    lifts: 28,
    cctv: 142,
    fireSystems: 14,
    intercoms: 14,
    meters: "9 420",
    houses: [
      {
        number: "Центральная башня · Кабанбай батыра, 11",
        address: "пр. Кабанбай батыра, 11",
        floors: 36,
        entrances: 1,
        apartments: 288,
        year: 2006,
        lifts: 8,
        area: 61200,
        status: "ok",
        note: "Главная башня, смотровые этажи 28–36",
      },
      {
        number: "Секция 2 · Кабанбай батыра, 11",
        address: "пр. Кабанбай батыра, 11",
        floors: 22,
        entrances: 1,
        apartments: 176,
        year: 2006,
        lifts: 4,
        area: 38400,
        status: "ok",
        note: "Блок повышенной комфортности, потолки 3 м",
      },
      {
        number: "Секция 3 · Кабанбай батыра, 11",
        address: "пр. Кабанбай батыра, 11",
        floors: 22,
        entrances: 1,
        apartments: 176,
        year: 2006,
        lifts: 4,
        area: 38100,
        status: "attention",
        note: "Лифт №3: плановая замена датчика, заказ от 12.02",
      },
      {
        number: "Секция 4 · Кабанбай батыра, 11",
        address: "пр. Кабанбай батыра, 11",
        floors: 36,
        entrances: 1,
        apartments: 288,
        year: 2007,
        lifts: 8,
        area: 60800,
        status: "ok",
        note: "Элитная секция с собственным консьержем",
      },
      {
        number: "Стилобат · Кабанбай батыра, 11",
        address: "пр. Кабанбай батыра, 11",
        floors: 3,
        entrances: 1,
        apartments: 0,
        year: 2007,
        lifts: 2,
        area: 32600,
        status: "ok",
        note: "Фитнес-клуб, бассейн, кафе, магазины",
      },
      {
        number: "Паркинг №1 · подземный",
        address: "пр. Кабанбай батыра, 11",
        floors: 2,
        entrances: 2,
        apartments: 0,
        year: 2007,
        lifts: 2,
        area: 18200,
        status: "ok",
        note: "220 машиномест, пропускная система",
      },
      {
        number: "Паркинг №2 · подземный",
        address: "пр. Кабанбай батыра, 11",
        floors: 2,
        entrances: 2,
        apartments: 0,
        year: 2007,
        lifts: 0,
        area: 16400,
        status: "attention",
        note: "Въездная секция: ремонт покрытия, до 20.02",
      },
    ],
    apartmentsList: [
      { number: "24-115", house: "Центральная башня", area: 145.8, residents: 4, owner: "Айгерим Садыкова", phone: "+7 707 123 45 67", balance: 42650, status: "owner" },
      { number: "12-48", house: "Секция 2", area: 88.1, residents: 3, owner: "Ерлан Омаров", phone: "+7 705 118 22 76", balance: 0, status: "owner" },
      { number: "31-88", house: "Секция 4", area: 102.4, residents: 4, owner: "Алия Мусина", phone: "+7 701 220 14 05", balance: 0, status: "owner" },
      { number: "15-72", house: "Секция 2", area: 76.6, residents: 2, owner: "Дана Жумабаева", phone: "+7 747 330 91 12", balance: -18600, status: "debt" },
      { number: "33-141", house: "Секция 4", area: 175.2, residents: 5, owner: "Нурлан Сеитов", phone: "+7 702 455 08 33", balance: 0, status: "owner" },
      { number: "20-64", house: "Секция 3", area: 93.5, residents: 3, owner: "Марат Алимов", phone: "+7 701 667 10 20", balance: -12400, status: "debt" },
      { number: "27-207", house: "Секция 4", area: 128.9, residents: 4, owner: "Гульнара Ахметова", phone: "+7 777 512 63 44", balance: 0, status: "owner" },
      { number: "8-31", house: "Секция 2", area: 94.6, residents: 1, owner: "Арман Бекетов", phone: "+7 705 903 77 21", balance: 0, status: "tenant" },
      { number: "18-96", house: "Секция 3", area: 84.2, residents: 3, owner: "Сауле Нурланова", phone: "+7 747 220 19 08", balance: 0, status: "owner" },
      { number: "34-512", house: "Секция 4", area: 120.8, residents: 2, owner: "Ильяс Оспанов", phone: "+7 701 384 55 60", balance: -5200, status: "debt" },
    ],
    residentsList: [
      { name: "Айгерим Садыкова", apartment: "24-115", phone: "+7 707 123 45 67", type: "owner", since: "2007" },
      { name: "Алия Мусина", apartment: "31-88", phone: "+7 701 220 14 05", type: "owner", since: "2007" },
      { name: "Ерлан Омаров", apartment: "12-48", phone: "+7 705 118 22 76", type: "owner", since: "2006" },
      { name: "Дана Жумабаева", apartment: "15-72", phone: "+7 747 330 91 12", type: "owner", since: "2006" },
      { name: "Нурлан Сеитов", apartment: "33-141", phone: "+7 702 455 08 33", type: "owner", since: "2008" },
      { name: "Марат Алимов", apartment: "20-64", phone: "+7 701 667 10 20", type: "owner", since: "2007" },
      { name: "Гульнара Ахметова", apartment: "27-207", phone: "+7 777 512 63 44", type: "privileged", since: "2009" },
      { name: "Арман Бекетов", apartment: "8-31", phone: "+7 705 903 77 21", type: "tenant", since: "2024" },
      { name: "Сауле Нурланова", apartment: "18-96", phone: "+7 747 220 19 08", type: "owner", since: "2007" },
      { name: "Ильяс Оспанов", apartment: "34-512", phone: "+7 701 384 55 60", type: "owner", since: "2010" },
    ],
    staff: [
      { name: "Саян Абдрахманов", position: "Управляющий ЖК", phone: "+7 701 000 00 03", shift: "Пн–Пт 09:00–18:00", load: 78 },
      { name: "Алина Касенова", position: "Диспетчер", phone: "+7 701 000 00 04", shift: "Сменный 08:00–20:00", load: 88 },
      { name: "Данияр Нуртаев", position: "Сантехник", phone: "+7 701 245 88 32", shift: "Пн–Сб 08:00–17:00", load: 91 },
      { name: "Арман Ибраев", position: "Электрик", phone: "+7 705 312 44 19", shift: "Пн–Пт 09:00–18:00", load: 84 },
      { name: "Жанар Рахимова", position: "Старшая по клинингу", phone: "+7 702 540 72 11", shift: "Пн–Сб 07:00–16:00", load: 72 },
      { name: "Максим Ковалёв", position: "Техник по лифтам (подрядчик)", phone: "+7 717 355 10 44", shift: "По заявкам", load: 49 },
      { name: "Асель Каримова", position: "Консьерж секций 3–4", phone: "+7 705 812 03 97", shift: "Сменный 2/2", load: 68 },
      { name: "Дмитрий Соловьёв", position: "Слесарь-сантехник", phone: "+7 701 908 41 20", shift: "Пн–Сб 08:00–17:00", load: 63 },
    ],
    requestList: [
      { number: "DC-2481", title: "Протечка под раковиной", category: "Сантехника", assignee: "Данияр Нуртаев", created: "13.02.2025", status: "Новая", tone: "blue" },
      { number: "DC-2478", title: "Не работает лифт в секции 3", category: "Лифты", assignee: "Максим Ковалёв", created: "12.02.2025", status: "В работе", tone: "purple" },
      { number: "DC-2474", title: "Мигает свет в холле 12 этажа", category: "Электрика", assignee: "Арман Ибраев", created: "11.02.2025", status: "В работе", tone: "purple" },
      { number: "DC-2469", title: "Уборка снега на въезде в паркинг №2", category: "Уборка", assignee: "Жанар Рахимова", created: "10.02.2025", status: "Выполнена", tone: "green" },
      { number: "DC-2462", title: "Не закрывается доводчик входной группы", category: "Двери и замки", assignee: "Дмитрий Соловьёв", created: "08.02.2025", status: "Выполнена", tone: "green" },
      { number: "DC-2455", title: "Холодные батареи в квартире 18-96", category: "Отопление", assignee: "Данияр Нуртаев", created: "05.02.2025", status: "Выполнена", tone: "green" },
    ],
    finance: [
      { period: "Февраль 2025", charged: 74200000, collected: 69000000, debt: 5200000, collectionRate: 93 },
      { period: "Январь 2025", charged: 73800000, collected: 69380000, debt: 4420000, collectionRate: 94 },
      { period: "Декабрь 2024", charged: 74600000, collected: 70870000, debt: 3730000, collectionRate: 95 },
      { period: "Ноябрь 2024", charged: 72800000, collected: 66980000, debt: 5820000, collectionRate: 92 },
      { period: "Октябрь 2024", charged: 71200000, collected: 66230000, debt: 4970000, collectionRate: 93 },
    ],
    utilities: [
      { name: "Содержание и ремонт жилья", provider: "Nova Management", tariff: "128 ₸/м²", consumers: "1 180 кв." },
      { name: "Отопление", provider: "Астана Теплотранзит", tariff: "4 986 ₸/Гкал", consumers: "1 180 кв." },
      { name: "Холодная вода", provider: "Astana Su Arnasy", tariff: "128 ₸/м³", consumers: "1 180 кв." },
      { name: "Горячая вода", provider: "Астана Теплотранзит", tariff: "489 ₸/м³", consumers: "1 180 кв." },
      { name: "Электроэнергия", provider: "Астанаэнергосбыт", tariff: "24,9 ₸/кВт·ч", consumers: "1 142 кв." },
      { name: "Вывоз ТКО", provider: "ЭКО-Сервис Астана", tariff: "420 ₸/чел.", consumers: "2 640 чел." },
      { name: "Лифтовое хозяйство", provider: "KazLiftService", tariff: "44 ₸/м²", consumers: "1 180 кв." },
      { name: "Консьерж и охрана", provider: "Nova Management", tariff: "32 ₸/м²", consumers: "1 180 кв." },
    ],
    parking: [
      { number: "P1-01", apartment: "24-115", owner: "А. Садыкова", car: "Toyota Camry 777 AA 01", status: "Занято" },
      { number: "P1-02", apartment: "12-48", owner: "Е. Омаров", car: "Kia Sportage 412 BB 01", status: "Занято" },
      { number: "P1-03", apartment: "—", owner: "—", car: "—", status: "Свободно" },
      { number: "P1-04", apartment: "31-88", owner: "А. Мусина", car: "Hyundai Tucson 305 CC 01", status: "Занято" },
      { number: "P1-05", apartment: "—", owner: "Гостевая зона", car: "—", status: "Резерв" },
      { number: "P1-06", apartment: "27-207", owner: "Г. Ахметова", car: "Chevrolet Cobalt 118 DD 01", status: "Занято" },
      { number: "P2-01", apartment: "—", owner: "Ремонт покрытия", car: "—", status: "Недоступно" },
      { number: "P2-02", apartment: "18-96", owner: "С. Нурланова", car: "Lada Vesta 210 EE 01", status: "Занято" },
    ],
    cleaning: [
      { zone: "Центральная башня · холлы 1–36", employee: "Жанар Рахимова", schedule: "Ежедневно 07:00", lastDone: "Сегодня 08:40", status: "Выполнено" },
      { zone: "Секция 2 · лестницы и холлы", employee: "Айгуль Бектемирова", schedule: "Ежедневно 07:00", lastDone: "Сегодня 09:10", status: "Выполнено" },
      { zone: "Двор, детская площадка, прогулочная аллея", employee: "Ермек Беков", schedule: "Ежедневно 06:00", lastDone: "Сегодня 07:20", status: "Выполнено" },
      { zone: "Паркинг №1 · уровень −1", employee: "Алия Исаева", schedule: "Пн, Чт 09:00", lastDone: "13.02.2025 10:15", status: "В работе" },
      { zone: "Секции 3–4 · холлы и лифты", employee: "Наталья Соколова", schedule: "Ежедневно 08:00", lastDone: "Вчера 18:30", status: "Просрочено" },
      { zone: "Контейнерная площадка и стилобат", employee: "Ермек Беков", schedule: "Вт, Пт 11:00", lastDone: "11.02.2025 11:20", status: "Запланировано" },
    ],
    announcements: [
      { title: "Плановое отключение воды 15 февраля", date: "11.02.2025", audience: "Все жители · 1 180 кв.", views: 2384, status: "Опубликовано" },
      { title: "Техническое обслуживание лифтов в секции 3", date: "10.02.2025", audience: "Секция 3 · 176 кв.", views: 164, status: "Опубликовано" },
      { title: "Собрание собственников 20 февраля", date: "07.02.2025", audience: "Все жители", views: 1912, status: "Опубликовано" },
      { title: "Ремонт покрытия въезда в паркинг №2", date: "02.02.2025", audience: "Владельцы мест", views: 386, status: "Опубликовано" },
      { title: "Тарифы на содержание жилья в 2025 году", date: "28.01.2025", audience: "Все жители", views: 2740, status: "Опубликовано" },
      { title: "Субботник во дворе — март", date: "24.02.2025", audience: "Все жители", views: 0, status: "Черновик" },
    ],
  },

  // ── Бигвилль Поколение · BI Group, с 2024 ──────────────────────────
  north: {
    city: "Астана",
    district: "район Есиль",
    developer: "BI Group (BI Development Astana)",
    buildClass: "Комфорт+",
    builtYear: "с 2024",
    totalArea: 402600,
    livingArea: 318400,
    commercialArea: 21400,
    parkingPlaces: 620,
    greenArea: "6,8 га",
    cover: "/complexes_real/bigville-pokolenie.jpg",
    coverPosition: "center 50%",
    phone: "+7 700 877 00 00",
    email: "pokolenie@nova-management.kz",
    workingHours: "Пн–Сб 09:00–19:00",
    entranceCode: "3840#",
    lifts: 48,
    cctv: 214,
    fireSystems: 22,
    intercoms: 32,
    meters: "12 840",
    houses: [
      { number: "Блок 1 · Кабанбай батыра, 38", address: "уч. №38, пр. Кабанбай батыра", floors: 17, entrances: 2, apartments: 204, year: 2024, lifts: 3, area: 24200, status: "ok", note: "Сдан в I квартале 2024" },
      { number: "Блок 2 · Кабанбай батыра, 38", address: "уч. №38, пр. Кабанбай батыра", floors: 17, entrances: 2, apartments: 204, year: 2024, lifts: 3, area: 24200, status: "ok", note: "Сдан в I квартале 2024" },
      { number: "Блок 3 · Кабанбай батыра, 38", address: "уч. №38, пр. Кабанбай батыра", floors: 20, entrances: 2, apartments: 240, year: 2024, lifts: 3, area: 26800, status: "ok", note: "Сдан во II квартале 2024" },
      { number: "Блок 4 · Кабанбай батыра, 38", address: "уч. №38, пр. Кабанбай батыра", floors: 20, entrances: 2, apartments: 240, year: 2024, lifts: 3, area: 26800, status: "attention", note: "Пожарная система: плановый сервис до 25.02" },
      { number: "Блок 5 · Кабанбай батыра, 38", address: "уч. №38, пр. Кабанбай батыра", floors: 12, entrances: 2, apartments: 144, year: 2025, lifts: 3, area: 18600, status: "ok", note: "Введён в эксплуатацию в январе 2025" },
      { number: "Блок 6 · Кабанбай батыра, 38", address: "уч. №38, пр. Кабанбай батыра", floors: 12, entrances: 2, apartments: 144, year: 2025, lifts: 3, area: 18600, status: "ok", note: "Введён в эксплуатацию в январе 2025" },
      { number: "Блок 7 · Кабанбай батыра, 38", address: "уч. №38, пр. Кабанбай батыра", floors: 17, entrances: 2, apartments: 204, year: 2025, lifts: 3, area: 24200, status: "attention", note: "Гарантийные работы по фасаду, подрядчик BI" },
      { number: "Блок 8 · Кабанбай батыра, 38", address: "уч. №38, пр. Кабанбай батыра", floors: 17, entrances: 2, apartments: 204, year: 2025, lifts: 3, area: 24200, status: "ok", note: "Передан управляющей компании" },
      { number: "Блок 9 · Кабанбай батыра, 38", address: "уч. №38, пр. Кабанбай батыра", floors: 20, entrances: 2, apartments: 240, year: 2025, lifts: 3, area: 26800, status: "ok", note: "Передан управляющей компании" },
      { number: "Блок 10 · Кабанбай батыра, 38", address: "уч. №38, пр. Кабанбай батыра", floors: 20, entrances: 2, apartments: 240, year: 2025, lifts: 3, area: 26800, status: "ok", note: "Передан управляющей компании" },
      { number: "Блок 11 · Кабанбай батыра, 38", address: "уч. №38, пр. Кабанбай батыра", floors: 14, entrances: 2, apartments: 168, year: 2025, lifts: 3, area: 20100, status: "ok", note: "Закрытый двор, детская площадка" },
      { number: "Блок 12 · Кабанбай батыра, 38", address: "уч. №38, пр. Кабанбай батыра", floors: 14, entrances: 2, apartments: 168, year: 2025, lifts: 3, area: 20100, status: "ok", note: "Закрытый двор, детская площадка" },
      { number: "Блок 13 · Кабанбай батыра, 38", address: "уч. №38, пр. Кабанбай батыра", floors: 17, entrances: 2, apartments: 204, year: 2026, lifts: 3, area: 24200, status: "ok", note: "Первый дом третьей очереди" },
      { number: "Блок 14 · Кабанбай батыра, 38", address: "уч. №38, пр. Кабанбай батыра", floors: 17, entrances: 2, apartments: 204, year: 2026, lifts: 3, area: 24200, status: "ok", note: "Первый дом третьей очереди" },
      { number: "Блок 15 · Кабанбай батыра, 38", address: "уч. №38, пр. Кабанбай батыра", floors: 20, entrances: 2, apartments: 240, year: 2026, lifts: 3, area: 26800, status: "ok", note: "Сдача — II квартал 2026" },
      { number: "Блок 16 · Кабанбай батыра, 38", address: "уч. №38, пр. Кабанбай батыра", floors: 20, entrances: 2, apartments: 240, year: 2026, lifts: 3, area: 26800, status: "ok", note: "Сдача — II квартал 2026" },
    ],
    apartmentsList: [
      { number: "1-45", house: "Блок 1", area: 58.3, residents: 2, owner: "Марат Алимов", phone: "+7 701 667 10 20", balance: 0, status: "owner" },
      { number: "2-118", house: "Блок 2", area: 74.6, residents: 3, owner: "Асем Кенжебаева", phone: "+7 705 220 41 18", balance: 0, status: "owner" },
      { number: "3-77", house: "Блок 3", area: 64.2, residents: 4, owner: "Тимур Ахметов", phone: "+7 747 118 09 52", balance: -7300, status: "debt" },
      { number: "4-204", house: "Блок 4", area: 90.8, residents: 3, owner: "Гаухар Сейткожина", phone: "+7 702 900 12 63", balance: 0, status: "owner" },
      { number: "5-58", house: "Блок 5", area: 52.1, residents: 1, owner: "Руслан Ким", phone: "+7 777 342 76 05", balance: 0, status: "tenant" },
      { number: "6-93", house: "Блок 6", area: 81.4, residents: 4, owner: "Асель Кусаинова", phone: "+7 701 512 33 87", balance: 0, status: "owner" },
      { number: "7-148", house: "Блок 7", area: 66.7, residents: 2, owner: "Ерлан Сейтов", phone: "+7 705 678 91 24", balance: -21000, status: "debt" },
      { number: "8-12", house: "Блок 8", area: 72.9, residents: 3, owner: "Лаура Оспанова", phone: "+7 747 401 55 30", balance: 0, status: "owner" },
      { number: "9-66", house: "Блок 9", area: 47.5, residents: 2, owner: "Дарина Мажитова", phone: "+7 701 780 22 41", balance: 0, status: "owner" },
      { number: "10-133", house: "Блок 10", area: 98.4, residents: 5, owner: "Бекзат Ускенбаев", phone: "+7 705 441 09 63", balance: 0, status: "owner" },
    ],
    residentsList: [
      { name: "Марат Алимов", apartment: "1-45", phone: "+7 701 667 10 20", type: "owner", since: "2024" },
      { name: "Асем Кенжебаева", apartment: "2-118", phone: "+7 705 220 41 18", type: "owner", since: "2024" },
      { name: "Тимур Ахметов", apartment: "3-77", phone: "+7 747 118 09 52", type: "owner", since: "2024" },
      { name: "Гаухар Сейткожина", apartment: "4-204", phone: "+7 702 900 12 63", type: "owner", since: "2024" },
      { name: "Руслан Ким", apartment: "5-58", phone: "+7 777 342 76 05", type: "tenant", since: "2025" },
      { name: "Асель Кусаинова", apartment: "6-93", phone: "+7 701 512 33 87", type: "privileged", since: "2025" },
      { name: "Ерлан Сейтов", apartment: "7-148", phone: "+7 705 678 91 24", type: "owner", since: "2025" },
      { name: "Лаура Оспанова", apartment: "8-12", phone: "+7 747 401 55 30", type: "owner", since: "2025" },
      { name: "Дарина Мажитова", apartment: "9-66", phone: "+7 701 780 22 41", type: "owner", since: "2025" },
      { name: "Бекзат Ускенбаев", apartment: "10-133", phone: "+7 705 441 09 63", type: "owner", since: "2025" },
    ],
    staff: [
      { name: "Карина Темирова", position: "Управляющий ЖК", phone: "+7 702 311 74 08", shift: "Пн–Пт 09:00–18:00", load: 84 },
      { name: "Арман Ибраев", position: "Электрик", phone: "+7 705 312 44 19", shift: "Пн–Пт 09:00–18:00", load: 77 },
      { name: "Жанар Рахимова", position: "Старшая по клинингу", phone: "+7 702 540 72 11", shift: "Пн–Сб 07:00–16:00", load: 88 },
      { name: "Олжас Жакупов", position: "Сантехник", phone: "+7 701 477 29 15", shift: "Пн–Сб 08:00–17:00", load: 82 },
      { name: "Дина Муканова", position: "Диспетчер", phone: "+7 705 914 08 62", shift: "Сменный 08:00–20:00", load: 79 },
      { name: "Алексей Романов", position: "Техник по лифтам", phone: "+7 717 271 33 90", shift: "По заявкам", load: 56 },
      { name: "Серик Байжанов", position: "Мастер участка", phone: "+7 701 220 87 44", shift: "Пн–Пт 08:00–17:00", load: 71 },
      { name: "Айнагуль Сулейменова", position: "Менеджер по работе с жителями", phone: "+7 747 330 61 09", shift: "Пн–Сб 09:00–18:00", load: 66 },
    ],
    requestList: [
      { number: "DC-2476", title: "Течёт стояк в блоке 7", category: "Сантехника", assignee: "Олжас Жакупов", created: "12.02.2025", status: "В работе", tone: "purple" },
      { number: "DC-2471", title: "Не работает домофон в блоке 2", category: "Домофоны", assignee: "Арман Ибраев", created: "11.02.2025", status: "Новая", tone: "blue" },
      { number: "DC-2466", title: "Гарантийные работы по фасаду блока 7", category: "Фасад", assignee: "Серик Байжанов", created: "09.02.2025", status: "Ожидает материалов", tone: "orange" },
      { number: "DC-2459", title: "Уборка двора после снегопада", category: "Уборка", assignee: "Жанар Рахимова", created: "07.02.2025", status: "Выполнена", tone: "green" },
      { number: "DC-2451", title: "Слабое давление воды, блок 9", category: "Водоснабжение", assignee: "Олжас Жакупов", created: "04.02.2025", status: "Выполнена", tone: "green" },
      { number: "DC-2447", title: "Подключение зарядок для самокатов", category: "Благоустройство", assignee: "Серик Байжанов", created: "01.02.2025", status: "Выполнена", tone: "green" },
    ],
    finance: [
      { period: "Февраль 2025", charged: 118400000, collected: 104200000, debt: 14200000, collectionRate: 88 },
      { period: "Январь 2025", charged: 117200000, collected: 104600000, debt: 12600000, collectionRate: 89 },
      { period: "Декабрь 2024", charged: 119800000, collected: 110200000, debt: 9600000, collectionRate: 92 },
      { period: "Ноябрь 2024", charged: 114300000, collected: 102900000, debt: 11400000, collectionRate: 90 },
      { period: "Октябрь 2024", charged: 109900000, collected: 97700000, debt: 12200000, collectionRate: 89 },
    ],
    utilities: [
      { name: "Содержание и ремонт жилья", provider: "Nova Management", tariff: "112 ₸/м²", consumers: "2 860 кв." },
      { name: "Отопление", provider: "Астана Теплотранзит", tariff: "4 986 ₸/Гкал", consumers: "2 860 кв." },
      { name: "Холодная вода", provider: "Astana Su Arnasy", tariff: "128 ₸/м³", consumers: "2 860 кв." },
      { name: "Горячая вода", provider: "Астана Теплотранзит", tariff: "489 ₸/м³", consumers: "2 860 кв." },
      { name: "Электроэнергия", provider: "Астанаэнергосбыт", tariff: "24,9 ₸/кВт·ч", consumers: "2 744 кв." },
      { name: "Вывоз ТКО", provider: "ЭКО-Сервис Астана", tariff: "420 ₸/чел.", consumers: "5 480 чел." },
      { name: "Лифтовое хозяйство", provider: "Халык Лифт", tariff: "38 ₸/м²", consumers: "2 860 кв." },
      { name: "Охрана и видеонаблюдение", provider: "Qorgau Security", tariff: "22 ₸/м²", consumers: "2 860 кв." },
    ],
    parking: [
      { number: "1-01", apartment: "1-45", owner: "М. Алимов", car: "Toyota Corolla 555 KK 01", status: "Занято" },
      { number: "1-02", apartment: "2-118", owner: "А. Кенжебаева", car: "Skoda Octavia 147 MM 01", status: "Занято" },
      { number: "1-03", apartment: "—", owner: "—", car: "—", status: "Свободно" },
      { number: "2-01", apartment: "3-77", owner: "Т. Ахметов", car: "Hyundai Elantra 813 NN 01", status: "Занято" },
      { number: "2-02", apartment: "—", owner: "Гостевая зона", car: "—", status: "Резерв" },
      { number: "3-01", apartment: "4-204", owner: "Г. Сейткожина", car: "Nissan X-Trail 902 PP 01", status: "Занято" },
      { number: "3-02", apartment: "—", owner: "Электромобили (зарядка)", car: "—", status: "Резерв" },
      { number: "4-01", apartment: "8-12", owner: "Л. Оспанова", car: "Kia Rio 441 RR 01", status: "Занято" },
    ],
    cleaning: [
      { zone: "Блоки 1–4 · холлы и лифты", employee: "Жанар Рахимова", schedule: "Ежедневно 07:00", lastDone: "Сегодня 08:20", status: "Выполнено" },
      { zone: "Блоки 5–8 · холлы и лифты", employee: "Дана Есимова", schedule: "Ежедневно 07:30", lastDone: "Сегодня 08:55", status: "Выполнено" },
      { zone: "Центральный бульвар и аллея", employee: "Ермек Беков", schedule: "Пн, Ср, Пт 06:30", lastDone: "Сегодня 07:00", status: "Выполнено" },
      { zone: "Подземный паркинг · уровень −1", employee: "Алия Исаева", schedule: "Вт, Пт 09:00", lastDone: "11.02.2025 10:40", status: "В работе" },
      { zone: "Спортивная и workout зоны", employee: "Гульдана Оспанова", schedule: "Ср, Сб 10:00", lastDone: "12.02.2025 10:25", status: "Запланировано" },
      { zone: "Контейнерная площадка", employee: "Ермек Беков", schedule: "Ежедневно 12:00", lastDone: "Сегодня 12:15", status: "Выполнено" },
    ],
    announcements: [
      { title: "Запуск второй очереди детского сада", date: "12.02.2025", audience: "Все жители · 2 860 кв.", views: 3120, status: "Опубликовано" },
      { title: "Сервис пожарной системы в блоках 4 и 7", date: "10.02.2025", audience: "Блоки 4, 7 · 444 кв.", views: 268, status: "Опубликовано" },
      { title: "График уборки паркинга на февраль", date: "05.02.2025", audience: "Владельцы мест", views: 412, status: "Опубликовано" },
      { title: "Приём показаний до 25 февраля", date: "01.02.2025", audience: "Все жители", views: 2740, status: "Опубликовано" },
      { title: "Открытие спортивной площадки", date: "26.01.2025", audience: "Все жители", views: 1896, status: "Опубликовано" },
      { title: "Весенний субботник", date: "25.02.2025", audience: "Все жители", views: 0, status: "Черновик" },
    ],
  },

  // ── Nexpo Classic Style · BI Group, 2024–2025 ──────────────────────
  altyn: {
    city: "Астана",
    district: "район Есиль",
    developer: "BI Group",
    buildClass: "Бизнес",
    builtYear: "2024–2025",
    totalArea: 168300,
    livingArea: 126400,
    commercialArea: 9800,
    parkingPlaces: 286,
    greenArea: "1,9 га",
    cover: "/complexes_real/nexpo-classic-style.jpg",
    coverPosition: "center 55%",
    phone: "+7 700 877 00 00",
    email: "nexpo@nova-management.kz",
    workingHours: "Пн–Сб 09:00–19:00",
    entranceCode: "1199#",
    lifts: 24,
    cctv: 96,
    fireSystems: 10,
    intercoms: 12,
    meters: "7 280",
    houses: [
      { number: "Дом 1 · Рыскулова, 1/1", address: "ул. Турара Рыскулова, 1/1", floors: 20, entrances: 3, apartments: 232, year: 2024, lifts: 5, area: 41900, status: "ok", note: "Сдан в IV квартале 2024" },
      { number: "Дом 2 · Рыскулова, 1/2", address: "ул. Турара Рыскулова, 1/2", floors: 20, entrances: 3, apartments: 232, year: 2025, lifts: 5, area: 41900, status: "ok", note: "Сдан в I квартале 2025" },
      { number: "Дом 3 · Рыскулова, 1/3", address: "ул. Турара Рыскулова, 1/3", floors: 15, entrances: 2, apartments: 158, year: 2025, lifts: 3, area: 26300, status: "ok", note: "Сдан во II квартале 2025" },
      { number: "Дом 4 · Рыскулова, 1/4", address: "ул. Турара Рыскулова, 1/4", floors: 12, entrances: 2, apartments: 120, year: 2025, lifts: 3, area: 21200, status: "attention", note: "Видеонаблюдение в лифтах: модернизация" },
      { number: "Дом 5 · Рыскулова, 1/5", address: "ул. Турара Рыскулова, 1/5", floors: 14, entrances: 2, apartments: 198, year: 2025, lifts: 3, area: 22600, status: "ok", note: "Передан управляющей компании" },
    ],
    apartmentsList: [
      { number: "Д1-34", house: "Дом 1", area: 102.4, residents: 4, owner: "Азамат Мухамедов", phone: "+7 701 900 14 08", balance: 0, status: "owner" },
      { number: "Д1-89", house: "Дом 1", area: 76.8, residents: 3, owner: "Динара Абишева", phone: "+7 705 410 28 61", balance: 0, status: "owner" },
      { number: "Д2-142", house: "Дом 2", area: 58.3, residents: 2, owner: "Ержан Кулжабаев", phone: "+7 747 512 09 77", balance: -9800, status: "debt" },
      { number: "Д2-205", house: "Дом 2", area: 118.6, residents: 5, owner: "Мадина Сатова", phone: "+7 702 338 70 12", balance: 0, status: "owner" },
      { number: "Д3-66", house: "Дом 3", area: 84.5, residents: 3, owner: "Нурсултан Ахметов", phone: "+7 777 205 44 93", balance: 0, status: "owner" },
      { number: "Д3-118", house: "Дом 3", area: 64.2, residents: 2, owner: "Ольга Ким", phone: "+7 701 620 38 45", balance: 0, status: "tenant" },
      { number: "Д4-77", house: "Дом 4", area: 94.1, residents: 4, owner: "Арман Казиев", phone: "+7 705 744 12 30", balance: -15400, status: "debt" },
      { number: "Д4-36", house: "Дом 4", area: 72.7, residents: 3, owner: "Ботагоз Смагулова", phone: "+7 747 908 63 21", balance: 0, status: "owner" },
      { number: "Д5-101", house: "Дом 5", area: 88.3, residents: 2, owner: "Данияр Жарылгапов", phone: "+7 702 411 05 68", balance: 0, status: "owner" },
      { number: "Д5-158", house: "Дом 5", area: 98.9, residents: 4, owner: "Жанна Тулеубаева", phone: "+7 701 559 03 27", balance: 0, status: "owner" },
    ],
    residentsList: [
      { name: "Азамат Мухамедов", apartment: "Д1-34", phone: "+7 701 900 14 08", type: "owner", since: "2024" },
      { name: "Динара Абишева", apartment: "Д1-89", phone: "+7 705 410 28 61", type: "owner", since: "2024" },
      { name: "Ержан Кулжабаев", apartment: "Д2-142", phone: "+7 747 512 09 77", type: "owner", since: "2025" },
      { name: "Мадина Сатова", apartment: "Д2-205", phone: "+7 702 338 70 12", type: "privileged", since: "2025" },
      { name: "Нурсултан Ахметов", apartment: "Д3-66", phone: "+7 777 205 44 93", type: "owner", since: "2025" },
      { name: "Ольга Ким", apartment: "Д3-118", phone: "+7 701 620 38 45", type: "tenant", since: "2025" },
      { name: "Арман Казиев", apartment: "Д4-77", phone: "+7 705 744 12 30", type: "owner", since: "2025" },
      { name: "Ботагоз Смагулова", apartment: "Д4-36", phone: "+7 747 908 63 21", type: "owner", since: "2025" },
      { name: "Данияр Жарылгапов", apartment: "Д5-101", phone: "+7 702 411 05 68", type: "owner", since: "2025" },
      { name: "Жанна Тулеубаева", apartment: "Д5-158", phone: "+7 701 559 03 27", type: "owner", since: "2025" },
    ],
    staff: [
      { name: "Азамат Мухамедов", position: "Управляющий ЖК", phone: "+7 701 900 14 08", shift: "Пн–Пт 09:00–18:00", load: 82 },
      { name: "Мария Ли", position: "Главный инженер", phone: "+7 705 330 77 12", shift: "Пн–Пт 08:00–17:00", load: 74 },
      { name: "Ильдар Сафин", position: "Сантехник", phone: "+7 701 288 60 45", shift: "Пн–Сб 08:00–17:00", load: 88 },
      { name: "Сергей Ким", position: "Электрик", phone: "+7 705 918 03 26", shift: "Пн–Сб 08:00–17:00", load: 79 },
      { name: "Айжан Толеубаева", position: "Диспетчер", phone: "+7 747 220 74 93", shift: "Сменный 08:00–20:00", load: 92 },
      { name: "Алия Исаева", position: "Менеджер по клинингу", phone: "+7 702 531 19 05", shift: "Пн–Сб 07:00–16:00", load: 70 },
      { name: "Нурбол Оспанов", position: "Техник по лифтам (подрядчик)", phone: "+7 717 355 10 44", shift: "По заявкам", load: 41 },
      { name: "Жанна Бектурова", position: "Консьерж домов 4–5", phone: "+7 705 620 41 88", shift: "Сменный 2/2", load: 65 },
    ],
    requestList: [
      { number: "DC-2479", title: "Не открывается шлагбаум на въезде", category: "Парковка", assignee: "Сергей Ким", created: "13.02.2025", status: "Новая", tone: "blue" },
      { number: "DC-2475", title: "Замена камеры в лифте дома 4", category: "Безопасность", assignee: "Мария Ли", created: "12.02.2025", status: "В работе", tone: "purple" },
      { number: "DC-2470", title: "Протечка на кровле дома 2", category: "Кровля", assignee: "Ильдар Сафин", created: "11.02.2025", status: "Ожидает материалов", tone: "orange" },
      { number: "DC-2464", title: "Уборка паркинга после ремонта", category: "Уборка", assignee: "Алия Исаева", created: "09.02.2025", status: "Выполнена", tone: "green" },
      { number: "DC-2456", title: "Настройка видеодомофона", category: "Домофоны", assignee: "Сергей Ким", created: "05.02.2025", status: "Выполнена", tone: "green" },
      { number: "DC-2449", title: "Отопление в холле 12 этажа", category: "Отопление", assignee: "Ильдар Сафин", created: "02.02.2025", status: "Выполнена", tone: "green" },
    ],
    finance: [
      { period: "Февраль 2025", charged: 54800000, collected: 49870000, debt: 4930000, collectionRate: 91 },
      { period: "Январь 2025", charged: 54400000, collected: 50050000, debt: 4350000, collectionRate: 92 },
      { period: "Декабрь 2024", charged: 56200000, collected: 52830000, debt: 3370000, collectionRate: 94 },
      { period: "Ноябрь 2024", charged: 53100000, collected: 48340000, debt: 4760000, collectionRate: 91 },
      { period: "Октябрь 2024", charged: 52400000, collected: 48230000, debt: 4170000, collectionRate: 92 },
    ],
    utilities: [
      { name: "Содержание и ремонт жилья", provider: "Nova Management", tariff: "120 ₸/м²", consumers: "940 кв." },
      { name: "Отопление", provider: "Астана Теплотранзит", tariff: "4 986 ₸/Гкал", consumers: "940 кв." },
      { name: "Холодная вода", provider: "Astana Su Arnasy", tariff: "128 ₸/м³", consumers: "940 кв." },
      { name: "Горячая вода", provider: "Астана Теплотранзит", tariff: "489 ₸/м³", consumers: "940 кв." },
      { name: "Электроэнергия", provider: "Астанаэнергосбыт", tariff: "24,9 ₸/кВт·ч", consumers: "906 кв." },
      { name: "Вывоз ТКО", provider: "ЭКО-Сервис Астана", tariff: "420 ₸/чел.", consumers: "1 890 чел." },
      { name: "Лифтовое хозяйство", provider: "Халык Лифт", tariff: "42 ₸/м²", consumers: "940 кв." },
      { name: "Охрана и видеонаблюдение", provider: "Qorgau Security", tariff: "26 ₸/м²", consumers: "940 кв." },
    ],
    parking: [
      { number: "П-01", apartment: "Д1-34", owner: "А. Мухамедов", car: "Lexus RX 001 OR 01", status: "Занято" },
      { number: "П-02", apartment: "Д1-89", owner: "Д. Абишева", car: "BMW X3 222 OR 01", status: "Занято" },
      { number: "П-03", apartment: "—", owner: "—", car: "—", status: "Свободно" },
      { number: "П-04", apartment: "Д2-205", owner: "М. Сатова", car: "Mercedes GLC 445 OR 01", status: "Занято" },
      { number: "П-05", apartment: "—", owner: "Гостевая зона", car: "—", status: "Резерв" },
      { number: "П-06", apartment: "Д3-66", owner: "Н. Ахметов", car: "Toyota RAV4 630 OR 01", status: "Занято" },
      { number: "П-07", apartment: "—", owner: "Ремонт разметки", car: "—", status: "Недоступно" },
      { number: "П-08", apartment: "Д4-36", owner: "Б. Смагулова", car: "Kia Sorento 771 OR 01", status: "Занято" },
    ],
    cleaning: [
      { zone: "Дома 1–2 · холлы и лифты", employee: "Алия Исаева", schedule: "Ежедневно 07:00", lastDone: "Сегодня 08:30", status: "Выполнено" },
      { zone: "Дома 3–5 · холлы и лифты", employee: "Наталья Соколова", schedule: "Ежедневно 07:00", lastDone: "Сегодня 09:05", status: "Выполнено" },
      { zone: "Внутренний двор и аллея", employee: "Ермек Беков", schedule: "Ежедневно 06:00", lastDone: "Сегодня 07:10", status: "Выполнено" },
      { zone: "Надземный паркинг", employee: "Алексей Ткаченко", schedule: "Пн, Чт 09:00", lastDone: "13.02.2025 11:30", status: "В работе" },
      { zone: "Коммерческий блок (кафе, магазины)", employee: "Гульдана Оспанова", schedule: "Ежедневно 08:00", lastDone: "Вчера 19:00", status: "Запланировано" },
      { zone: "Контейнерная площадка", employee: "Ермек Беков", schedule: "Ежедневно 12:00", lastDone: "Сегодня 12:20", status: "Выполнено" },
    ],
    announcements: [
      { title: "Модернизация видеонаблюдения в доме 4", date: "12.02.2025", audience: "Дом 4 · 120 кв.", views: 132, status: "Опубликовано" },
      { title: "Проверка пожарной сигнализации 18 февраля", date: "10.02.2025", audience: "Все жители · 940 кв.", views: 1684, status: "Опубликовано" },
      { title: "Ремонт шлагбаума на въезде с пр. Кабанбай батыра", date: "09.02.2025", audience: "Владельцы мест", views: 316, status: "Опубликовано" },
      { title: "Благоустройство двора: опрос жителей", date: "03.02.2025", audience: "Все жители", views: 1216, status: "Опубликовано" },
      { title: "Новые тарифы с 1 марта", date: "27.02.2025", audience: "Все жители", views: 0, status: "Черновик" },
    ],
  },

  // ── Qasteev · BI Group, 2024–2026 ──────────────────────────────────

  city: {
    city: "Астана",
    district: "район Есиль",
    developer: "BI Group",
    buildClass: "Бизнес",
    builtYear: "2024–2026",
    totalArea: 124800,
    livingArea: 94200,
    commercialArea: 7320,
    parkingPlaces: 208,
    greenArea: "2,6 га",
    cover: "/complexes_real/qasteev.jpg",
    coverPosition: "center 55%",
    phone: "+7 700 877 00 00",
    email: "qasteev@nova-management.kz",
    workingHours: "Пн–Сб 09:00–19:00",
    entranceCode: "2020#",
    lifts: 18,
    cctv: 74,
    fireSystems: 8,
    intercoms: 10,
    meters: "5 460",
    houses: [
      { number: "Дом 1 · Бухар жырау, 20В", address: "ул. Бухар жырау, 20В", floors: 11, entrances: 2, apartments: 132, year: 2024, lifts: 3, area: 21400, status: "ok", note: "Сдан в IV квартале 2024" },
      { number: "Дом 2 · Бухар жырау, 20Б", address: "ул. Бухар жырау, 20Б", floors: 11, entrances: 2, apartments: 132, year: 2025, lifts: 3, area: 21400, status: "ok", note: "Сдан в I квартале 2025" },
      { number: "Дом 3 · Бухар жырау, 20А", address: "ул. Бухар жырау, 20А", floors: 9, entrances: 2, apartments: 108, year: 2025, lifts: 3, area: 18600, status: "ok", note: "Сдан во II квартале 2025" },
      { number: "Дом 4 · Бухар жырау, 20Г", address: "ул. Бухар жырау, 20Г", floors: 9, entrances: 2, apartments: 108, year: 2025, lifts: 3, area: 18600, status: "attention", note: "Пожарная система: требуется сервис" },
      { number: "Дом 5 · Бухар жырау, 20Д", address: "ул. Бухар жырау, 20Д", floors: 11, entrances: 2, apartments: 120, year: 2026, lifts: 3, area: 22300, status: "ok", note: "Сдача — I квартал 2026" },
      { number: "Дом 6 · Бухар жырау, 20Е", address: "ул. Бухар жырау, 20Е", floors: 11, entrances: 2, apartments: 120, year: 2026, lifts: 3, area: 22300, status: "ok", note: "Сдача — I квартал 2026" },
    ],
    apartmentsList: [
      { number: "1-16", house: "Дом 1", area: 48.6, residents: 2, owner: "Гульмира Байжанова", phone: "+7 701 348 22 90", balance: 0, status: "owner" },
      { number: "1-57", house: "Дом 1", area: 61.3, residents: 3, owner: "Виталий Морозов", phone: "+7 705 112 74 38", balance: -6400, status: "debt" },
      { number: "2-92", house: "Дом 2", area: 55.8, residents: 2, owner: "Айнур Даутова", phone: "+7 747 220 55 14", balance: 0, status: "owner" },
      { number: "2-128", house: "Дом 2", area: 70.4, residents: 4, owner: "Сергей Волков", phone: "+7 702 911 46 27", balance: 0, status: "owner" },
      { number: "3-63", house: "Дом 3", area: 44.9, residents: 1, owner: "Назгуль Айтбаева", phone: "+7 777 118 03 62", balance: 0, status: "tenant" },
      { number: "3-99", house: "Дом 3", area: 58.2, residents: 3, owner: "Бекзат Нурланов", phone: "+7 701 506 31 84", balance: -12800, status: "debt" },
      { number: "4-27", house: "Дом 4", area: 52.4, residents: 2, owner: "Галина Петрова", phone: "+7 705 330 97 21", balance: 0, status: "owner" },
      { number: "4-81", house: "Дом 4", area: 64.8, residents: 3, owner: "Айдос Смаилов", phone: "+7 747 602 11 39", balance: 0, status: "owner" },
      { number: "5-45", house: "Дом 5", area: 48.2, residents: 2, owner: "Мадина Оспанова", phone: "+7 701 875 40 16", balance: 0, status: "owner" },
      { number: "5-90", house: "Дом 5", area: 57.6, residents: 4, owner: "Талгат Ахметов", phone: "+7 705 209 76 04", balance: -3800, status: "debt" },
    ],
    residentsList: [
      { name: "Гульмира Байжанова", apartment: "1-16", phone: "+7 701 348 22 90", type: "owner", since: "2024" },
      { name: "Виталий Морозов", apartment: "1-57", phone: "+7 705 112 74 38", type: "owner", since: "2024" },
      { name: "Айнур Даутова", apartment: "2-92", phone: "+7 747 220 55 14", type: "owner", since: "2025" },
      { name: "Сергей Волков", apartment: "2-128", phone: "+7 702 911 46 27", type: "owner", since: "2025" },
      { name: "Назгуль Айтбаева", apartment: "3-63", phone: "+7 777 118 03 62", type: "tenant", since: "2025" },
      { name: "Бекзат Нурланов", apartment: "3-99", phone: "+7 701 506 31 84", type: "owner", since: "2025" },
      { name: "Галина Петрова", apartment: "4-27", phone: "+7 705 330 97 21", type: "privileged", since: "2025" },
      { name: "Айдос Смаилов", apartment: "4-81", phone: "+7 747 602 11 39", type: "owner", since: "2025" },
      { name: "Мадина Оспанова", apartment: "5-45", phone: "+7 701 875 40 16", type: "owner", since: "2026" },
      { name: "Талгат Ахметов", apartment: "5-90", phone: "+7 705 209 76 04", type: "owner", since: "2026" },
    ],
    staff: [
      { name: "Мадина Сарсенова", position: "Управляющий ЖК", phone: "+7 705 620 09 77", shift: "Пн–Пт 09:00–18:00", load: 69 },
      { name: "Руслан Касымов", position: "Техник", phone: "+7 747 832 14 05", shift: "Пн–Сб 08:00–17:00", load: 81 },
      { name: "Айгуль Бектемирова", position: "Клининг", phone: "+7 702 118 30 46", shift: "Пн–Сб 07:00–16:00", load: 74 },
      { name: "Егор Зайцев", position: "Электрик (подрядчик)", phone: "+7 701 720 55 18", shift: "По заявкам", load: 52 },
      { name: "Асем Нурпеисова", position: "Диспетчер", phone: "+7 705 480 26 33", shift: "Сменный 08:00–20:00", load: 67 },
      { name: "Кайрат Жумагулов", position: "Слесарь-сантехник", phone: "+7 747 118 77 09", shift: "Пн–Сб 08:00–17:00", load: 63 },
    ],
    requestList: [
      { number: "DC-2477", title: "Не работает пожарная сигнализация в доме 4", category: "Безопасность", assignee: "Руслан Касымов", created: "12.02.2025", status: "В работе", tone: "purple" },
      { number: "DC-2472", title: "Перегорела лампа в подъезде 7", category: "Электрика", assignee: "Егор Зайцев", created: "11.02.2025", status: "Новая", tone: "blue" },
      { number: "DC-2467", title: "Протечка в подвале дома 1", category: "Сантехника", assignee: "Кайрат Жумагулов", created: "10.02.2025", status: "Выполнена", tone: "green" },
      { number: "DC-2461", title: "Замена лампы на детской площадке", category: "Благоустройство", assignee: "Егор Зайцев", created: "08.02.2025", status: "Выполнена", tone: "green" },
      { number: "DC-2453", title: "Утепление входной группы дома 3", category: "Ремонт", assignee: "Руслан Касымов", created: "03.02.2025", status: "Ожидает материалов", tone: "orange" },
    ],
    finance: [
      { period: "Февраль 2025", charged: 28400000, collected: 24710000, debt: 3690000, collectionRate: 87 },
      { period: "Январь 2025", charged: 28100000, collected: 24730000, debt: 3370000, collectionRate: 88 },
      { period: "Декабрь 2024", charged: 29200000, collected: 26300000, debt: 2900000, collectionRate: 90 },
      { period: "Ноябрь 2024", charged: 27800000, collected: 23910000, debt: 3890000, collectionRate: 86 },
      { period: "Октябрь 2024", charged: 27100000, collected: 23310000, debt: 3790000, collectionRate: 86 },
    ],
    utilities: [
      { name: "Содержание и ремонт жилья", provider: "Nova Management", tariff: "98 ₸/м²", consumers: "720 кв." },
      { name: "Отопление", provider: "Астана Теплотранзит", tariff: "4 986 ₸/Гкал", consumers: "720 кв." },
      { name: "Холодная вода", provider: "Astana Su Arnasy", tariff: "128 ₸/м³", consumers: "720 кв." },
      { name: "Горячая вода", provider: "Астана Теплотранзит", tariff: "489 ₸/м³", consumers: "720 кв." },
      { name: "Электроэнергия", provider: "Астанаэнергосбыт", tariff: "24,9 ₸/кВт·ч", consumers: "694 кв." },
      { name: "Вывоз ТКО", provider: "ЭКО-Сервис Астана", tariff: "420 ₸/чел.", consumers: "1 420 чел." },
      { name: "Лифтовое хозяйство", provider: "Халык Лифт", tariff: "34 ₸/м²", consumers: "720 кв." },
    ],
    parking: [
      { number: "К-01", apartment: "1-16", owner: "Г. Байжанова", car: "Daewoo Matiz 204 SS 01", status: "Занято" },
      { number: "К-02", apartment: "1-57", owner: "В. Морозов", car: "VAZ 2114 375 SS 01", status: "Занято" },
      { number: "К-03", apartment: "—", owner: "—", car: "—", status: "Свободно" },
      { number: "К-04", apartment: "2-92", owner: "А. Даутова", car: "Hyundai Accent 462 SS 01", status: "Занято" },
      { number: "К-05", apartment: "—", owner: "—", car: "—", status: "Свободно" },
      { number: "К-06", apartment: "2-128", owner: "С. Волков", car: "Renault Logan 518 SS 01", status: "Занято" },
    ],
    cleaning: [
      { zone: "Дом 1 · подъезды 1–2", employee: "Айгуль Бектемирова", schedule: "Ежедневно 07:00", lastDone: "Сегодня 08:15", status: "Выполнено" },
      { zone: "Дом 2 · подъезды 1–2", employee: "Дана Есимова", schedule: "Ежедневно 07:30", lastDone: "Сегодня 09:00", status: "Выполнено" },
      { zone: "Двор и парковка", employee: "Ермек Беков", schedule: "Пн, Ср, Пт 06:30", lastDone: "Вчера 07:40", status: "Просрочено" },
      { zone: "Дома 3–4 · холлы и лифты", employee: "Айгуль Бектемирова", schedule: "Ежедневно 08:00", lastDone: "Сегодня 08:50", status: "В работе" },
    ],
    announcements: [
      { title: "Сервис пожарной сигнализации в доме 4", date: "12.02.2025", audience: "Дом 4 · 108 кв.", views: 214, status: "Опубликовано" },
      { title: "Утепление входных групп — график работ", date: "08.02.2025", audience: "Все жители", views: 684, status: "Опубликовано" },
      { title: "Отчёт управляющего за 2024 год", date: "30.01.2025", audience: "Все жители", views: 912, status: "Опубликовано" },
      { title: "Субботник и высадка деревьев", date: "25.02.2025", audience: "Все жители", views: 0, status: "Черновик" },
    ],
  },
};

// ─── Хранилище карточек ЖК ────────────────────────────────────────────
// Изменения из интерфейса («Редактировать», «Добавить ЖК») сохраняются в
// этом браузере, пока не подключена реальная база данных.
const DETAILS_KEY = "dc-complex-details-v2";

export function loadDetails(): Record<string, ComplexExtra> {
  const merged: Record<string, ComplexExtra> = { ...complexDetailsSeed };
  try {
    const raw = localStorage.getItem(DETAILS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, ComplexExtra>;
      for (const [id, extra] of Object.entries(parsed)) {
        merged[id] = { ...(complexDetailsSeed[id] ?? ({} as ComplexExtra)), ...extra };
      }
    }
  } catch {
    /* повреждённые данные — показываем исходный каталог */
  }
  return merged;
}

const detailsStore: Record<string, ComplexExtra> = loadDetails();

function persistDetails() {
  try {
    localStorage.setItem(DETAILS_KEY, JSON.stringify(detailsStore));
  } catch {
    /* переполнение хранилища не должно ронять интерфейс */
  }
}

/** Карточка ЖК по идентификатору (с учётом правок из интерфейса). */
export function getComplexExtra(id: string): ComplexExtra {
  return detailsStore[id];
}

/** Сохранить правки карточки ЖК. */
export function saveComplexExtra(id: string, patch: Partial<ComplexExtra>): ComplexExtra {
  detailsStore[id] = { ...detailsStore[id], ...patch };
  persistDetails();
  return detailsStore[id];
}

/** Зарегистрировать карточку только что созданного ЖК. */
export function registerComplexExtra(id: string, extra: ComplexExtra): ComplexExtra {
  detailsStore[id] = extra;
  persistDetails();
  return extra;
}

/** Чтение карточек карточки ЖК из интерфейса. */
export const complexExtras: Record<string, ComplexExtra> = complexDetailsSeed;
