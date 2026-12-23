/**
 * Единое сохранение файлов для всех платформ DomControl:
 * - Android-приложение (WebView) — через нативный мост AndroidFiles в «Загрузки»;
 * - iPhone / iPad — через системное меню «Поделиться» (сохранение в «Файлы»);
 * - браузер и Python-приложение Windows — обычное скачивание по ссылке a[download].
 *
 * Ссылка обязательно добавляется в DOM перед кликом: так её перехватывает
 * Python-оболочка Windows (событие click на a[download]), а мобильные браузеры
 * корректно начинают загрузку. Ссылку и blob-URL освобождаем с задержкой,
 * чтобы браузер успел прочитать файл.
 */

export interface AndroidFilesBridge {
  saveFile?: (base64: string, filename: string, mime: string) => void;
  saveReceipt?: (base64: string, filename: string, mime: string) => void;
}

declare global {
  interface Window {
    AndroidFiles?: AndroidFilesBridge;
  }
}

export type SaveResult = "android" | "share" | "download";

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function isAppleMobile(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  window.setTimeout(() => {
    link.remove();
    URL.revokeObjectURL(url);
  }, 15000);
}

export function saveFile(
  filename: string,
  content: string | Uint8Array | Blob,
  mime = "application/octet-stream",
): SaveResult {
  if (typeof window === "undefined") return "download";

  // Android WebView: blob-скачивание не поддерживается, пишем через мост.
  const bridge = window.AndroidFiles;
  if (bridge && (bridge.saveFile || bridge.saveReceipt)) {
    const bytes =
      typeof content === "string"
        ? new TextEncoder().encode(content)
        : content instanceof Blob
          ? null
          : content;
    if (bytes) {
      const encoded = bytesToBase64(bytes);
      if (bridge.saveFile) bridge.saveFile(encoded, filename, mime);
      else bridge.saveReceipt?.(encoded, filename, mime);
      return "android";
    }
  }

  const blob =
    content instanceof Blob
      ? content
      : new Blob([typeof content === "string" ? content : (content as unknown as BlobPart)], {
          type: mime,
        });

  // iPhone/iPad: a[download] для blob-URL часто открывает файл вместо сохранения,
  // поэтому предлагаем системное меню «Поделиться» → «Сохранить в Файлы».
  if (
    isAppleMobile() &&
    typeof File !== "undefined" &&
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function"
  ) {
    try {
      const file = new File([blob], filename, { type: mime });
      if (navigator.canShare({ files: [file] })) {
        navigator
          .share({ files: [file], title: filename })
          .catch((error: unknown) => {
            const name = (error as { name?: string } | null)?.name;
            if (name !== "AbortError") triggerDownload(blob, filename);
          });
        return "share";
      }
    } catch {
      /* переходим к обычному скачиванию */
    }
  }

  triggerDownload(blob, filename);
  return "download";
}
