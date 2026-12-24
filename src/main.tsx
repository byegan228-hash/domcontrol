import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";
import "./theme.css";
import "./theme-parity.css";

// Тема и язык применяются до первой отрисовки, чтобы не было мигания
// светлой темы при загрузке тёмной.
try {
  const theme = JSON.parse(localStorage.getItem("dc-settings-theme") ?? '"dark"');
  document.documentElement.setAttribute("data-theme", theme === "light" ? "light" : "dark");
  const language = JSON.parse(localStorage.getItem("dc-settings-language") ?? '"RU"');
  if (language === "KZ") document.documentElement.setAttribute("lang", "kk");
} catch {
  /* повреждённые настройки — используем значения по умолчанию */
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

// Автообновление интерфейса: при новой сборке на сервере страница сама
// перезагружается и подхватывает новые кнопки/экраны без переустановки
// приложения (работает в браузере, Windows-приложении и Android WebView).
async function readBuildVersion(): Promise<string> {
  try {
    const response = await fetch(`/version.json?t=${Date.now()}`, { cache: "no-store" });
    if (!response.ok) return "";
    const data = (await response.json()) as { build?: string };
    return String(data.build ?? "");
  } catch {
    return "";
  }
}

void (async () => {
  const initial = await readBuildVersion();
  if (!initial) return;
  window.setInterval(async () => {
    const current = await readBuildVersion();
    if (current && current !== initial) {
      window.location.reload();
    }
  }, 30000);
})();

// Офлайн-приложение: service worker кэширует оболочку и все файлы, чтобы
// DomControl запускался без интернета и с рабочего стола, и с телефона.
if ("serviceWorker" in navigator) {
  const register = () => {
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then((registration) => {
        // Если появилось обновление — активируем его при следующем запуске.
        registration.addEventListener("updatefound", () => {
          const worker = registration.installing;
          worker?.addEventListener("statechange", () => {
            if (worker.state === "installed" && navigator.serviceWorker.controller) {
              console.info("DomControl обновлён — перезапустите приложение для новой версии.");
            }
          });
        });
      })
      .catch(() => undefined);
  };

  if (document.readyState === "complete") register();
  else window.addEventListener("load", register);

  // При выходе из офлайна — проверяем обновления.
  window.addEventListener("online", () => {
    navigator.serviceWorker.getRegistration().then((registration) => registration?.update());
  });
}
