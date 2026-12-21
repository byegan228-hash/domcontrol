# База данных DomControl (Neon PostgreSQL)

В папке представлены SQL-файлы, экспортированные из рабочей базы Neon PostgreSQL (проект `late-rain-70852844`, ветка `production`, база `neondb`).

| Файл | Назначение |
|---|---|
| `domcontrol_schema.sql` | DDL-схема 14 таблиц (первичные и уникальные ключи, значения по умолчанию) |
| `domcontrol_data.sql` | Демонстрационные данные (7 пользователей, заявки, счета, платежи, показания, парковка, уборка, объявления, чаты, права) |
| `domcontrol_full.sql` | Схема + данные одним файлом для быстрого восстановления |

## Состав таблиц

`users`, `requests`, `bills`, `payments`, `meters`, `notifications`, `feedback`, `parking_spaces`, `cleaning_tasks`, `announcements`, `conversations`, `messages`, `role_permissions`, `app_meta`.

## Восстановление

```bash
psql "$DATABASE_URL" -f database/domcontrol_full.sql
```

или в SQL-редакторе Neon Console выполнить содержимое `domcontrol_full.sql`.

При первом запуске облачного API (`functions/api/index.ts`) схема и демо-данные также создаются автоматически (идемпотентный seed, `seed_version = 5`). Для подключения приложения достаточно указать `DATABASE_URL` в переменных окружения Neon Function и выполнить `neon deploy --env .env.local`.

> В `domcontrol_data.sql` содержатся только scrypt-хеши и соли демонстрационных паролей. Реальные секреты (`.env.local`, токены, ключ Groq) в репозиторий и архив не входят.
