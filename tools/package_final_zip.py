"""Формирование итогового архива проекта DomControl (source + database + docs + builds)."""
from __future__ import annotations

import os
import zipfile
from pathlib import Path

PROJECT = Path(r"C:\Users\byega\Downloads\Telegram Desktop\DomControl-PWA\DomControl")
OUTPUTS = [
    PROJECT.parent.parent / "DomControl-Final-Project.zip",
    Path(r"C:\Users\byega\Downloads\DomControl-Final-Project.zip"),
]

EXCLUDE_DIRS = {
    ".git", "node_modules", "dist", "release", ".vercel", ".neon", "__pycache__",
    ".venv", "obj", "bin", ".cache", ".gradle", "build",
}
EXCLUDE_REL_DIRS = {
    "python_app/build", "python_app/dist", "docs/final-report-assets/render",
    "android/app/build", "android/.gradle",
}
EXCLUDE_NAMES = {
    ".env.local", ".env", "cloudflared.exe", "local.properties", "keystore.properties",
    "domcontrol-release.keystore",
}

SUBMISSION = """DOMCONTROL — ИТОГОВЫЙ ПРОЕКТ (Усик Евгений, ИС-24Б)

Что внутри архива
- python_app/ — основное приложение на Python 3 + PySide6: QtWebView/WebView2 с единым веб-интерфейсом DomControl, резервный нативный режим (--native), requirements.txt, README, build_exe.py/bat
- functions/api/index.ts, neon.ts — облачный API Neon Functions (TypeScript, Hono) и конфигурация Neon
- src/, public/ — веб-версия React + TypeScript + Vite, PWA и установочные файлы
- android/ — исходный код Android-приложения (Java, WebView, Gradle)
- database/ — SQL-экспорт рабочей базы Neon (схема, данные, полный дамп)
- docs/report/ — итоговый индивидуальный отчёт .docx
- docs/DomControl_IT_project_video.mp4 — итоговый видеоролик (2 мин 12 с, озвучка ElevenLabs — голос George)
- docs/video_script.md — сценарий видеоролика
- docs/final-report-assets/ — диаграммы и скриншоты отчёта
- README.md, run_python.bat, .env.example — инструкции по запуску

Быстрый запуск основного приложения
    pip install -r python_app\\requirements.txt
    python python_app\\main.py
или запустить run_python.bat. Резервный нативный режим: python python_app\\main.py --native.
Готовая Windows-сборка: public/DomControl.exe — один исполняемый файл (~49 МБ), запускается двойным щелчком без установки и распаковки.
Автообновление: интерфейс обновляется с сайта автоматически; EXE и APK при запуске проверяют public/app-version.json и предлагают установить новую версию без переустановки.
Для Windows-приложения нужен системный Microsoft Edge WebView2 Runtime (в Windows 11 установлен по умолчанию) и интернет для синхронизации с общей базой Neon.
Android-сборка: public/DomControl-Android.apk.
Сайт: https://domcontrol-chi.vercel.app
GitHub: https://github.com/byegan228-hash/domcontrol
API: https://br-plain-wildflower-bg4wvdcz-api.compute.c-9.eu-central-1.aws.neon.tech

Демо-аккаунты
    admin@domcontrol.kz / admin1234
    director@domcontrol.kz, manager@domcontrol.kz, dispatcher@domcontrol.kz,
    accountant@domcontrol.kz, technician@domcontrol.kz, resident@domcontrol.kz / demo1234

Важно: файл .env.local с секретами (DATABASE_URL, DC_SECRET, GROQ_API_KEY) в архив не включён.
Пример переменных окружения — в .env.example. Продакшен-API уже развёрнут и работает с общей базой Neon.
"""


def excluded(rel: Path) -> bool:
    parts = rel.parts
    if any(p in EXCLUDE_DIRS for p in parts[:-1]):
        return True
    rel_posix = rel.as_posix()
    if any(rel_posix == d or rel_posix.startswith(d + "/") for d in EXCLUDE_REL_DIRS):
        return True
    if rel.name in EXCLUDE_NAMES or rel.suffix.lower() in {".pyc", ".pyo", ".keystore", ".jks"} or rel.name.endswith(".spec"):
        return True
    return False


def build_zip(out: Path) -> None:
    out.parent.mkdir(parents=True, exist_ok=True)
    files = []
    for path in PROJECT.rglob("*"):
        if not path.is_file():
            continue
        rel = path.relative_to(PROJECT)
        if excluded(rel):
            continue
        files.append((path, rel))
    files.sort(key=lambda x: x[1].as_posix())
    with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6, allowZip64=True) as zf:
        zf.writestr("DomControl-Final/SUBMISSION.txt", SUBMISSION.replace("\n", "\r\n").encode("utf-8"))
        for path, rel in files:
            zf.write(path, arcname="DomControl-Final/" + rel.as_posix())
    print("ZIP:", out, round(out.stat().st_size / 1024 / 1024, 2), "MB files:", len(files))


if __name__ == "__main__":
    for out in OUTPUTS:
        build_zip(out)
