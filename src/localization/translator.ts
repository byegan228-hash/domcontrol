import type { Language } from "../types";
import { RU_TO_KZ } from "./kk";

/**
 * Перевод интерфейса на казахский без переписывания каждого экрана.
 *
 * Все подписи в приложении изначально написаны по-русски. Когда пользователь
 * выбирает KZ, слой проходит по текстовым узлам и атрибутам, переводит их по
 * словарю и продолжает переводить новые элементы после обновлений React.
 * При возврате на RU исходный русский текст восстанавливается.
 */

type TextRecord = { original: string };
type AttrRecord = { original: string };

const TEXT_ATTRS = ["placeholder", "title", "aria-label", "alt"];
const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "CODE", "PRE", "TEXTAREA", "INPUT"]);
const SKIP_SELECTOR = "[data-no-translate], [contenteditable='true']";

const textOriginals = new Map<Text, TextRecord>();
const attrOriginals = new Map<Element, Map<string, AttrRecord>>();

let active = false;
let observer: MutationObserver | null = null;

const escapes = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const LETTER = "А-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі";
const sorted = [...RU_TO_KZ].sort((a, b) => b[0].length - a[0].length);
const exact = new Map(sorted);
const exactLower = new Map(sorted.map(([ru, kz]) => [ru.toLowerCase(), kz]));
const phrasePattern = new RegExp(
  `(?<![${LETTER}])(${sorted.map(([ru]) => escapes(ru)).join("|")})(?![${LETTER}])`,
  "giu",
);

function matchCase(source: string, translation: string) {
  if (source === source.toUpperCase() && source !== source.toLowerCase()) {
    return translation.toUpperCase();
  }
  if (/^[А-ЯЁӘҒҚҢӨҰҮҺІ]/.test(source)) {
    return translation.charAt(0).toUpperCase() + translation.slice(1);
  }
  return translation;
}

/** Переводит одну строку: сначала целые фразы, затем отдельные слова. */
export function translateText(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return value;

  const phrase = exact.get(trimmed) ?? exactLower.get(trimmed.toLowerCase());
  if (phrase) {
    const leading = value.slice(0, value.indexOf(trimmed));
    const trailing = value.slice(value.indexOf(trimmed) + trimmed.length);
    return `${leading}${matchCase(trimmed, phrase)}${trailing}`;
  }

  return value.replace(phrasePattern, (match) => {
    const translation = exact.get(match) ?? exactLower.get(match.toLowerCase());
    return translation ? matchCase(match, translation) : match;
  });
}

function shouldSkip(node: Node): boolean {
  const parent = node.parentElement;
  if (!parent) return true;
  if (SKIP_TAGS.has(parent.tagName)) return true;
  if (parent.closest(SKIP_SELECTOR)) return true;
  return false;
}

function translateTextNode(node: Text) {
  if (shouldSkip(node)) return;
  const current = node.nodeValue ?? "";
  if (!/[\u0400-\u04FF]/.test(current)) return;

  const record = textOriginals.get(node);
  if (record) {
    // Уже переведённый текст не трогаем — иначе повторный проход запомнит
    // казахскую строку как «оригинал».
    if (current === translateText(record.original)) return;
    record.original = current;
  } else {
    textOriginals.set(node, { original: current });
  }

  const next = translateText(current);
  if (next !== current) node.nodeValue = next;
}

function translateAttributes(element: Element) {
  if (element.closest(SKIP_SELECTOR)) return;
  for (const name of TEXT_ATTRS) {
    const value = element.getAttribute(name);
    if (!value || !/[\u0400-\u04FF]/.test(value)) continue;

    let records = attrOriginals.get(element);
    if (!records) {
      records = new Map();
      attrOriginals.set(element, records);
    }
    const record = records.get(name);
    if (record) {
      if (value === translateText(record.original)) continue;
      record.original = value;
    } else {
      records.set(name, { original: value });
    }

    const next = translateText(value);
    if (next !== value) element.setAttribute(name, next);
  }
}

function translateElement(root: Element) {
  translateAttributes(root);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    translateTextNode(node as Text);
    node = walker.nextNode();
  }
  root.querySelectorAll("*").forEach((element) => translateAttributes(element));
}

function restore() {
  for (const [node, record] of textOriginals) {
    if (!node.isConnected) continue;
    // React уже мог сам вернуть русский текст (например, подписи меню).
    // Восстанавливаем только те узлы, где ещё стоит наш казахский перевод.
    if (node.nodeValue === translateText(record.original)) node.nodeValue = record.original;
  }
  for (const [element, records] of attrOriginals) {
    if (!element.isConnected) continue;
    for (const [name, record] of records) {
      if (element.getAttribute(name) === translateText(record.original)) {
        element.setAttribute(name, record.original);
      }
    }
  }
  textOriginals.clear();
  attrOriginals.clear();
}

function handleMutations(mutations: MutationRecord[]) {
  if (!active) return;
  for (const mutation of mutations) {
    if (mutation.type === "characterData") {
      const node = mutation.target as Text;
      const record = textOriginals.get(node);
      if (record && node.nodeValue === translateText(record.original)) continue;
      translateTextNode(node);
    } else if (mutation.type === "attributes" && mutation.attributeName) {
      translateAttributes(mutation.target as Element);
    } else {
      mutation.addedNodes.forEach((added) => {
        if (added.nodeType === Node.TEXT_NODE) translateTextNode(added as Text);
        else if (added.nodeType === Node.ELEMENT_NODE) translateElement(added as Element);
      });
    }
  }
}

/** Включает или выключает перевод всего документа. */
export function applyDomLanguage(language: Language) {
  if (language === "KZ") {
    if (typeof document === "undefined") return;
    active = true;
    translateElement(document.body);
    if (!observer) {
      observer = new MutationObserver(handleMutations);
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: TEXT_ATTRS,
      });
    }
  } else {
    active = false;
    observer?.disconnect();
    observer = null;
    if (typeof document !== "undefined") restore();
  }
}

export function translationActive() {
  return active;
}
