import { useState } from "react";
import { roleNames, translate } from "../localization/i18n";
import { useAppStore } from "../store/AppStore";
import { roleNavigation } from "../roles/navigation";
import { Icon } from "../components/Icon";
import type { IconName } from "../components/Icon";
import { InstallButton } from "../components/InstallButton";
import { initials } from "../auth/accounts";
import { complexes } from "../data/demo";

export function AppLayout({
  page,
  setPage,
  onLogout,
  onMobile,
  children,
}: {
  page: string;
  setPage: (page: string) => void;
  onLogout: () => void;
  onMobile: () => void;
  children: React.ReactNode;
}) {
  const {
    user,
    role,
    language,
    setLanguage,
    theme,
    setTheme,
    notifications,
    markNotification,
    requests,
  } = useAppStore();
  const displayName = user ? `${user.firstName} ${user.lastName}`.trim() : "";
  const avatarText = user ? initials(user) : "";
  const homeComplex = role === "resident" && user?.complexId
    ? `ЖК «${complexes.find((item) => item.id === user.complexId)?.name ?? "ЖК"}»`
    : "";
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [rolesOpen, setRolesOpen] = useState(false);
  const [noticesOpen, setNoticesOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const unread = notifications.filter((item) => !item.read).length;
  const requestCount =
    role === "technician"
      ? requests.filter((item) => item.assigneeId === "emp-1").length
      : role === "resident"
        ? requests.filter((item) => item.residentId === user?.id).length
        : requests.length;
  const navigate = (target: string) => {
    setPage(target);
    setMobileMenu(false);
  };

  // Поиск по разделам и действиям — помогает найти любую кнопку в приложении.
  const searchIndex: { title: string; hint: string; page: string; icon: IconName }[] = [
    ...roleNavigation[role].map((item) => ({
      title: translate(language, item.label),
      hint: "Раздел",
      page: item.id,
      icon: item.icon,
    })),
    { title: "Создать заявку", hint: "Действие", page: "create-request", icon: "plus" },
    { title: "О компании", hint: "Информация", page: "about", icon: "building" },
    { title: "Частые вопросы", hint: "Помощь", page: "faq", icon: "message" },
    { title: "Настройки", hint: "Аккаунт", page: "settings", icon: "settings" },
    { title: "Политика конфиденциальности", hint: "Документ", page: "privacy", icon: "shield" },
    { title: "Мои платежи", hint: "Оплата", page: "finance", icon: "wallet" },
    ...complexes.slice(0, 8).map((item) => ({
      title: `ЖК «${item.name}»`,
      hint: item.address,
      page: `complex:${item.id}`,
      icon: "home" as IconName,
    })),
  ];
  const searchResults = search.trim()
    ? searchIndex.filter((item) =>
        `${item.title}${item.hint}`.toLowerCase().includes(search.trim().toLowerCase()),
      )
    : [];
  const sidebar = (
    <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>
      <button
        className="brand brand-button"
        onClick={() => navigate("dashboard")}
        title={language === "RU" ? "На главную" : "Басты бетке"}
      >
        <div className="brandmark">
          <Icon name="building" size={20} />
        </div>
        {!collapsed && <b>DomControl</b>}
      </button>
      <nav>
        <label>
          {collapsed
            ? language === "RU"
              ? "РАБОЧЕЕ"
              : "ЖҰМЫС"
            : language === "RU"
              ? "РАБОЧЕЕ ПРОСТРАНСТВО"
              : "ЖҰМЫС КЕҢІСТІГІ"}
        </label>
        {roleNavigation[role].map((item) => (
          <button
            key={item.id}
            className={page === item.id || page.split(":")[0] === item.id ? "active" : ""}
            onClick={() => navigate(item.id)}
            title={collapsed ? translate(language, item.label) : undefined}
          >
            <Icon name={item.icon} />
            {!collapsed && <span>{translate(language, item.label)}</span>}
            {item.id === "requests" && <em>{requestCount}</em>}
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <InstallButton collapsed={collapsed} />
        {!collapsed && (
          <div className="sidebar-theme">
            <button
              className={theme === "light" ? "active" : ""}
              onClick={() => setTheme("light")}
              title={language === "RU" ? "Светлая тема" : "Ашық тақырып"}
            >
              ☀ {language === "RU" ? "Светлая" : "Ашық"}
            </button>
            <button
              className={theme === "dark" ? "active" : ""}
              onClick={() => setTheme("dark")}
              title={language === "RU" ? "Тёмная тема" : "Қараңғы тақырып"}
            >
              ☾ {language === "RU" ? "Тёмная" : "Қараңғы"}
            </button>
          </div>
        )}
        <button
          className="collapse-btn"
          onClick={() => setCollapsed(!collapsed)}
          title={collapsed ? (language === "RU" ? "Развернуть меню" : "Мәзірді ашу") : undefined}
        >
          <Icon name="chevron" />
          {!collapsed && <span>{language === "RU" ? "Свернуть меню" : "Мәзірді жинау"}</span>}
        </button>
      </div>
    </aside>
  );

  return (
    <div className="app-shell">
      <div
        className={`sidebar-mobile ${mobileMenu ? "open" : ""}`}
        onClick={() => setMobileMenu(false)}
      >
        {sidebar}
      </div>
      <div className="desktop-sidebar">{sidebar}</div>
      <div className={`main-shell ${collapsed ? "main-collapsed" : ""}`}>
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setMobileMenu(true)}>
            <Icon name="menu" />
          </button>
          <div className="global-search">
            <Icon name="search" />
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setSearchOpen(true);
              }}
              onFocus={() => setSearchOpen(true)}
              onKeyDown={(event) => {
                if (event.key === "Escape") setSearchOpen(false);
                if (event.key === "Enter" && searchResults.length > 0) {
                  navigate(searchResults[0].page);
                  setSearch("");
                  setSearchOpen(false);
                }
              }}
              placeholder={language === "RU" ? "Поиск по системе..." : "Жүйе бойынша іздеу..."}
            />
            <kbd>⌘ K</kbd>
            {searchOpen && search.trim() && (
              <div className="search-results">
                {searchResults.length === 0 && (
                  <p className="search-empty">Ничего не найдено — попробуйте «заявки» или «платежи»</p>
                )}
                {searchResults.map((item) => (
                  <button
                    key={item.page + item.title}
                    onClick={() => {
                      navigate(item.page);
                      setSearch("");
                      setSearchOpen(false);
                    }}
                  >
                    <Icon name={item.icon} size={15} />
                    <span>
                      <b>{item.title}</b>
                      <small>{item.hint}</small>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="top-actions">
            <div className="lang">
              <button className={language === "RU" ? "on" : ""} onClick={() => setLanguage("RU")}>
                RU
              </button>
              <button className={language === "KZ" ? "on" : ""} onClick={() => setLanguage("KZ")}>
                KZ
              </button>
            </div>
            <button
              className="icon-button notification"
              onClick={() => setNoticesOpen(!noticesOpen)}
            >
              <Icon name="bell" />
              {unread > 0 && <i />}
            </button>
            <div className="profile" onClick={() => setRolesOpen(!rolesOpen)}>
              <div className="avatar">{avatarText}</div>
              <div>
                <b>{displayName}</b>
                <span>{roleNames[language][role]}</span>
              </div>
              <Icon name="chevron" size={14} />
            </div>
          </div>
        </header>
        {noticesOpen && (
          <div className="popover notifications">
            <div className="popover-head">
              <b>{translate(language, "notifications")}</b>
              <button className="link-button" onClick={() => markNotification()}>
                Прочитать все
              </button>
            </div>
            {notifications.slice(0, 5).map((item) => (
              <button
                className={`notice notice-button ${item.read ? "" : "unread"}`}
                key={item.id}
                onClick={() => {
                  markNotification(item.id);
                  if (item.target) navigate(item.target);
                  setNoticesOpen(false);
                }}
              >
                <div className="notice-icon">
                  <Icon
                    name={
                      item.type === "payment"
                        ? "wallet"
                        : item.type === "message"
                          ? "message"
                          : "bell"
                    }
                    size={16}
                  />
                </div>
                <div>
                  <b>{item.title}</b>
                  <p>{item.text}</p>
                </div>
                <time>{item.date}</time>
              </button>
            ))}
          </div>
        )}
        {rolesOpen && (
          <div className="popover role-menu">
            <small>{language === "RU" ? "УЧЁТНАЯ ЗАПИСЬ" : "ЕСЕП ЖАЗБАСЫ"}</small>
            <div className="account-card">
              <div className="avatar">{avatarText}</div>
              <div>
                <b>{displayName}</b>
                <span>{roleNames[language][role]}</span>
                <em>{user?.email}</em>
              </div>
            </div>
            <button
              className="menu-row"
              onClick={() => {
                setRolesOpen(false);
                navigate(role === "resident" ? "resident-profile" : "profile");
              }}
            >
              <span>{language === "RU" ? "Мой профиль" : "Менің профилім"}</span>
              <Icon name="user" size={15} />
            </button>
            <button
              className="menu-row"
              onClick={() => {
                setRolesOpen(false);
                navigate("settings");
              }}
            >
              <span>{language === "RU" ? "Настройки" : "Параметрлер"}</span>
              <Icon name="settings" size={15} />
            </button>
            <button
              className="menu-row"
              onClick={() => {
                setRolesOpen(false);
                navigate("about");
              }}
            >
              <span>{translate(language, "about")}</span>
              <Icon name="building" size={15} />
            </button>
            <button
              className="menu-row"
              onClick={() => {
                setRolesOpen(false);
                navigate("faq");
              }}
            >
              <span>{translate(language, "faq")}</span>
              <Icon name="message" size={15} />
            </button>
            <button
              className="menu-row"
              onClick={() => {
                setRolesOpen(false);
                navigate("feedback");
              }}
            >
              <span>{language === "RU" ? "Обратная связь" : "Кері байланыс"}</span>
              <Icon name="message" size={15} />
            </button>
            <button
              className="menu-row"
              onClick={() => {
                setRolesOpen(false);
                navigate("privacy");
              }}
            >
              <span>{translate(language, "privacy")}</span>
              <Icon name="shield" size={15} />
            </button>
            <button className="logout-row" onClick={onLogout}>
              <span>{language === "RU" ? "Выйти из аккаунта" : "Аккаунттан шығу"}</span>
              <Icon name="logout" size={15} />
            </button>
          </div>
        )}
        <main className="workspace">{children}</main>
      </div>
      {role === "resident" && (
        <button className="mobile-preview" onClick={onMobile}>
          <Icon name="user" />
          Как на телефоне
        </button>
      )}
    </div>
  );
}
