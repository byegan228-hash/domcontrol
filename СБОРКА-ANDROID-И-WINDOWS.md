# DomControl — сборка Android и Windows (Python + PySide6)

Готовые файлы лежат в `public/` и в корне `Downloads\Telegram Desktop`:

- **Android:** `DomControl-Android.apk` (~3,5 МБ)
- **Windows (основное приложение):** `DomControl-Windows.zip` (~49 МБ)

Эти же файлы раздаются сайтом DomControl по HTTPS.

## Android

1. Скачайте APK на телефон.
2. Разрешите установку из неизвестных источников.
3. Установите `DomControl-Android.apk` и откройте приложение DomControl.

Пакет: `kz.domcontrol.app`, минимальная версия Android 7.0 (API 24). Приложение использует WebView, общий API и локальный интерфейс из `DomControl.html`.

Сборка из исходников (из папки `android`):

```bat
set JAVA_HOME=C:\Program Files\Android\Android Studio\jbr
set ANDROID_HOME=C:\Users\<user>\AppData\Local\Android\Sdk
gradle assembleRelease --no-daemon
```

Результат: `android\app\build\outputs\apk\release\app-release.apk` → скопировать в `public\DomControl-Android.apk`.

## Windows — основное приложение Python + PySide6

1. Распакуйте `DomControl-Windows.zip` **целиком** в любую папку (рядом с `DomControl.exe` должна быть папка `_internal`).
2. Запустите `DomControl.exe`.
3. Требования: Windows 10/11 x64, интернет для синхронизации с общей базой Neon. Дополнительные библиотеки устанавливать не требуется.

Запуск из исходников:

```bat
pip install -r python_app\requirements.txt
python python_app\main.py
```

Сборка EXE (PyInstaller):

```bat
cd python_app
build_exe.bat
```

Результат: `python_app\dist\DomControl\DomControl.exe` и папка `_internal`; вместе с `README.txt` упаковываются в `DomControl-Windows.zip`.

## Обновление после изменения сайта

1. Собрать веб-версию и автономный файл:
   ```bash
   npm run build
   ```
2. Скопировать `public\DomControl.html` в `android\app\src\main\assets\DomControl.html`.
3. Пересобрать APK (см. выше).
4. Для Windows-приложения на Python пересборка веб-версии не требуется: оно загружает данные через API.

## Подпись Android

Ключ подписи находится в `android\domcontrol-release.keystore`, параметры — в `android\keystore.properties`. Эти файлы не публикуются в репозитории.
