import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";

// Standalone Vite config — no Figma Make plugins required.
// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  build: {
    // Манифест сборки нужен service worker'у, чтобы сразу закэшировать все
    // файлы приложения и запускаться офлайн без первого интернета.
    manifest: true,
    rollupOptions: {
      output: {
        // Стабильные имена файлов — офлайн-кэш остаётся валидным между обновлениями.
        entryFileNames: "assets/app.js",
        chunkFileNames: "assets/[name].js",
        assetFileNames: "assets/[name][extname]",
      },
    },
  },
  server: {
    // host: true lets you open the dev server from a phone on the same Wi-Fi.
    host: true,
    port: 8443,
    strictPort: true,
  },
  preview: {
    host: true,
    port: 4173,
  },
});
