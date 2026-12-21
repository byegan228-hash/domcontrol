# DomControl API — общая база для сайта и приложений

Сервер на Node.js + SQLite. Даёт вход, заявки, счета, оплату, показания,
уведомления и realtime-обновления (SSE).

## Запуск

```bash
cd server
npm install
npm start
```

Сервер: `http://localhost:8787`

При первом запуске база создаётся автоматически и заполняется демо-данными:
житель, сотрудники, три счёта, заявки, уведомления.

## Демо-аккаунты

| Роль | Почта | Пароль |
| --- | --- | --- |
| Суперадминистратор | admin@domcontrol.kz | admin1234 |
| Руководитель УК | director@domcontrol.kz | demo1234 |
| Управляющий ЖК | manager@domcontrol.kz | demo1234 |
| Диспетчер | dispatcher@domcontrol.kz | demo1234 |
| Бухгалтер | accountant@domcontrol.kz | demo1234 |
| Техник | technician@domcontrol.kz | demo1234 |
| Житель | resident@domcontrol.kz | demo1234 |

## Подключение сайта

В корне проекта создайте `.env.local`:

```
VITE_API_URL=http://localhost:8787
```

Для телефона в той же Wi-Fi-сети укажите IP компьютера:

```
VITE_API_URL=http://192.168.1.50:8787
```

После изменения `.env.local` пересоберите сайт и приложения:

```bash
pnpm build
```

и заново соберите APK/EXE (см. `СБОРКА-ANDROID-И-WINDOWS.md`).

## Публикация в интернете

Сервер можно разместить на Render, Railway, VPS или любом хостинге Node.js.
После публикации:

1. Получите HTTPS-адрес, например `https://api.domcontrol.kz`.
2. Пропишите его в `.env.local` как `VITE_API_URL`.
3. Пересоберите сайт, APK и EXE.
4. В Android-манифесте можно убрать `android:usesCleartextTraffic="true"`,
   если API работает только по HTTPS.

SQLite подходит для пилота и небольшой нагрузки. Для десятков тысяч
пользователей лучше PostgreSQL (можно сохранить этот же API, заменив слой БД).

## Файлы данных

- `server/domcontrol.db` — база.
- `server/secret.txt` — секрет подписи токенов (не публиковать).
- `server/domcontrol.db-wal`, `-shm` — служебные файлы SQLite.

Сделайте резервную копию `.db` перед обновлением.

## Основные API

- `POST /api/auth/login` — вход;
- `POST /api/auth/register` — регистрация жителя;
- `GET /api/bootstrap` — все данные пользователя;
- `POST/PATCH /api/requests` — заявки;
- `POST /api/bills/:id/pay` — оплата счёта;
- `POST /api/meters` — показания;
- `PATCH /api/notifications/:id/read` — прочитанные уведомления;
- `GET /api/events?token=...` — realtime-события (SSE).
