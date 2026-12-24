# DomControl — цифровая платформа управления жилыми комплексами

**DomControl** — учебный IT-проект: платформа для управляющих компаний и жителей, объединяющая заявки, финансы, показания счётчиков, парковку, уборку, объявления, чат и ИИ-помощника.

Основное приложение — настольный клиент на **Python 3 + PySide6 (Qt 6)**: окно **QtWebView** с системным **Microsoft Edge WebView2** отображает единый веб-интерфейс DomControl (тот же дизайн, что на сайте и в прежней версии). Python-оболочка отвечает за окно, настройки, сессию, горячие клавиши, скачивание квитанций и сборку; резервный полностью нативный режим запускается с флагом `--native`. Сайт (React + TypeScript + Vite) и Android-приложение (Java + WebView) работают с тем же облачным API и той же базой данных **Neon PostgreSQL**. ИИ-помощник использует **Groq API (Qwen 3.8 27B)** с резервным локальным ассистентом.

- Публичный сайт: **https://domcontrol-chi.vercel.app**
- Облачный API: `https://br-plain-wildflower-bg4wvdcz-api.compute.c-9.eu-central-1.aws.neon.tech`
- Репозиторий GitHub: **https://github.com/byegan228-hash/domcontrol**
- Итоговый отчёт: `docs/report/Усик_Евгений_ИС-24Б_Backend_Отчет.docx`

---

## 1. Быстрый запуск основного приложения (Python + PySide6)

Требуется Python 3.10+ (проверено на Python 3.15) и системный Microsoft Edge WebView2 Runtime (в Windows 11 установлен по умолчанию, для Windows 10 при необходимости ставится с сайта Microsoft).

```bat
pip install -r python_app\requirements.txt
python python_app\main.py
```

Или запустите `run_python.bat` в корне проекта — скрипт установит PySide6, если её нет, и откроет приложение. Резервный полностью нативный режим: `python python_app\main.py --native`.

Готовая Windows-сборка: `public\DomControl.exe` — один исполняемый файл (~49 МБ), установка и распаковка не нужны: достаточно запустить двойным щелчком. Сборка из исходников:

```bat
cd python_app
build_exe.bat
```

Результат: `python_app\dist\DomControl.exe` (режим PyInstaller `--onefile`). Адрес веб-интерфейса можно переопределить переменной окружения `DOMCONTROL_WEB_URL` (по умолчанию `https://domcontrol-chi.vercel.app/?native=windows`).

Подробнее о приложении: [`python_app/README.md`](./python_app/README.md).

## 2. Демо-аккаунты

| Роль | Электронная почта | Пароль |
|---|---|---|
| Суперадминистратор | `admin@domcontrol.kz` | `admin1234` |
| Руководитель УК | `director@domcontrol.kz` | `demo1234` |
| Управляющий ЖК | `manager@domcontrol.kz` | `demo1234` |
| Диспетчер | `dispatcher@domcontrol.kz` | `demo1234` |
| Бухгалтер | `accountant@domcontrol.kz` | `demo1234` |
| Технический сотрудник | `technician@domcontrol.kz` | `demo1234` |
| Житель | `resident@domcontrol.kz` | `demo1234` |

В окне входа Python-приложения и на сайте доступен быстрый вход нажатием на демо-роль.

## 3. Что реализовано

- **7 ролей** с разграничением доступа и редактируемой матрицей прав (`role_permissions`).
- **Заявки**: создание, приоритеты, назначение исполнителя, статусы (`new → accepted → assigned → inProgress / waitingMaterials → completed → closed`, `rejected`), история в JSONB.
- **Финансы**: начисления по услугам, демо-оплата, платежи, задолженности, квитанция, собираемость, экспорт CSV.
- **Показания счётчиков**: холодная и горячая вода, электроэнергия; расчёт расхода и стоимости по тарифам.
- **Инфраструктура**: парковка (схема и статусы мест), задания уборки, объявления.
- **Коммуникации**: общий чат с именами отправителей, личные диалоги, уведомления.
- **ИИ-помощник**: `/api/ai/chat`, контекст из данных пользователя (заявки, счета, парковка, уборка, объявления, показания), каскад провайдеров Neon AI Gateway → Groq → OpenRouter → Gemini → локальный ассистент.
- **Темы**: тёмная и светлая (мягкая шалфейная палитра), адаптация к небольшим экранам.
- **Языки**: русский и казахский на сайте/в Android-версии; ИИ-помощник отвечает на русском или казахском.
- **Сборки**: Python/PySide6 Windows-приложение (QtWebView/WebView2), Android APK, веб-версия и автономный `DomControl.html`.
- **Синхронизация**: SSE `/api/events` для веба и веб-интерфейса в основном приложении, общая база Neon.

## 4. Структура проекта

```text
python_app/            Основное приложение Python 3 + PySide6
  main.py              Окно QtWebView/WebView2: веб-интерфейс, настройки, загрузки, горячие клавиши
  native_main.py       Резервный полностью нативный режим (--native)
  pages.py             Экраны и диалоги нативного режима (15 разделов)
  api.py               HTTP-клиент REST API для нативного режима
  theme.py             Тёмная и светлая темы QSS нативного режима
  widgets.py           Общие UI-компоненты нативного режима
  assets/              Иконка приложения
  requirements.txt     Зависимости (PySide6)
  build_exe.py         Сборка EXE (PyInstaller + WebView2-плагин QtWebView)
  build_exe.bat        Запуск сборки одной командой

functions/api/index.ts Облачный API (Neon Functions, TypeScript, Hono):
                       схема БД, seed, auth, CRUD, синхронизация, ИИ
neon.ts                Конфигурация Neon Function (env, AI Gateway)

src/                   Веб-версия (React 19, TypeScript, Vite, PWA)
android/               Android-приложение (Java, WebView, Gradle)
public/                Статические файлы сайта:
                       DomControl-Android.apk, DomControl.exe, DomControl.html
release/               Копии установочных файлов (локально)
docs/                  Материалы отчёта, схемы, скриншоты, видео
  report/              Итоговый отчёт .docx
  final-report-assets/ Рисунки и диаграммы отчёта
tools/                 Скрипты сборки диаграмм, отчёта, видео и экспорта БД
```

## 5. Облачный API и база данных

- **API**: `functions/api/index.ts` (Hono на Neon Functions). При первом запуске автоматически создаёт 14 таблиц и заполняет демо-данные (идемпотентный seed, версия `seed_version = 5`).
- **База**: Neon PostgreSQL, проект `late-rain-70852844`, ветка `production`, база `neondb`.
- **Таблицы**: `users`, `requests`, `bills`, `payments`, `meters`, `notifications`, `feedback`, `parking_spaces`, `cleaning_tasks`, `announcements`, `conversations`, `messages`, `role_permissions`, `app_meta`.
- **Секреты**: `DC_SECRET`, `GROQ_API_KEY`, `DATABASE_URL` хранятся только в переменных окружения (`.env.local` не коммитится).

Основные эндпоинты:

| Метод | Путь | Назначение |
|---|---|---|
| POST | `/api/auth/login`, `/api/auth/register` | Вход и регистрация жителя |
| GET | `/api/me`, `/api/bootstrap`, `/api/events` | Профиль, данные для синхронизации, SSE |
| POST / PATCH | `/api/requests`, `/api/requests/:id` | Заявки |
| POST | `/api/bills`, `/api/bills/:id/pay` | Начисления и демо-оплата |
| POST | `/api/meters` | Показания счётчиков |
| POST / PATCH | `/api/parking`, `/api/cleaning`, `/api/announcements` | Парковка, уборка, объявления |
| POST | `/api/messages` | Сообщения чата |
| PATCH | `/api/me`, `/api/me/password`, `/api/permissions`, `/api/users/:id/role` | Профиль, пароль, права, роли |
| POST | `/api/residents` | Добавление жителя сотрудником |
| POST | `/api/ai/chat` | ИИ-помощник |

## 6. Развёртывание и сборка

### Backend (Neon Functions)

```bat
neon deploy --env .env.local
```

`neon.ts` подключает `aiGateway: true`, переменные `DC_SECRET` и `GROQ_API_KEY`. После деплоя доступны сервисы Postgres, Functions и AI Gateway. Если на аккаунте нет AI-кредитов Neon, помощник использует бесплатный Groq; при отсутствии ключа — локальный ассистент.

### Сайт (Vercel)

```bat
npm run build
vercel --prod --yes
```

`npm run build` последовательно запускает `gen-theme-parity.mjs`, `vite build` и `build-standalone.mjs` (создаёт `dist/DomControl.html`). Установочные файлы из `public/` раздаются сайтом по HTTPS.

### Android APK

```bat
cd android
gradle assembleRelease --no-daemon
```

Нужны `JAVA_HOME` (Android Studio JBR) и `ANDROID_HOME`. Результат: `android\app\build\outputs\apk\release\app-release.apk`, копируется в `public\DomControl-Android.apk`.

### Windows (Python + PySide6)

```bat
cd python_app
build_exe.bat
```

Результат сборки — единый файл `python_app\dist\DomControl.exe` (PyInstaller `--onefile`), который копируется в `public\DomControl.exe` и раздаётся сайтом напрямую.

## 7. Итоговые материалы

- Отчёт `.docx`: `docs/report/Усик_Евгений_ИС-24Б_Backend_Отчет.docx` (39 страниц: 29 страниц основного текста и 10 страниц приложений; содержание обновлено, стили Times New Roman 14 пт)
- Видеоролик: `docs/DomControl_IT_project_video.mp4` (2 мин 12 с, 1920×1080, озвучка ElevenLabs — голос George)
- Исходный код, схема БД, инструкции: репозиторий GitHub https://github.com/byegan228-hash/domcontrol
- Установочные файлы: `public/DomControl-Android.apk` (версия 1.1.4), `public/DomControl.exe` (единый EXE для Windows, ~49 МБ), `public/DomControl.html`
- Итоговый архив проекта: `DomControl-Final-Project.zip` (собирается `python tools\package_final_zip.py`)

## 8. Автообновление приложений (без переустановки)

- **Веб-интерфейс (сайт, Windows-приложение, Android):** при каждой сборке создаётся `version.json`; страница проверяет его каждые 30 секунд и сама перезагружается при выходе новой версии. Изменения кнопок, экранов, стилей и логики интерфейса появляются без переустановки приложений.
- **Windows `DomControl.exe`:** при запуске проверяет `https://domcontrol-chi.vercel.app/app-version.json`. Если там новая версия — скачивает новый EXE, проверяет SHA-256, предлагает «Обновить», сам заменяет файл и перезапускается. Вход и настройки сохраняются.
- **Android `DomControl-Android.apk`:** интерфейс загружается с сайта (локальная копия в `assets` используется только как офлайн-резерв), поэтому изменения интерфейса приходят сразу. При выходе новой версии APK приложение проверяет `app-version.json` и предлагает скачать и установить обновление поверх старой версии с сохранением данных.
- **Как выпустить обновление:** изменить `APP_VERSION` в `python_app\main.py` и/или `versionCode`/`versionName` в `android\app\build.gradle.kts`; собрать `DomControl.exe` (`python_app\build_exe.bat`) и/или APK (`gradle assembleRelease`); скопировать сборки в `public\`; выполнить `python tools\write_app_version.py`; задеплоить сайт (`vercel --prod --yes`). Для изменения только интерфейса достаточно `npm run build` и `vercel --prod --yes`.

## 9. Примечания

- Платежи выполняются в демонстрационном режиме (без реального эквайринга).
- Для синхронизации данных и работы ИИ-помощника требуется интернет.
- Ключи и пароли не хранятся в репозитории; `.env.local`, `.neon`, `.vercel`, `node_modules`, `dist` и промежуточные файлы сборки исключены через `.gitignore`.
