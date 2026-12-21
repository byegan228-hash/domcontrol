# Деплой DomControl API на Render + Neon

Схема:

```
Сайт / APK / EXE
        │  HTTPS
        ▼
Render Web Service (Node.js API)
        │
        ▼
Neon PostgreSQL (общая база)
```

После этого сервер работает без вашего ПК.

---

## Шаг 1. Neon — бесплатная PostgreSQL

1. Откройте [neon.tech](https://neon.tech) → **Sign up** (через GitHub/Google).
2. Создайте проект:
   - Name: `domcontrol`
   - Region: **AWS / Europe (Frankfurt)**
3. Откройте **Dashboard → Connect**.
4. Скопируйте **Pooled connection string**. Он выглядит так:

```
postgresql://neondb_owner:ПАРОЛЬ@ep-xxxx-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require
```

Сохраните строку — она понадобится Render.

---

## Шаг 2. GitHub — репозиторий с API

1. Откройте [github.com](https://github.com) → войдите или зарегистрируйтесь.
2. **New repository** → имя `domcontrol-api` → **Create repository**.
3. Нажмите **Add file → Upload files**.
4. Распакуйте `DomControl-Render-API.zip` и перетащите в репозиторий:
   - `render.yaml`
   - папку `server` целиком
5. Нажмите **Commit changes**.

Важно: `render.yaml` должен лежать в корне репозитория, а внутри `server` —
`package.json`, `server-pg.mjs`, `package-lock.json`.

---

## Шаг 3. Render — сервер

1. Откройте [render.com](https://render.com) → **Sign up with GitHub**.
2. **New → Blueprint**.
3. Выберите репозиторий `domcontrol-api`.
4. Render прочитает `render.yaml` и создаст сервис `domcontrol-api`.
5. В переменных окружения укажите:
   - `DATABASE_URL` — строка подключения Neon из шага 1.
   - `DC_SECRET` — Render сгенерирует сам.
6. Нажмите **Apply / Deploy**.
7. Дождитесь статуса **Live**.
8. Проверьте:

```
https://domcontrol-api.onrender.com/api/health
```

Должно вернуться:

```json
{"ok":true,"service":"DomControl API (PostgreSQL)"}
```

9. Скопируйте адрес сервиса — это ваш постоянный HTTPS API.

---

## Шаг 4. Подключить сайт и приложения

В файле `.env.local` проекта:

```
VITE_API_URL=https://domcontrol-api.onrender.com
```

Затем:

```bash
pnpm build
```

и пересобрать APK/EXE (см. `СБОРКА-ANDROID-И-WINDOWS.md`).

---

## Важно

- Бесплатный Render «засыпает» после 15 минут без запросов. Первый запрос
  может идти 30–60 секунд. Это нормально.
- Neon Free: 0,5 ГБ — для проекта достаточно.
- Демо-пароли (`demo1234`, `admin1234`) перед публичным запуском нужно сменить.
- Данные теперь хранятся в Neon, а не на компьютере.
- Для переноса текущих данных с локального SQLite можно потом сделать
  отдельный экспорт/импорт.

---

## Если что-то не работает

| Проблема | Решение |
| --- | --- |
| Render: `DATABASE_URL не задан` | Добавьте переменную в Environment |
| `password authentication failed` | Проверьте строку Neon, скопируйте заново |
| `SSL required` | В строке должен быть `?sslmode=require` |
| Сайт пишет «Нет связи с сервером» | Проверьте `/api/health` и `VITE_API_URL` |
| Render долго грузит | Free-план засыпает, подождите 30–60 секунд |
