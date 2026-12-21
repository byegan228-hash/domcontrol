/**
 * Генерирует theme-parity.css: те же размеры, отступы и типографика,
 * что заданы для тёмной темы, но для светлой. Тема должна менять
 * только цвета, а не размеры и шрифты.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = readFileSync(join(root, "src", "theme.css"), "utf8");

const LAYOUT_PROPS = new Set([
  "font-size",
  "font-weight",
  "letter-spacing",
  "line-height",
  "padding",
  "padding-top",
  "padding-right",
  "padding-bottom",
  "padding-left",
  "margin",
  "margin-top",
  "margin-right",
  "margin-bottom",
  "margin-left",
  "gap",
  "row-gap",
  "column-gap",
  "height",
  "min-height",
  "max-height",
  "width",
  "min-width",
  "max-width",
  "border-radius",
  "text-transform",
]);

/** Разбирает CSS на правила, корректно пропуская комментарии и вложенность. */
function parseRules(css) {
  const rules = [];
  let i = 0;
  const len = css.length;
  while (i < len) {
    // пропускаем пробелы и комментарии
    if (css[i] === "/" && css[i + 1] === "*") {
      const end = css.indexOf("*/", i + 2);
      i = end === -1 ? len : end + 2;
      continue;
    }
    if (/\s/.test(css[i])) {
      i += 1;
      continue;
    }
    const selectorStart = i;
    let depthParen = 0;
    while (i < len) {
      const ch = css[i];
      if (ch === "(") depthParen += 1;
      else if (ch === ")") depthParen -= 1;
      else if (ch === "{" && depthParen === 0) break;
      else if (ch === "}" ) {
        // лишняя скобка
        rules.push({ selector: css.slice(selectorStart, i).trim(), body: "" });
        i += 1;
        break;
      }
      i += 1;
    }
    if (i >= len) break;
    const selector = css.slice(selectorStart, i).trim();
    i += 1; // {
    const bodyStart = i;
    let depth = 1;
    while (i < len && depth > 0) {
      if (css[i] === "{") depth += 1;
      else if (css[i] === "}") depth -= 1;
      i += 1;
    }
    const body = css.slice(bodyStart, i - 1);
    rules.push({ selector, body });
  }
  return rules;
}

/** Разбивает тело правила на объявления (без вложенных правил). */
function declarations(body) {
  if (body.includes("{")) return null;
  return body
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const idx = part.indexOf(":");
      if (idx === -1) return null;
      return {
        prop: part.slice(0, idx).trim().toLowerCase(),
        value: part.slice(idx + 1).trim(),
      };
    })
    .filter(Boolean);
}

const out = [];

function walk(cssText, mediaPrefix = "") {
  for (const rule of parseRules(cssText)) {
    if (rule.selector.startsWith("@media")) {
      walk(rule.body, `${mediaPrefix}${rule.selector}\n  `);
      continue;
    }
    if (!rule.selector.includes('[data-theme="dark"]')) continue;
    const decls = declarations(rule.body);
    if (!decls) continue;
    const keep = decls.filter((d) => LAYOUT_PROPS.has(d.prop));
    if (keep.length === 0) continue;
    const lightSelector = rule.selector.replaceAll('[data-theme="dark"]', '[data-theme="light"]');
    const indent = mediaPrefix ? "  " : "";
    out.push(`${indent}${lightSelector} {`);
    for (const d of keep) out.push(`${indent}  ${d.prop}: ${d.value};`);
    out.push(`${indent}}`);
  }
}

walk(source);

const banner = `/* СГЕНЕРИРОВАНО scripts/gen-theme-parity.mjs — не редактировать вручную.
   Повторяет размеры/отступы/шрифты тёмной темы для светлой,
   чтобы переключение темы меняло только цвета. */\n`;

writeFileSync(join(root, "src", "theme-parity.css"), banner + out.join("\n") + "\n", "utf8");
console.log("theme-parity.css:", out.length, "правил");
