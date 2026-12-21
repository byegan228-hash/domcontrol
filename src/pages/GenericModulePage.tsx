import { useState } from "react";
import { Icon } from "../components/Icon";
import { Badge, PageHeader } from "../components/ui";

const labels: Record<string, [string, string]> = {
  companies: ["Управляющие компании", "Организации, подключённые к платформе"],
  users: ["Пользователи", "Учётные записи жителей и сотрудников"],
  permissions: ["Роли и права доступа", "Матрица разрешений платформы"],
  audit: ["Журнал действий", "Системные события и действия пользователей"],
  employees: ["Сотрудники", "Команда, смены и текущая загрузка"],
  managers: ["Управляющие", "Ответственные руководители жилых комплексов"],
  residents: ["Жители", "Собственники и пользователи помещений"],
  analytics: ["Аналитика", "Сравнительные показатели эффективности"],
  reports: ["Отчёты", "Регламентная и управленческая отчётность"],
  utilities: ["Коммунальные услуги", "Тарифы, показания и поставщики"],
  announcements: ["Объявления", "Информирование жителей"],
  profile: ["Профиль пользователя", "Персональные данные и настройки аккаунта"],
  settings: ["Настройки", "Параметры рабочего пространства"],
  history: ["История работ", "Завершённые задания сотрудника"],
};

interface Row {
  id: number;
  name: string;
  category: string;
  updated: string;
  status: "Активен" | "Проверка";
}

function makeRows(title: string): Row[] {
  return Array.from({ length: 7 }, (_, index) => ({
    id: index + 1,
    name: `${title} · запись ${index + 1}`,
    category: "Nova Management",
    updated: `${index + 1} ч назад`,
    status: index % 4 === 0 ? "Проверка" : "Активен",
  }));
}

export function GenericModulePage({
  page,
  onActionClick,
}: {
  page: string;
  onActionClick?: (page: string) => void;
}) {
  const [title, description] = labels[page] || ["Рабочий раздел", "Актуальные данные системы"];
  const [items, setItems] = useState<Row[]>(() => makeRows(title));
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState("Nova Management");
  const canAdd = ["companies", "users", "employees", "announcements", "residents"].includes(page);

  const visible = items.filter((item) => {
    const matchesQuery = `${item.name}${item.category}`
      .toLowerCase()
      .includes(query.toLowerCase());
    const matchesStatus = statusFilter === "all" || item.status === statusFilter;
    return matchesQuery && matchesStatus;
  });

  const toggleStatus = (id: number) =>
    setItems((current) =>
      current.map((item) =>
        item.id === id
          ? { ...item, status: item.status === "Активен" ? "Проверка" : "Активен" }
          : item,
      ),
    );

  const addItem = (event: React.FormEvent) => {
    event.preventDefault();
    if (!newName.trim()) return;
    setItems((current) => [
      {
        id: Math.max(0, ...current.map((item) => item.id)) + 1,
        name: newName.trim(),
        category: newCategory.trim() || "Nova Management",
        updated: "Только что",
        status: "Активен",
      },
      ...current,
    ]);
    setNewName("");
    setNewCategory("Nova Management");
    setAdding(false);
  };

  return (
    <>
      <PageHeader
        eyebrow="DOMCONTROL"
        title={title}
        description={description}
        action={canAdd ? "Добавить" : undefined}
        onAction={() =>
          page === "residents" || page === "users" ? onActionClick?.("register") : setAdding(true)
        }
      />
      <div className="generic-grid">
        <div className="card generic-card">
          <div className="generic-icon">
            <Icon name="chart" />
          </div>
          <h3>Операционная сводка</h3>
          <p>Актуальные данные по всем связанным объектам</p>
          <div className="metric-big">
            92,4% <span>+4,2%</span>
          </div>
        </div>
        <div className="card generic-card">
          <div className="generic-icon">
            <Icon name="users" />
          </div>
          <h3>Распределение</h3>
          <p>Структура и показатели за текущий период</p>
          <div className="fake-list">
            {[1, 2, 3, 4].map((item) => (
              <div key={item}>
                <i style={{ width: `${90 - item * 11}%` }} />
                <span>{96 - item * 4}%</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card generic-card">
          <div className="generic-icon">
            <Icon name="clock" />
          </div>
          <h3>Последние изменения</h3>
          <p>Журнал действий и контроль качества</p>
          <div className="fake-list">
            {[1, 2, 3, 4].map((item) => (
              <div key={item}>
                <i style={{ width: `${80 - item * 8}%` }} />
                <span>{item + 2} ч</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <section className="card module-table">
        <div className="card-head">
          <div>
            <h3>{title}</h3>
            <p>{visible.length} записей · нажмите на строку, чтобы изменить статус</p>
          </div>
          <button className={filtersOpen ? "btn primary" : "btn secondary"} onClick={() => setFiltersOpen(!filtersOpen)}>
            <Icon name="filter" />
            Поиск и фильтры
          </button>
        </div>
        <div className="resident-segmented generic-tabs">
          {["all", "Активен", "Проверка"].map((value) => (
            <button
              key={value}
              className={statusFilter === value ? "active" : ""}
              onClick={() => setStatusFilter(value)}
            >
              {value === "all" ? "Все" : value}
            </button>
          ))}
        </div>
        {filtersOpen && (
          <div className="table-tools generic-tools">
            <div className="table-search">
              <Icon name="search" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Поиск по названию или категории..."
              />
            </div>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="all">Все статусы</option>
              <option value="Активен">Активен</option>
              <option value="Проверка">Проверка</option>
            </select>
            <button
              className="link-button"
              onClick={() => {
                setQuery("");
                setStatusFilter("all");
              }}
            >
              Сбросить
            </button>
          </div>
        )}
        <div className="simple-data">
          <div className="simple-row head">
            <span>НАЗВАНИЕ</span>
            <span>КАТЕГОРИЯ</span>
            <span>ОБНОВЛЕНО</span>
            <span>СТАТУС</span>
          </div>
          {visible.map((item) => (
            <button
              type="button"
              className="simple-row as-button"
              key={item.id}
              onClick={() => toggleStatus(item.id)}
              title="Нажмите, чтобы изменить статус"
            >
              <b>{item.name}</b>
              <span>{item.category}</span>
              <span>{item.updated}</span>
              <Badge tone={item.status === "Проверка" ? "orange" : "green"}>{item.status}</Badge>
            </button>
          ))}
          {visible.length === 0 && (
            <div className="simple-row">
              <b>Ничего не найдено</b>
              <span>Измените фильтры</span>
              <span>—</span>
              <Badge tone="gray">Пусто</Badge>
            </div>
          )}
        </div>
      </section>

      {adding && (
        <div className="modal-backdrop" onMouseDown={() => setAdding(false)}>
          <form className="confirm-modal card generic-add" onMouseDown={(e) => e.stopPropagation()} onSubmit={addItem}>
            <h2>Добавить: {title}</h2>
            <p>Новая запись сохранится в этом браузере и появится в таблице.</p>
            <label>
              Название
              <input
                autoFocus
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                placeholder="Например, ЖК «Комфорт Сити»"
              />
            </label>
            <label>
              Категория
              <input
                value={newCategory}
                onChange={(event) => setNewCategory(event.target.value)}
                placeholder="Nova Management"
              />
            </label>
            <div>
              <button type="button" className="btn secondary" onClick={() => setAdding(false)}>
                Отмена
              </button>
              <button className="btn primary">Добавить</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
