# -*- coding: utf-8 -*-
"""Формирует public/app-version.json для автообновления Windows/Android приложений.

Запускать после сборки public/DomControl.exe и public/DomControl-Android.apk.
Версия Windows берётся из python_app/main.py (APP_VERSION), Android — из
android/app/build.gradle.kts (versionCode / versionName).
"""
from __future__ import annotations

import hashlib
import json
import re
from datetime import datetime, timezone
from pathlib import Path

PROJECT = Path(__file__).resolve().parent.parent
SITE = "https://domcontrol-chi.vercel.app"


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def read_windows_version() -> str:
    text = (PROJECT / "python_app" / "main.py").read_text(encoding="utf-8")
    m = re.search(r'APP_VERSION\s*=\s*"([^"]+)"', text)
    if not m:
        raise SystemExit("APP_VERSION не найден в python_app/main.py")
    return m.group(1)


def read_android_version() -> tuple[int, str]:
    text = (PROJECT / "android" / "app" / "build.gradle.kts").read_text(encoding="utf-8")
    code = re.search(r"versionCode\s*=\s*(\d+)", text)
    name = re.search(r'versionName\s*=\s*"([^"]+)"', text)
    if not code or not name:
        raise SystemExit("versionCode/versionName не найдены в build.gradle.kts")
    return int(code.group(1)), name.group(1)


def main() -> None:
    exe = PROJECT / "public" / "DomControl.exe"
    apk = PROJECT / "public" / "DomControl-Android.apk"
    for f in (exe, apk):
        if not f.exists():
            raise SystemExit(f"Не найден файл сборки: {f}")
    manifest = {
        "app": "DomControl",
        "updated": datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z"),
        "windows": {
            "version": read_windows_version(),
            "url": f"{SITE}/DomControl.exe",
            "sha256": sha256(exe),
            "size": exe.stat().st_size,
            "notes": "Автообновление, единый EXE без установки, синхронизация с базой Neon.",
        },
        "android": {
            "versionCode": read_android_version()[0],
            "versionName": read_android_version()[1],
            "url": f"{SITE}/DomControl-Android.apk",
            "sha256": sha256(apk),
            "size": apk.stat().st_size,
        },
    }
    out = PROJECT / "public" / "app-version.json"
    out.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("Saved:", out)
    print(json.dumps(manifest, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
