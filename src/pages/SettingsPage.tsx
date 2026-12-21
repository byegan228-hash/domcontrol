import { useRef, useState } from "react";
import { complexes } from "../data/demo";
import { getComplexExtra } from "../data/complexDetails";
import { useAppStore } from "../store/AppStore";
import { Icon } from "../components/Icon";
import { Badge, PageHeader } from "../components/ui";
import { ResidentModal } from "./ResidentHome";
import { InstallButton, OfflineBadge } from "../components/InstallButton";
import { exportBackup, importBackup } from "../store/AppStore";

/**
 * Настройки учётной записи: профиль, тема, язык, безопасность.
 * Доступны каждой роли из профиля пользователя и из бокового меню.
 */
export function SettingsPage() {
  const { user, theme, setTheme, language, setLanguage, logout, updateProfile, changePassword } =
    useAppStore();
  const [tab, setTab] = useState<"profile" | "appearance" | "security">("profile");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [passwords, setPasswords] = useState({ current: "", next: "", repeat: "" });
  const [passwordError, setPasswordError] = useState("");
  const [form, setForm] = useState({
    firstName: user?.firstName ?? "",
    lastName: user?.lastName ?? "",
    phone: user?.phone ?? "",
    email: user?.email ?? "",
    apartment: user?.apartment ?? "",
  });

  const saveProfile = async () => {
    setSaving(true);
    setProfileError("");
    const result = await updateProfile({
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      apartment: form.apartment.trim() || undefined,
    });
    setSaving(false);
    if (result.ok) {
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2500);
    } else {
      setProfileError(result.error ?? "Не удалось сохранить");
    }
  };

  const savePassword = async () => {
    setPasswordError("");
    if (passwords.next !== passwords.repeat) {
      setPasswordError("Пароли не совпадают");
      return;
    }
    const result = await changePassword(passwords.current, passwords.next);
    if (result.ok) {
      setPasswordOpen(false);
      setPasswords({ current: "", next: "", repeat: "" });
    } else {
      setPasswordError(result.error ?? "Не удалось изменить пароль");
    }
  };

  const complex = complexes.find((item) => item.id === user?.complexId);
  const extra = complex ? getComplexExtra(complex.id) : undefined;

  return (
    <>
      <PageHeader
        eyebrow="АККАУНТ"
        title="Настройки"
        description="Профиль, тема оформления, язык и безопасность"
      />

      <div className="resident-segmented settings-tabs">
        <button className={tab === "profile" ? "active" : ""} onClick={() => setTab("profile")}>
          Профиль
        </button>
        <button className={tab === "appearance" ? "active" : ""} onClick={() => setTab("appearance")}>
          Оформление и язык
        </button>
        <button className={tab === "security" ? "active" : ""} onClick={() => setTab("security")}>
          Безопасность
        </button>
      </div>

      {tab === "profile" && (
        <section className="card resident-panel">
          <div className="card-head">
            <div>
              <h3>Личные данные</h3>
              <p>Используются только для работы приложения</p>
            </div>
          </div>
          <div className="form-grid settings-form">
            <label>
              Имя
              <input
                value={form.firstName}
                onChange={(event) => setForm({ ...form, firstName: event.target.value })}
              />
            </label>
            <label>
              Фамилия
              <input
                value={form.lastName}
                onChange={(event) => setForm({ ...form, lastName: event.target.value })}
              />
            </label>
            <label>
              Телефон
              <input
                value={form.phone}
                onChange={(event) => setForm({ ...form, phone: event.target.value })}
              />
            </label>
            <label>
              Электронная почта
              <input
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
              />
            </label>
            {user?.apartment !== undefined && (
              <label>
                Квартира
                <input
                  value={form.apartment}
                  onChange={(event) => setForm({ ...form, apartment: event.target.value })}
                />
              </label>
            )}
            {complex && (
              <label>
                Жилой комплекс
                <input defaultValue={`ЖК «${complex.name}»`} readOnly />
              </label>
            )}
            <label>
              Роль
              <input defaultValue={user?.position ?? ""} readOnly />
            </label>
          </div>
          <div className="resident-form-actions">
            <button className="btn primary" onClick={saveProfile} disabled={saving}>
              <Icon name="check" /> {saving ? "Сохранение..." : "Сохранить"}
            </button>
            {saved && <span className="settings-saved">Сохранено</span>}
            {profileError && <span className="settings-error">{profileError}</span>}
          </div>
          {extra && (
            <p className="resident-hint">
              Офис УК: {extra.phone} · {extra.workingHours}
            </p>
          )}
        </section>
      )}

      {tab === "appearance" && (
        <section className="card resident-panel resident-settings">
          <div className="resident-setting-row">
            <div>
              <b>Тема</b>
              <span>Светлая или тёмная страница на всех разделах</span>
            </div>
            <div className="settings-switch">
              <button className={theme === "light" ? "active" : ""} onClick={() => setTheme("light")}>
                ☀ Светлая
              </button>
              <button className={theme === "dark" ? "active" : ""} onClick={() => setTheme("dark")}>
                ☾ Тёмная
              </button>
            </div>
          </div>
          <div className="resident-setting-row">
            <div>
              <b>Язык</b>
              <span>Русский или казахский</span>
            </div>
            <div className="settings-switch">
              <button className={language === "RU" ? "active" : ""} onClick={() => setLanguage("RU")}>
                Русский
              </button>
              <button className={language === "KZ" ? "active" : ""} onClick={() => setLanguage("KZ")}>
                Қазақша
              </button>
            </div>
          </div>
          <p className="resident-hint">
            Настройки сохраняются на этом устройстве и остаются после перезагрузки и выхода.
          </p>
        </section>
      )}

      {(tab === "appearance" || tab === "security") && <OfflineSection />}

      {tab === "security" && (
        <section className="card resident-panel">
          <div className="card-head">
            <div>
              <h3>Безопасность</h3>
              <p>Пароль и доступ к аккаунту</p>
            </div>
          </div>
          <div className="resident-setting-row">
            <div>
              <b>Пароль</b>
              <span>Рекомендуем менять раз в 6 месяцев</span>
            </div>
            <button className="btn secondary" onClick={() => setPasswordOpen(true)}>
              Изменить пароль
            </button>
          </div>
          <div className="resident-setting-row">
            <div>
              <b>Последний вход</b>
              <span>Аккаунт {user?.email}</span>
            </div>
            <Badge tone="green">Активен</Badge>
          </div>
          <div className="resident-setting-row">
            <div>
              <b>Выйти из аккаунта</b>
              <span>На этом устройстве</span>
            </div>
            <button className="btn ghost" onClick={logout}>
              <Icon name="logout" /> Выйти
            </button>
          </div>
        </section>
      )}

      {passwordOpen && (
        <ResidentModal
          title="Изменить пароль"
          submit="Сохранить"
          onClose={() => setPasswordOpen(false)}
          onSubmit={savePassword}
        >
          <label className="resident-field">
            Текущий пароль
            <input
              type="password"
              value={passwords.current}
              onChange={(event) => setPasswords({ ...passwords, current: event.target.value })}
              placeholder="••••••"
            />
          </label>
          <label className="resident-field">
            Новый пароль
            <input
              type="password"
              value={passwords.next}
              onChange={(event) => setPasswords({ ...passwords, next: event.target.value })}
              placeholder="Минимум 6 символов"
            />
          </label>
          <label className="resident-field">
            Повторите новый пароль
            <input
              type="password"
              value={passwords.repeat}
              onChange={(event) => setPasswords({ ...passwords, repeat: event.target.value })}
              placeholder="Минимум 6 символов"
            />
          </label>
          {passwordError && <p className="form-error">{passwordError}</p>}
          <p className="resident-hint">
            Пароль сохраняется в базе и будет действовать на сайте, Android и Windows.
          </p>
        </ResidentModal>
      )}
    </>
  );
}

/** Политика конфиденциальности — нужна жителям и УК. */
export function PrivacyPage({ onBack }: { onBack: () => void }) {
  return (
    <>
      <button className="back" onClick={onBack}>
        ← Назад
      </button>
      <PageHeader
        eyebrow="ДОКУМЕНТЫ"
        title="Политика конфиденциальности"
        description="Как мы храним и используем персональные данные жителей"
      />
      <section className="card legal-doc">
        <h3>1. Какие данные мы собираем</h3>
        <p>
          Имя, фамилия, телефон, электронная почта, адрес квартиры и жилого комплекса, показания
          счётчиков, история заявок и платежей.
        </p>
        <h3>2. Зачем они нужны</h3>
        <p>
          Для ведения лицевого счёта, начисления и оплаты коммунальных услуг, обработки заявок и
          связи с жителями, ведения общей документации дома.
        </p>
        <h3>3. Кто имеет доступ</h3>
        <p>
          Сотрудники вашей управляющей компании — в объёме, необходимом для работы. Жители видят
          только свои данные. Доступ третьих лиц без согласия или требования закона не
          предоставляется.
        </p>
        <h3>4. Сколько храним</h3>
        <p>
          Данные хранятся весь период действия договора управления и в течение срока,
          установленного законодательством Республики Казахстан.
        </p>
        <h3>5. Права жителя</h3>
        <p>
          Вы можете запросить копию своих данных, исправить неточности или отозвать согласие,
          написав в управляющую компанию.
        </p>
        <h3>6. Безопасность</h3>
        <p>
          Пароль хранится в защищённом виде, доступ к кабинету — только по вашему логину. Не
          передавайте пароль третьим лицам.
        </p>
        <small>
          Демонстрационная версия: это образец документа. Перед запуском для реальных жителей
          политику согласуйте с юристом и опубликуйте в приложении.
        </small>
      </section>
    </>
  );
}


/** Установка на устройство, офлайн-статус и резервная копия данных. */
export function OfflineSection() {
  const [message, setMessage] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const saveBackup = () => {
    const blob = new Blob([exportBackup()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `domcontrol-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setMessage("Резервная копия сохранена в загрузки");
  };

  const restore = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = importBackup(String(reader.result));
      setMessage(
        result.ok
          ? `Восстановлено разделов: ${result.keys}. Перезагрузите приложение.`
          : (result.error ?? "Не удалось восстановить"),
      );
    };
    reader.readAsText(file);
  };

  return (
    <section className="card resident-panel offline-section">
      <div className="card-head">
        <div>
          <h3>Приложение и офлайн-режим</h3>
          <p>Работает на компьютере и телефоне без интернета</p>
        </div>
        <OfflineBadge />
      </div>

      <div className="resident-setting-row">
        <div>
          <b>Скачать приложение</b>
          <span>Файл DomControl.html — работает без интернета и сервера</span>
        </div>
        <InstallButton />
      </div>

      <div className="resident-setting-row">
        <div>
          <b>Резервная копия данных</b>
          <span>Заявки, платежи и настройки — в один файл</span>
        </div>
        <div className="offline-buttons">
          <button className="btn secondary" onClick={saveBackup}>
            <Icon name="download" /> Скачать копию
          </button>
          <button className="btn secondary" onClick={() => fileRef.current?.click()}>
            <Icon name="file" /> Восстановить
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) restore(file);
            }}
          />
        </div>
      </div>

      <p className="resident-hint">
        Данные хранятся на этом устройстве. Встроенная память приложения работает без сети —
        открывайте DomControl даже в самолёте или при отключённом интернете.
      </p>
      {message && <p className="settings-saved">{message}</p>}
    </section>
  );
}

/** Профиль сотрудника: данные аккаунта и настройки оформления. */
export function StaffProfilePage() {
  const { user, theme, setTheme, language, setLanguage, logout } = useAppStore();
  const complex = complexes.find((item) => item.id === user?.complexId);
  return (
    <>
      <PageHeader
        eyebrow="ПРОФИЛЬ"
        title={`${user?.firstName ?? ""} ${user?.lastName ?? ""}`}
        description={user?.position ?? ""}
      />
      <div className="staff-profile">
        <section className="card resident-panel">
          <div className="resident-profile-head">
            <span className="resident-avatar">
              {(user?.firstName?.[0] ?? "") + (user?.lastName?.[0] ?? "")}
            </span>
            <div>
              <b>
                {user?.firstName} {user?.lastName}
              </b>
              <span>{user?.position}</span>
              <span>{user?.email}</span>
            </div>
          </div>
          <div className="resident-profile-fields">
            <div>
              <span>Телефон</span>
              <b>{user?.phone ?? "—"}</b>
            </div>
            <div>
              <span>Роль</span>
              <b>{user?.position ?? "—"}</b>
            </div>
            {complex && (
              <div>
                <span>Жилой комплекс</span>
                <b>ЖК «{complex.name}»</b>
              </div>
            )}
            <div>
              <span>Электронная почта</span>
              <b>{user?.email ?? "—"}</b>
            </div>
          </div>
          <div className="resident-profile-actions">
            <button className="btn ghost" onClick={logout}>
              <Icon name="logout" /> Выйти
            </button>
          </div>
        </section>

        <section className="card resident-panel resident-settings">
          <h3>Оформление</h3>
          <div className="resident-setting-row">
            <div>
              <b>Тема</b>
              <span>Светлая или тёмная страница</span>
            </div>
            <div className="settings-switch">
              <button className={theme === "light" ? "active" : ""} onClick={() => setTheme("light")}>
                ☀ Светлая
              </button>
              <button className={theme === "dark" ? "active" : ""} onClick={() => setTheme("dark")}>
                ☾ Тёмная
              </button>
            </div>
          </div>
          <div className="resident-setting-row">
            <div>
              <b>Язык</b>
              <span>Русский или казахский</span>
            </div>
            <div className="settings-switch">
              <button className={language === "RU" ? "active" : ""} onClick={() => setLanguage("RU")}>
                Русский
              </button>
              <button className={language === "KZ" ? "active" : ""} onClick={() => setLanguage("KZ")}>
                Қазақша
              </button>
            </div>
          </div>
        </section>

        <OfflineSection />
      </div>
    </>
  );
}
