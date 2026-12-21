/* DomControl PWA service worker.
   Офлайн-режим: при установке кэшируем оболочку приложения и все статические
   файлы (JS/CSS/шрифты/иконки/фото ЖК), затем отдаём их из кэша сразу —
   даже без сети. Обновления подхватываются в фоне. */

const VERSION = "domcontrol-v5";
const SHELL = "/index.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(VERSION);
      // Оболочка обязательна, остальное кэшируем по мере сил.
      await cache.addAll([SHELL, "/manifest.webmanifest", "/icon-192.png", "/icon-512.png"]).catch(() => undefined);

      // Список всех файлов сборки: Vite кладёт манифест рядом с index.html.
      try {
        const manifestResponse = await fetch("/.vite/manifest.json", { cache: "no-store" });
        if (manifestResponse.ok) {
          const manifest = await manifestResponse.json();
          const files = new Set();
          for (const entry of Object.values(manifest)) {
            if (entry?.file) files.add("/" + entry.file);
            (entry?.css ?? []).forEach((css) => files.add("/" + css));
            (entry?.assets ?? []).forEach((asset) => files.add("/" + asset));
          }
          await Promise.allSettled([...files].map((url) => cache.add(url)));
        }
      } catch {
        /* манифест недоступен — кэшируем по факту первого запроса */
      }

      // Фотографии ЖК и прочие публичные файлы.
      const publicFiles = [
        "/complexes_real/triumph-astany.jpg",
        "/complexes_real/bigville-pokolenie.jpg",
        "/complexes_real/nexpo-classic-style.jpg",
        "/complexes_real/qasteev.jpg",
        "/apple-touch-icon.png",
        "/favicon.png",
      ];
      await Promise.allSettled(publicFiles.map((url) => cache.add(url)));

      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "skip-waiting") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Навигация: свежая страница из сети, при отсутствии связи — сохранённая оболочка.
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(VERSION);
        try {
          const fresh = await fetch(request);
          cache.put(SHELL, fresh.clone());
          return fresh;
        } catch {
          return (await cache.match(SHELL)) || (await cache.match("/"));
        }
      })(),
    );
    return;
  }

  // Файлы приложения: сеть первым, кэш — офлайн-запас (обновления приходят сразу).
  event.respondWith(
    (async () => {
      const cache = await caches.open(VERSION);
      try {
        const response = await fetch(request);
        if (response.ok) cache.put(request, response.clone());
        return response;
      } catch {
        return (await cache.match(request)) || (await cache.match(SHELL)) || Response.error();
      }
    })(),
  );
});
