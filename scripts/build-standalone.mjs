import fs from "node:fs";
import path from "node:path";

/**
 * Собирает автономную версию приложения в один HTML-файл.
 *
 * Внутрь встраиваются JS, CSS и фотографии ЖК, поэтому файл можно скачать,
 * открыть двойным щелчком и пользоваться без сервера и интернета.
 * Запускается автоматически после `vite build`.
 */
const root = process.cwd();
const dist = path.join(root, "dist");
const publicDir = path.join(root, "public");

const indexPath = path.join(dist, "index.html");
const cssPath = path.join(dist, "assets", "index.css");
const jsPath = path.join(dist, "assets", "app.js");

if (!fs.existsSync(indexPath) || !fs.existsSync(jsPath)) {
  console.error("Standalone: сначала выполните vite build");
  process.exit(1);
}

let html = fs.readFileSync(indexPath, "utf8");
let css = fs.existsSync(cssPath) ? fs.readFileSync(cssPath, "utf8") : "";
let js = fs.readFileSync(jsPath, "utf8");

// Внешний шрифт не нужен: при отсутствии сети браузер использует системный.
css = css.replace(/@import\s+url\("https:\/\/fonts\.googleapis\.com[^"]*"\);\s*/g, "");

const mime = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".gif": "image/gif",
};

function walk(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (mime[path.extname(entry.name).toLowerCase()]) out.push(full);
  }
  return out;
}

const assets = [
  ...walk(path.join(publicDir, "complexes_real")),
  ...["icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png", "favicon.png"]
    .map((name) => path.join(publicDir, name))
    .filter((file) => fs.existsSync(file)),
];

for (const file of assets) {
  const rel = "/" + path.relative(publicDir, file).split(path.sep).join("/");
  const dataUri = `data:${mime[path.extname(file).toLowerCase()]};base64,${fs
    .readFileSync(file)
    .toString("base64")}`;
  js = js.split(rel).join(dataUri);
  css = css.split(rel).join(dataUri);
  html = html.split(rel).join(dataUri);
}

// Убираем внешние ссылки и подключаем всё внутрь файла.
html = html.replace(/<link[^>]+rel="manifest"[^>]*>\s*/gi, "");
html = html.replace(/<link[^>]+rel="stylesheet"[^>]*>\s*/gi, "");
html = html.replace(/<script[^>]+src="[^"]*"[^>]*><\/script>\s*/gi, "");
html = html.replace(
  /<link[^>]+rel="icon"[^>]*>/i,
  '<link rel="icon" href="data:image/png;base64,' +
    fs.readFileSync(path.join(publicDir, "favicon.png")).toString("base64") +
    '" />',
);

const safeJs = js.replace(/<\/script/gi, "<\\/script");
html = html.replace("</head>", () => `<style>\n${css}\n</style>\n</head>`);
html = html.replace(
  "</body>",
  () =>
    `<script>\n${safeJs}\n</script>\n<!-- DomControl standalone offline build -->\n</body>`,
);

const targetDist = path.join(dist, "DomControl.html");
const targetPublic = path.join(publicDir, "DomControl.html");
fs.writeFileSync(targetDist, html, "utf8");
fs.writeFileSync(targetPublic, html, "utf8");

// Метка сборки для автообновления интерфейса (main.tsx опрашивает version.json
// и перезагружает страницу, когда на сервере появилась новая сборка).
fs.writeFileSync(
  path.join(dist, "version.json"),
  JSON.stringify({ app: "DomControl", build: new Date().toISOString() }, null, 2) + "\n",
  "utf8",
);
console.log(
  `Standalone: dist/DomControl.html (${(Buffer.byteLength(html) / 1024 / 1024).toFixed(2)} МБ)`,
);
