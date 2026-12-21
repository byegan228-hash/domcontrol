# DomControl Desktop — основное приложение на Python + PySide6

Настольное приложение для управления жилыми комплексами. Написано на **Python 3** с использованием **PySide6 (Qt 6)**. Основное окно построено на **QtWebView** и системном **Microsoft Edge WebView2**: оно открывает единый веб-интерфейс DomControl (тот же дизайн, что на сайте и в прежней версии), а Python-оболочка отвечает за окно, настройки, сессию, горячие клавиши, скачивание квитанций и сборку.

Данные хранятся в общей базе **Neon PostgreSQL** и доступны через REST API DomControl, поэтому изменения синхронизируются между сайтом, Android-приложением и основным Python-приложением.

## Возможности

- вход по логину и паролю, регистрация жителя, быстрый демо-вход для 7 ролей;
- 7 ролей: суперадминистратор, руководитель УК, управляющий ЖК, диспетчер, бухгалтер, технический сотрудник, житель;
- дашборды с KPI по реальным данным, заявки, финансы, показания счётчиков, парковка, уборка, объявления, чат, отчёты;
- редактируемая матрица прав, добавление жителей, смена ролей;
- ИИ-помощник: Groq (`qwen/qwen3.8-27b`) с контекстом из базы и локальным резервным ассистентом;
- тёмная и светлая (мягкая шалфейная) темы, русский и казахский языки интерфейса;
- синхронизация через SSE `/api/events`;
- Python-оболочка: сохранение геометрии окна, горячие клавиши (F5 — обновить, F11 — полноэкранный режим, Alt+←/→ — назад/вперёд), перехват скачиваний квитанций и CSV с автоматическим открытием сохранённого файла;
- резервный полностью нативный режим PySide6 (`--native`) с 15 экранами, темами QSS и HTTP-клиентом на `urllib`.

## Запуск из исходников

Требуется Python 3.10+ (проверено на Python 3.15) и Microsoft Edge WebView2 Runtime (в Windows 11 установлен по умолчанию; для Windows 10 при необходимости скачивается с сайта Microsoft).

```bat
pip install -r python_app\requirements.txt
python python_app\main.py
```

Или просто запустите `run_python.bat` в корне проекта — скрипт сам установит PySide6, если её нет.

Резервный нативный режим:

```bat
python python_app\main.py --native
```

Адрес веб-интерфейса по умолчанию — `https://domcontrol-chi.vercel.app/?native=windows`; его можно переопределить переменной окружения `DOMCONTROL_WEB_URL`.

## Сборка EXE

```bat
pip install pyinstaller
python_app\build_exe.bat
```

Скрипт `build_exe.py` автоматически включает плагин `qtwebview_webview2.dll` и исключает тяжёлый QtWebEngine/Chromium. Результат появится в `python_app\dist\DomControl\DomControl.exe` (папка `dist\DomControl` переносится целиком).

## Демо-аккаунты

| Роль | Логин | Пароль |
|---|---|---|
| Суперадминистратор | `admin@domcontrol.kz` | `admin1234` |
| Руководитель УК | `director@domcontrol.kz` | `demo1234` |
| Управляющий ЖК | `manager@domcontrol.kz` | `demo1234` |
| Диспетчер | `dispatcher@domcontrol.kz` | `demo1234` |
| Бухгалтер | `accountant@domcontrol.kz` | `demo1234` |
| Технический сотрудник | `technician@domcontrol.kz` | `demo1234` |
| Житель | `resident@domcontrol.kz` | `demo1234` |

## Архитектура

```
python_app/
  main.py       — окно PySide6 + QtWebView/WebView2, настройки, загрузки, горячие клавиши
  build_exe.py  — сборка EXE (PyInstaller + WebView2-плагин QtWebView)
  native_main.py— резервный нативный режим (--native)
  pages.py      — экраны нативного режима: дашборд, заявки, финансы, парковка, уборка, чат, ИИ и др.
  api.py        — HTTP-клиент REST API (urllib) для нативного режима
  theme.py      — тёмная и светлая темы QSS нативного режима
  widgets.py    — общие элементы интерфейса нативного режима
  assets/       — иконка приложения
functions/api/  — облачный API на Neon Functions (TypeScript), общий для сайта, Android и Python-приложения
src/, android/  — веб-версия (React) и Android-клиент (Java WebView)
```

Основное настольное приложение — именно `python_app` (Python 3 + PySide6). Облачный API и дополнительные клиенты оставлены как инфраструктура и доработки.

Приложение обращается к продакшен-API по адресу
`https://br-plain-wildflower-bg4wvdcz-api.compute.c-9.eu-central-1.aws.neon.tech`.
