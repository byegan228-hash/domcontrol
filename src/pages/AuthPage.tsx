import { useEffect, useState } from "react";
import { Icon } from "../components/Icon";
import { demoAccounts, demoPasswordHint, type DemoAccount } from "../auth/accounts";
import { roleNames } from "../localization/i18n";
import { useAppStore } from "../store/AppStore";
import { supabase, supabaseEnabled, authErrorMessage } from "../lib/supabase";
import { useServerSession } from "../auth/useServerSession";
import { api, apiEnabled } from "../lib/api";
import { complexes } from "../data/demo";

type AuthView = "login" | "register" | "forgot" | "success";

export function AuthPage({ onSignedIn }: { onSignedIn?: () => void }) {
  const { login, register } = useAppStore();
  const signedIn =
    onSignedIn ??
    (() => {
      window.location.reload();
    });
  const [busy, setBusy] = useState(false);
  const [accounts, setAccounts] = useState(demoAccounts);
  const [mode, setMode] = useState<"demo" | "server">(supabaseEnabled ? "server" : "demo");
  const server = useServerSession();
  const [view, setView] = useState<AuthView>("login");
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    lastName: "",
    phone: "",
    email: "director@domcontrol.kz",
    password: "demo1234",
    confirm: "",
    complex: "",
    apartment: "",
  });
  const update = (key: string, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  // Имена в демо-карточках берём из базы: если пользователь поменял
  // имя или фамилию в настройках, на экране входа они обновятся.
  useEffect(() => {
    if (!apiEnabled) return;
    let active = true;
    api
      .demoAccounts()
      .then((data) => {
        if (!active) return;
        setAccounts(
          demoAccounts.map((account) => {
            const live = data.accounts.find((item) => item.email === account.email);
            return live
              ? {
                  ...account,
                  email: live.email,
                  firstName: live.firstName,
                  lastName: live.lastName,
                  position: live.position ?? account.position,
                }
              : account;
          }),
        );
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  // Серверная авторизация: сохраняем сессию и обновляем страницу,
  // дальше AppStore подхватит профиль из Supabase.
  useEffect(() => {
    if (server.enabled && !server.loading && server.profile) {
      window.location.reload();
    }
  }, [server.enabled, server.loading, server.profile]);

  const fillDemo = (account: DemoAccount) => {
    setError("");
    setView("login");
    setForm((current) => ({
      ...current,
      email: account.email,
      password: account.password,
    }));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (view === "login") {
      if (mode === "server" && supabase) {
        const client = supabase;
        setBusy(true);
        client.auth
          .signInWithPassword({
            email: form.email.trim().toLowerCase(),
            password: form.password.trim(),
          })
          .then(async ({ error: authError }) => {
            if (authError) {
              setError(authErrorMessage(authError));
              return;
            }
            const { data: session } = await client.auth.getSession();
            if (!session.session) {
              setError("Не удалось получить сессию. Попробуйте ещё раз");
              return;
            }
            signedIn();
          })
          .finally(() => setBusy(false));
        return;
      }
      const result = await login(form.email.trim().toLowerCase(), form.password.trim());
      if (!result.ok) setError(result.error ?? "Не удалось войти");
      return;
    }
    if (view === "forgot") {
      setView("success");
      return;
    }
    if (
      !form.name ||
      !form.lastName ||
      !form.phone ||
      !form.email ||
      !form.password ||
      !form.complex ||
      !form.apartment
    ) {
      setError("Заполните все обязательные поля");
      return;
    }
    if (form.password !== form.confirm) {
      setError("Пароли не совпадают");
      return;
    }
    if (form.password.length < 6) {
      setError("Пароль должен быть не короче 6 символов");
      return;
    }
    if (mode === "server" && supabase) {
      const client = supabase;
      setBusy(true);
      client.auth
        .signUp({
          email: form.email.trim().toLowerCase(),
          password: form.password,
          options: {
            data: {
              first_name: form.name,
              last_name: form.lastName,
              phone: form.phone,
              role: "resident",
              apartment: form.apartment,
              complex_id:
                complexes.find((complex) => complex.name === form.complex)?.id ?? "comfort",
            },
          },
        })
        .then(async ({ error: authError, data }) => {
          if (authError) {
            setError(authErrorMessage(authError));
            return;
          }
          if (data.session) {
            signedIn();
            return;
          }
          setView("success");
        })
        .finally(() => setBusy(false));
      return;
    }
    const result = await register({
      firstName: form.name,
      lastName: form.lastName,
      phone: form.phone,
      email: form.email,
      password: form.password,
      complexName: form.complex,
      apartment: form.apartment,
    });
    if (!result.ok) setError(result.error ?? "Не удалось создать аккаунт");
  };

  return (
    <div className="auth-screen">
      <section className="auth-brand">
        <div className="auth-logo">
          <Icon name="building" size={25} />
          <b>DomControl</b>
        </div>
        <div>
          <BadgeLine />
          <h1>
            Управление жилой средой
            <br />
            на новом уровне
          </h1>
          <p>Единая цифровая платформа для управляющих компаний, сотрудников и жителей.</p>
          <div className="auth-proof">
            <span>
              <Icon name="shield" />
              <b>Безопасно</b>
              <small>Разделение прав доступа</small>
            </span>
            <span>
              <Icon name="chart" />
              <b>Эффективно</b>
              <small>Аналитика в реальном времени</small>
            </span>
          </div>
        </div>
        <small>© 2025 DomControl · Сделано в Казахстане</small>
      </section>
      <section className="auth-form-wrap">
        <form className="auth-form" onSubmit={submit}>
          {view === "success" ? (
            <div className="auth-success">
              <div>
                <Icon name="check" size={28} />
              </div>
              <h2>Запрос отправлен</h2>
              <p>В демо-версии письмо не отправляется. Используйте пароль из демо-доступов.</p>
              <button type="button" className="btn primary wide" onClick={() => setView("login")}>
                Перейти ко входу
              </button>
            </div>
          ) : (
            <>
              {supabaseEnabled && (
                <div className="auth-mode-switch">
                  <button
                    type="button"
                    className={mode === "server" ? "active" : ""}
                    onClick={() => setMode("server")}
                  >
                    Вход по аккаунту
                  </button>
                  <button
                    type="button"
                    className={mode === "demo" ? "active" : ""}
                    onClick={() => setMode("demo")}
                  >
                    Демо-доступы
                  </button>
                </div>
              )}
              <div className="auth-form-head">
                <h2>
                  {view === "login"
                    ? "Вход в DomControl"
                    : view === "register"
                      ? "Регистрация жителя"
                      : "Восстановление пароля"}
                </h2>
                <p>
                  {view === "login"
                    ? "Введите данные вашей учётной записи"
                    : view === "register"
                      ? "Создайте аккаунт и привяжите квартиру"
                      : "Мы отправим инструкции на вашу почту"}
                </p>
              </div>
              {error && (
                <div className="form-error">
                  <Icon name="alert" size={15} />
                  <span>
                    {error}
                    {view === "login" && (
                      <small className="auth-error-hint">
                        Пароль демо-аккаунтов — <b>demo1234</b>, у администратора — <b>admin1234</b>.
                      </small>
                    )}
                  </span>
                </div>
              )}
              {view === "register" && (
                <div className="auth-row">
                  <Field label="Имя" value={form.name} onChange={(v) => update("name", v)} />
                  <Field
                    label="Фамилия"
                    value={form.lastName}
                    onChange={(v) => update("lastName", v)}
                  />
                </div>
              )}
              {view === "register" && (
                <Field
                  label="Номер телефона"
                  value={form.phone}
                  onChange={(v) => update("phone", v)}
                  placeholder="+7 7__ ___ __ __"
                />
              )}
              <Field
                label="Электронная почта"
                value={form.email}
                onChange={(v) => update("email", v)}
                type="email"
              />
              {view !== "forgot" && (
                <Field
                  label="Пароль"
                  value={form.password}
                  onChange={(v) => update("password", v)}
                  type="password"
                />
              )}
              {view === "register" && (
                <>
                  <Field
                    label="Подтвердите пароль"
                    value={form.confirm}
                    onChange={(v) => update("confirm", v)}
                    type="password"
                  />
                  <div className="auth-row">
                    <label>
                      Жилой комплекс
                      <select
                        value={form.complex}
                        onChange={(e) => update("complex", e.target.value)}
                      >
                        <option value="">Выберите ЖК</option>
                        {complexes.map((complex) => (
                          <option key={complex.id}>{complex.name}</option>
                        ))}
                      </select>
                    </label>
                    <Field
                      label="Квартира"
                      value={form.apartment}
                      onChange={(v) => update("apartment", v)}
                    />
                  </div>
                  <div className="staff-note">
                    <Icon name="shield" size={16} />
                    Регистрация доступна только жителям. Сотрудников добавляет администратор.
                  </div>
                </>
              )}
              <button className="btn primary auth-submit" disabled={busy}>
                {busy
                  ? "Подождите..."
                  : view === "login"
                    ? "Войти"
                    : view === "register"
                      ? "Создать аккаунт"
                      : "Восстановить пароль"}
              </button>
              {view === "login" && (
                <button type="button" className="auth-link" onClick={() => setView("forgot")}>
                  Забыли пароль?
                </button>
              )}
              {view === "forgot" && (
                <button
                  type="button"
                  className="auth-link"
                  onClick={() => {
                    setError("");
                    setView("login");
                  }}
                >
                  ← Назад ко входу
                </button>
              )}
              <div className="auth-switch">
                {view === "register" ? "Уже есть аккаунт?" : "Нет аккаунта жителя?"}
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setView(view === "register" ? "login" : "register");
                  }}
                >
                  {view === "register" ? "Войти" : "Зарегистрироваться"}
                </button>
              </div>
              {view === "login" && (
                <details className="demo-credentials" open>
                  <summary>
                    <b>Демо-доступы</b>
                    <span>7 ролей · {demoPasswordHint}</span>
                  </summary>
                  <div className="demo-account-grid">
                    {accounts.map((account) => (
                      <button
                        type="button"
                        key={account.email}
                        className="demo-account"
                        onClick={() => fillDemo(account)}
                      >
                        <b>{roleNames.RU[account.role]}</b>
                        <span>{account.email}</span>
                        <small>
                          {account.firstName} {account.lastName}
                        </small>
                      </button>
                    ))}
                  </div>
                  <small className="demo-note">
                    Нажмите на карточку — почта и пароль подставятся автоматически.
                  </small>
                </details>
              )}
            </>
          )}
        </form>
      </section>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <label>
      {label}
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}
function BadgeLine() {
  return (
    <span className="auth-eyebrow">
      <i />
      Платформа для современной недвижимости
    </span>
  );
}
