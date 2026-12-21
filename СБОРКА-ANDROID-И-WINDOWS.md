# DomControl — Android и Windows

Готовые файлы лежат в папке `Downloads\Telegram Desktop`:

- **Android:** `DomControl-Android.apk`
- **Windows:** `DomControl-Windows.zip`

Эти же файлы лежат в `public/` и раздаются сайтом: кнопка «Скачать приложение»
открывает выбор Android / Windows. В нативных приложениях кнопка скрыта
(добавляется параметр `?native=android` / `?native=windows`).

## Android

1. Скопируйте APK на телефон.
2. Разрешите установку из неизвестных источников для файлового менеджера/браузера.
3. Установите `DomControl-Android.apk`.
4. Откройте приложение DomControl.

APK подписан релизным ключом. Пакет: `kz.domcontrol.app`, версия `1.0.0`,
минимальный Android 7.0 (API 24).

Что внутри: всё приложение DomControl, включая оплату, заявки, показания,
русский/казахский интерфейс и офлайн-данные.

## Windows

1. Распакуйте `DomControl-Windows.zip` в любую папку.
2. Запустите `DomControl.exe`.

Требуется Windows 10/11 x64 и компонент **Microsoft Edge WebView2 Runtime**
(на Windows 11 уже установлен). Если его нет — скачать:
https://developer.microsoft.com/microsoft-edge/webview2/

Windows может показать SmartScreen, потому что EXE не подписан платным
сертификатом. Нажмите «Подробнее» → «Выполнить в любом случае».

## Общая база

Сайт и приложения берут данные из API `server/`. Адрес задаётся в `.env.local`:

```
VITE_API_URL=http://192.168.10.2:8787
```

Для телефона в той же Wi-Fi-сети должен быть указан IP компьютера, а порт
`8787` открыт в брандмауэре. После смены адреса нужно пересобрать сайт,
APK и EXE.

## Как пересобрать после изменений сайта

1. Соберите веб-версию:
   ```bash
   pnpm build
   ```
2. Скопируйте `public/DomControl.html`:
   - в `android/app/src/main/assets/DomControl.html`;
   - в `desktop/wwwroot/index.html` и `desktop/wwwroot/DomControl.html`.
3. Android (из папки `android`):
   ```bash
   set JAVA_HOME=C:\Program Files\Android\Android Studio\jbr
   set ANDROID_HOME=C:\Users\<user>\AppData\Local\Android\Sdk
   gradle assembleRelease
   ```
   APK: `android/app/build/outputs/apk/release/app-release.apk`
4. Windows (из папки `desktop`):
   ```bash
   dotnet publish -c Release -r win-x64 --self-contained true ^
     -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true
   ```
   EXE: `desktop/bin/Release/net10.0-windows/win-x64/publish/DomControl.exe`

## Ключ подписи Android

Ключ лежит в `android/domcontrol-release.keystore`, параметры — в
`android/keystore.properties`. **Не публикуйте эти файлы.** Если ключ потерять,
обновления APK нельзя будет установить поверх старой версии.
