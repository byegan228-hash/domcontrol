"""Сборка DomControl.exe (Python + PySide6 + QtWebView/WebView2) через PyInstaller."""
from __future__ import annotations

import subprocess
import sys
from pathlib import Path

import PySide6

ROOT = Path(__file__).resolve().parent
PKG = Path(PySide6.__file__).resolve().parent
PLUGIN = PKG / "plugins" / "webview" / "qtwebview_webview2.dll"

args = [
    sys.executable, "-m", "PyInstaller",
    "--noconfirm", "--clean", "--onefile", "--windowed",
    "--name", "DomControl",
    "--icon", str(ROOT / "assets" / "domcontrol.ico"),
    "--add-data", f"{ROOT / 'assets'};assets",
    "--hidden-import", "PySide6.QtWebView",
    "--hidden-import", "updater",
    "--hidden-import", "native_main",
    "--hidden-import", "pages",
    "--hidden-import", "api",
    "--hidden-import", "theme",
    "--hidden-import", "widgets",
    "--exclude-module", "PySide6.QtWebEngineCore",
    "--exclude-module", "PySide6.QtWebEngineWidgets",
    "--exclude-module", "PySide6.QtWebEngineQuick",
    "--exclude-module", "PySide6.QtQuick",
    "--exclude-module", "PySide6.QtQml",
    "--exclude-module", "PySide6.Qt3DCore",
    "--exclude-module", "PySide6.QtMultimedia",
]
if PLUGIN.exists():
    args += ["--add-binary", f"{PLUGIN};PySide6/plugins/webview"]
args.append(str(ROOT / "main.py"))

print("PyInstaller:", " ".join(str(a) for a in args[:8]), "...")
raise SystemExit(subprocess.call(args, cwd=ROOT))
