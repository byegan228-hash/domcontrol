import { useState } from "react";
import { Icon } from "../components/Icon";
import { PageHeader } from "../components/ui";
import { registerResident, type DemoAccount } from "../auth/accounts";
import { complexes } from "../data/demo";
import { api, apiEnabled } from "../lib/api";

/**
 * Resident account fields. The password is generated automatically so it can
 * never get out of sync with the browser's own credential manager.
 */
function generatePassword() {
  const alphabet = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const values = crypto.getRandomValues(new Uint32Array(10));
  return Array.from(values, (value) => alphabet[value % alphabet.length]).join("");
}

type Field = "name" | "lastName" | "phone" | "email" | "complex" | "apartment";

/**
 * Creates a resident account from inside the platform (used by
 * «Жители» → «Добавить»). Works offline in the demo: the account is stored in
 * this browser and can immediately sign in on the login screen.
 */
export function RegistrationPage({ onCancel }: { onCancel: () => void }) {
  const [fields, setFields] = useState<Record<Field, string>>({
    name: "",
    lastName: "",
    phone: "",
    email: "",
    complex: complexes[0]?.name ?? "",
    apartment: "",
  });
  const [password, setPassword] = useState(generatePassword);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<DemoAccount | null>(null);
  const update = (key: Field, value: string) =>
    setFields((current) => ({ ...current, [key]: value }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (
      !fields.name ||
      !fields.lastName ||
      !fields.phone ||
      !fields.email ||
      !fields.apartment
    ) {
      setError("Заполните имя, фамилию, телефон, почту и квартиру");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) {
      setError("Укажите корректную электронную почту");
      return;
    }
    if (apiEnabled) {
      const complex = complexes.find((item) => item.name === fields.complex);
      try {
        const result = await api.createResident({
          firstName: fields.name,
          lastName: fields.lastName,
          phone: fields.phone,
          email: fields.email,
          password,
          apartment: fields.apartment,
          complexId: complex?.id ?? "comfort",
        });
        setCreated({
          id: result.user.id,
          email: result.user.email,
          password,
          firstName: result.user.firstName,
          lastName: result.user.lastName,
          role: "resident",
          position: `Житель · кв. ${fields.apartment}`,
          phone: result.user.phone,
          complexId: result.user.complexId,
          apartment: result.user.apartment,
        });
      } catch (error) {
        setError(error instanceof Error ? error.message : "Не удалось создать аккаунт");
      }
      return;
    }
    const result = registerResident({
      firstName: fields.name,
      lastName: fields.lastName,
      phone: fields.phone,
      email: fields.email,
      password,
      complexName: fields.complex,
      apartment: fields.apartment,
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setCreated(result.account);
  };

  if (created) {
    const credentials = `DomControl — доступ жителя\nПочта: ${created.email}\nПароль: ${created.password}\nСсылка: ${location.origin}`;
    return (
      <>
        <button className="back" onClick={onCancel}>
          ← Назад
        </button>
        <PageHeader
          eyebrow="ЖИТЕЛИ"
          title="Аккаунт жителя создан"
          description="Передайте жителю данные для входа в приложение"
        />
        <section className="card created-account">
          <div className="created-check">
            <Icon name="check" size={26} />
          </div>
          <h2>
            {created.firstName} {created.lastName}
          </h2>
          <p>{created.position}</p>
          <dl>
            <div>
              <dt>Почта</dt>
              <dd>{created.email}</dd>
            </div>
            <div>
              <dt>Пароль</dt>
              <dd>{created.password}</dd>
            </div>
            <div>
              <dt>Телефон</dt>
              <dd>{created.phone}</dd>
            </div>
          </dl>
          <small>
            Демо-режим: аккаунт сохранён в этом браузере. После подключения Supabase житель получит
            письмо-приглашение и задаст пароль сам.
          </small>
          <div className="created-actions">
            <button className="btn primary" onClick={() => navigator.clipboard?.writeText(credentials)}>
              Копировать данные
            </button>
            <button className="btn secondary" onClick={onCancel}>
              Готово
            </button>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <button className="back" onClick={onCancel}>
        ← Назад
      </button>
      <PageHeader
        eyebrow="ЖИТЕЛИ"
        title="Новый житель"
        description="Создайте аккаунт и привяжите квартиру к жилому комплексу"
      />
      <form className="card resident-form" onSubmit={submit}>
        {error && (
          <div className="form-error">
            <Icon name="alert" size={15} />
            {error}
          </div>
        )}
        <div className="form-grid">
          <label>
            Имя
            <input value={fields.name} onChange={(e) => update("name", e.target.value)} />
          </label>
          <label>
            Фамилия
            <input value={fields.lastName} onChange={(e) => update("lastName", e.target.value)} />
          </label>
          <label>
            Телефон
            <input
              value={fields.phone}
              onChange={(e) => update("phone", e.target.value)}
              placeholder="+7 7__ ___ __ __"
            />
          </label>
          <label>
            Электронная почта
            <input
              type="email"
              value={fields.email}
              onChange={(e) => update("email", e.target.value)}
              placeholder="name@example.kz"
            />
          </label>
          <label>
            Жилой комплекс
            <select value={fields.complex} onChange={(e) => update("complex", e.target.value)}>
              {complexes.map((complex) => (
                <option key={complex.id}>{complex.name}</option>
              ))}
            </select>
          </label>
          <label>
            Квартира
            <input
              value={fields.apartment}
              onChange={(e) => update("apartment", e.target.value)}
            />
          </label>
          <label className="password-field">
            Пароль для входа
            <span>
              <input value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" onClick={() => setPassword(generatePassword())}>
                Сгенерировать
              </button>
            </span>
          </label>
        </div>
        <div className="resident-form-actions">
          <button type="button" className="btn secondary" onClick={onCancel}>
            Отмена
          </button>
          <button className="btn primary">
            <Icon name="plus" />
            Создать аккаунт
          </button>
        </div>
      </form>
    </>
  );
}
