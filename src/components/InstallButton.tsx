import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "../components/Icon";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type Platform = "installed" | "chrome" | "ios" | "safari" | "other";
type DownloadKind = "android" | "windows" | "html";
export type InstallButtonVariant = "sidebar" | "icon" | "banner" | "inline";

function detectPlatform(): Platform {
  if (typeof window === "undefined") return "other";
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  if (standalone) return "installed";
  const ua = navigator.userAgent;
  if (/iphone|ipad|ipod/i.test(ua)) return "ios";
  if (/safari/i.test(ua) && !/chrome|crios|edg|firefox|opr/i.test(ua)) return "safari";
  return "chrome";
}

let capturedPrompt: BeforeInstallPromptEvent | null = null;
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    capturedPrompt = event as BeforeInstallPromptEvent;
    window.dispatchEvent(new Event("dc:install-available"));
  });
  window.addEventListener("appinstalled", () => {
    capturedPrompt = null;
    window.dispatchEvent(new Event("dc:install-done"));
  });
}

const DOWNLOADS: Record<
  DownloadKind,
  { file: string; name: string; size: string; title: string; note: string }
> = {
  android: {
    file: "DomControl-Android.apk",
    name: "DomControl-Android.apk",
    size: "3,5 МБ",
    title: "Файл APK скачан",
    note: "Передайте файл на телефон и установите. Разрешите установку из неизвестных источников. Android 7.0+.",
  },
  windows: {
    file: "DomControl-Windows.zip",
    name: "DomControl-Windows.zip",
    size: "49 МБ",
    title: "Приложение для Windows скачано",
    note: "Распакуйте ZIP целиком в любую папку и запустите DomControl.exe. Основное приложение на Python + PySide6 (QtWebView/WebView2), Windows 10/11 x64. Нужен Microsoft Edge WebView2 Runtime (в Windows 11 уже установлен) и интернет для синхронизации с базой Neon.",
  },
  html: {
    file: "DomControl.html",
    name: "DomControl.html",
    size: "3,7 МБ",
    title: "Автономный файл скачан",
    note: "Откройте DomControl.html двойным щелчком — приложение запустится без интернета и сервера.",
  },
};

/**
 * «Скачать приложение»: показывает выбор Android / Windows, скачивает
 * установочный файл и объясняет, что делать дальше. Если браузер умеет
 * ставить PWA — доступна и обычная установка.
 *
 * Варианты кнопки:
 * - sidebar — пункт в боковом меню (по умолчанию);
 * - icon — компактная иконка в шапке мобильного приложения;
 * - banner — заметная карточка на главном экране телефона;
 * - inline — кнопка в настройках/профиле.
 */
export function InstallButton({
  collapsed = false,
  variant = "sidebar",
}: {
  collapsed?: boolean;
  variant?: InstallButtonVariant;
}) {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(capturedPrompt);
  const [platform, setPlatform] = useState<Platform>(detectPlatform);
  const [chooserOpen, setChooserOpen] = useState(false);
  const [downloaded, setDownloaded] = useState<DownloadKind | null>(null);

  useEffect(() => {
    const onAvailable = () => setDeferred(capturedPrompt);
    const onDone = () => {
      setDeferred(null);
      setPlatform("installed");
    };
    window.addEventListener("dc:install-available", onAvailable);
    window.addEventListener("dc:install-done", onDone);
    return () => {
      window.removeEventListener("dc:install-available", onAvailable);
      window.removeEventListener("dc:install-done", onDone);
    };
  }, []);

  const nativeApp =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).has("native");

  if (platform === "installed" || nativeApp) return null;

  const close = () => {
    setChooserOpen(false);
    setDownloaded(null);
  };

  const openChooser = () => {
    setDownloaded(null);
    setChooserOpen(true);
  };

  const download = (kind: DownloadKind) => {
    const info = DOWNLOADS[kind];
    const base = import.meta.env.BASE_URL || "/";
    const link = document.createElement("a");
    link.href = `${base}${info.file}`;
    link.download = info.name;
    link.rel = "noopener";
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    window.setTimeout(() => link.remove(), 1500);
    setDownloaded(kind);
  };

  const installPwa = async () => {
    if (!deferred) return;
    await deferred.prompt();
    const choice = await deferred.userChoice;
    if (choice.outcome === "accepted") setPlatform("installed");
    setDeferred(null);
    capturedPrompt = null;
    close();
  };

  const trigger =
    variant === "icon" ? (
      <button
        type="button"
        className="mobile-install-icon"
        onClick={openChooser}
        title="Скачать приложение DomControl"
        aria-label="Скачать приложение DomControl"
      >
        <Icon name="download" />
      </button>
    ) : variant === "banner" ? (
      <button type="button" className="mobile-install-banner" onClick={openChooser}>
        <span className="mobile-install-badge">
          <Icon name="download" size={18} />
        </span>
        <span className="mobile-install-text">
          <b>Скачать приложение</b>
          <small>Android APK или Windows — та же база и данные</small>
        </span>
        <Icon name="chevron" size={16} />
      </button>
    ) : variant === "inline" ? (
      <button type="button" className="btn secondary install-inline" onClick={openChooser}>
        <Icon name="download" />
        Скачать приложение
      </button>
    ) : (
      <button
        className={`system-link install-link ${collapsed ? "collapsed" : ""}`}
        onClick={openChooser}
        title="Скачать приложение DomControl"
      >
        <Icon name="download" />
        {!collapsed && <span>Скачать приложение</span>}
      </button>
    );

  return (
    <div className={`install-wrap install-${variant}${collapsed ? " collapsed" : ""}`}>
      {trigger}

      {chooserOpen &&
        createPortal(
          <div className="modal-backdrop" onMouseDown={close}>
            <div
              className="modal compact-modal download-modal"
              onMouseDown={(event) => event.stopPropagation()}
            >
              <div className="modal-head">
                <h2>{downloaded ? DOWNLOADS[downloaded].title : "Скачать DomControl"}</h2>
                <button type="button" onClick={close} aria-label="Закрыть">
                  <Icon name="close" />
                </button>
              </div>

              {downloaded ? (
                <>
                  <div className="download-success">
                    <span className="payment-success-icon">
                      <Icon name="check" size={26} />
                    </span>
                    <p>{DOWNLOADS[downloaded].note}</p>
                    {downloaded === "android" && platform === "ios" && (
                      <div className="callout">
                        Для iPhone APK не подходит. Откройте сайт в Safari → «Поделиться» → «На
                        экран «Домой»».
                      </div>
                    )}
                    <div className="modal-actions">
                      <button
                        type="button"
                        className="btn secondary"
                        onClick={() => setDownloaded(null)}
                      >
                        Скачать другое
                      </button>
                      <button type="button" className="btn primary" onClick={close}>
                        Понятно
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <p className="download-sub">
                    Выберите устройство — скачается установочный файл. Данные синхронизируются с сайтом через интернет.
                  </p>
                  <div className="download-grid">
                    <button className="download-option" onClick={() => download("android")}>
                      <span className="download-icon android">
                        <Icon name="phone" size={22} />
                      </span>
                      <span className="download-copy">
                        <b>Android</b>
                        <span>APK · {DOWNLOADS.android.size}</span>
                        <small>Android 7.0 и выше</small>
                      </span>
                      <Icon name="download" size={18} />
                    </button>
                    <button className="download-option" onClick={() => download("windows")}>
                      <span className="download-icon windows">
                        <Icon name="windows" size={22} />
                      </span>
                      <span className="download-copy">
                        <b>Windows</b>
                        <span>Python + PySide6 · ZIP · {DOWNLOADS.windows.size}</span>
                        <small>Windows 10/11, 64-bit</small>
                      </span>
                      <Icon name="download" size={18} />
                    </button>
                  </div>

                  <p className="download-note">
                    iPhone: откройте сайт в Safari → «Поделиться» → «На экран «Домой»».
                  </p>

                  <div className="download-extra">
                    <button className="link-button" onClick={() => download("html")}>
                      Универсальная offline-версия (HTML)
                    </button>
                    {deferred && (
                      <button className="link-button" onClick={installPwa}>
                        Установить в браузере
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

/** Индикатор связи: онлайн или офлайн (данные при этом сохраняются). */
export function OfflineBadge() {
  const [online, setOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  return (
    <span className={`offline-badge ${online ? "online" : "offline"}`}>
      <i />
      {online ? "Онлайн" : "Офлайн — данные сохранены"}
    </span>
  );
}
