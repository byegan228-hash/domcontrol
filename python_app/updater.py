"""Автообновление DomControl.exe (Windows).

При запуске собранное приложение (PyInstaller) в фоновом потоке запрашивает
`app-version.json` на сайте. Если там указана более новая версия Windows-сборки,
файл скачивается во временную папку, проверяется SHA-256 и после подтверждения
пользователя заменяет текущий EXE и перезапускает приложение.

Данные и вход сохраняются: приложение хранит настройки в QSettings и
localStorage WebView2, а новая версия открывает тот же сайт и ту же базу Neon.
"""
from __future__ import annotations

import hashlib
import json
import os
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

from PySide6.QtCore import QThread, Signal

UPDATE_MANIFEST_URL = os.getenv(
    "DOMCONTROL_UPDATE_URL", "https://domcontrol-chi.vercel.app/app-version.json"
).strip()


def version_tuple(value: str) -> tuple[int, ...]:
    parts: list[int] = []
    for piece in str(value or "").replace("-", ".").split("."):
        digits = "".join(ch for ch in piece if ch.isdigit())
        if digits:
            parts.append(int(digits))
    return tuple(parts) or (0,)


def is_newer(remote: str, current: str) -> bool:
    return version_tuple(remote) > version_tuple(current)


class UpdateChecker(QThread):
    """Фоновая проверка и загрузка новой версии Windows-приложения."""

    update_available = Signal(dict)

    def __init__(self, current_version: str, manifest_url: str = UPDATE_MANIFEST_URL, parent=None) -> None:
        super().__init__(parent)
        self.current_version = current_version
        self.manifest_url = manifest_url

    def run(self) -> None:  # noqa: D401
        try:
            manifest = self._load_manifest()
            windows = manifest.get("windows") or {}
            remote_version = str(windows.get("version") or "").strip()
            url = str(windows.get("url") or "").strip()
            if not remote_version or not url or not is_newer(remote_version, self.current_version):
                return
            expected_hash = str(windows.get("sha256") or "").strip().lower()
            temp_path = self._download(url, expected_hash)
            if not temp_path:
                return
            self.update_available.emit(
                {
                    "version": remote_version,
                    "path": temp_path,
                    "notes": str(windows.get("notes") or ""),
                    "size": int(windows.get("size") or 0),
                }
            )
        except Exception:
            # Нет интернета / сайт недоступен — тихо пропускаем, приложение работает дальше.
            return

    def _load_manifest(self) -> dict:
        request = urllib.request.Request(
            f"{self.manifest_url}?t={int(time.time())}",
            headers={"User-Agent": f"DomControl/{self.current_version}", "Cache-Control": "no-cache"},
        )
        with urllib.request.urlopen(request, timeout=12) as response:
            return json.loads(response.read().decode("utf-8"))

    def _download(self, url: str, expected_hash: str) -> str:
        separator = "&" if "?" in url else "?"
        request = urllib.request.Request(
            f"{url}{separator}t={int(time.time())}",
            headers={"User-Agent": f"DomControl/{self.current_version}", "Cache-Control": "no-cache"},
        )
        fd, target = tempfile.mkstemp(prefix="DomControl_update_", suffix=".exe")
        os.close(fd)
        digest = hashlib.sha256()
        try:
            with urllib.request.urlopen(request, timeout=180) as response, open(target, "wb") as out:
                while True:
                    chunk = response.read(1024 * 256)
                    if not chunk:
                        break
                    out.write(chunk)
                    digest.update(chunk)
            if expected_hash and digest.hexdigest().lower() != expected_hash:
                Path(target).unlink(missing_ok=True)
                return ""
            return target
        except Exception:
            Path(target).unlink(missing_ok=True)
            return ""


def _ps_quote(value: str) -> str:
    return "'" + str(value).replace("'", "''") + "'"


def apply_update(new_path: str) -> bool:
    """Запускает скрытый PowerShell-скрипт замены EXE после выхода приложения."""
    if not getattr(sys, "frozen", False):
        return False
    target = str(Path(sys.executable).resolve())
    new_file = str(Path(new_path).resolve())
    if not Path(new_file).exists():
        return False

    script = f"""$ErrorActionPreference = 'SilentlyContinue'
$pidToWait = {os.getpid()}
$newFile = {_ps_quote(new_file)}
$targetFile = {_ps_quote(target)}
Wait-Process -Id $pidToWait -Timeout 30 -ErrorAction SilentlyContinue
Start-Sleep -Milliseconds 800
$ok = $false
for ($i = 0; $i -lt 60; $i++) {{
    try {{
        Copy-Item -LiteralPath $newFile -Destination $targetFile -Force -ErrorAction Stop
        $ok = $true
        break
    }} catch {{
        Start-Sleep -Milliseconds 500
    }}
}}
if ($ok) {{
    Start-Process -FilePath $targetFile
    Remove-Item -LiteralPath $newFile -Force -ErrorAction SilentlyContinue
}}
Remove-Item -LiteralPath $PSCommandPath -Force -ErrorAction SilentlyContinue
"""
    script_dir = Path(tempfile.gettempdir()) / "DomControlUpdate"
    script_dir.mkdir(parents=True, exist_ok=True)
    script_path = script_dir / f"apply_update_{os.getpid()}.ps1"
    script_path.write_text(script, encoding="utf-8-sig")

    creation_flags = 0
    if os.name == "nt":
        creation_flags = getattr(subprocess, "CREATE_NO_WINDOW", 0)
    try:
        subprocess.Popen(
            [
                "powershell",
                "-NoProfile",
                "-ExecutionPolicy",
                "Bypass",
                "-WindowStyle",
                "Hidden",
                "-File",
                str(script_path),
            ],
            creationflags=creation_flags,
            close_fds=True,
        )
        return True
    except Exception:
        return False
