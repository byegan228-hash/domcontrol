"""DomControl Desktop — основное приложение на Python + PySide6.

Визуальная часть — единый веб-интерфейс DomControl (React), который открывается
в нативном окне PySide6 (QMainWindow) через QtWebView / Microsoft Edge WebView2.
Стандартная рамка окна Windows обеспечивает перемещение, изменение размера,
сворачивание, разворачивание и закрытие окна. Python-оболочка отвечает за окно,
настройки, сессию, горячие клавиши, скачивание квитанций и сборку.

Запуск:
    python python_app/main.py

Резервный полностью нативный режим PySide6 (без WebView2):
    python python_app/main.py --native
"""
from __future__ import annotations

import json
import os
import sys
from pathlib import Path

# На Windows используем системный Microsoft Edge WebView2.
if os.name == "nt":
    os.environ.setdefault("QT_WEBVIEW_PLUGIN", "webview2")

from PySide6.QtCore import QEvent, QSettings, QSize, Qt, QTimer, QUrl
from PySide6.QtGui import QDesktopServices, QIcon, QKeySequence, QShortcut
from PySide6.QtWidgets import QApplication, QMainWindow, QMessageBox, QWidget
from PySide6.QtWebView import QWebView, QWebViewLoadingInfo, QWebViewSettings

from updater import UpdateChecker, apply_update

ORG_NAME = "DomControl"
APP_NAME = "DomControl Desktop"
APP_VERSION = "1.1.4"
DEFAULT_URL = "https://domcontrol-chi.vercel.app/?native=windows"


def resource_path(relative: str) -> Path:
    base = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent))
    return base / relative


def make_app_icon() -> QIcon:
    for name in ("assets/domcontrol.ico", "assets/domcontrol.png"):
        candidate = resource_path(name)
        if candidate.exists():
            icon = QIcon(str(candidate))
            if not icon.isNull():
                return icon
    return QIcon()


class DomControlWebView(QWebView):
    """Встроенный WebView2 с обработкой клавиш."""

    def __init__(self, controller: "DomControlWindow") -> None:
        super().__init__()
        self.controller = controller

    def keyPressEvent(self, event) -> None:  # noqa: N802
        if self.controller.handle_shortcut(event.key(), event.modifiers()):
            return
        super().keyPressEvent(event)


class DomControlWindow(QMainWindow):
    """Нативное окно Windows (QMainWindow) с веб-интерфейсом DomControl внутри QtWebView."""

    def __init__(self, app: QApplication) -> None:
        super().__init__()
        self.app = app
        self.settings = QSettings(ORG_NAME, APP_NAME)
        self.url = self._resolve_url()
        self.is_fullscreen = False
        self._start_maximized = False
        self._load_attempts = 0
        self._error_box_open = False
        self._last_download_token = ""
        self._download_checks: list[dict] = []
        self._update_checker: UpdateChecker | None = None

        # Явно задаём стандартную рамку Windows: заголовок, свернуть, развернуть, закрыть.
        self.setWindowFlags(
            Qt.WindowType.Window
            | Qt.WindowType.WindowTitleHint
            | Qt.WindowType.WindowSystemMenuHint
            | Qt.WindowType.WindowMinimizeButtonHint
            | Qt.WindowType.WindowMaximizeButtonHint
            | Qt.WindowType.WindowCloseButtonHint
        )
        self.setWindowTitle("DomControl — управление ЖК")
        icon = make_app_icon()
        if not icon.isNull():
            self.setWindowIcon(icon)
        self.setMinimumSize(QSize(1024, 660))

        self.webview = DomControlWebView(self)
        if not icon.isNull():
            self.webview.setIcon(icon)
        web_settings = self.webview.settings()
        for attribute in (
            QWebViewSettings.WebAttribute.LocalStorageEnabled,
            QWebViewSettings.WebAttribute.JavaScriptEnabled,
            QWebViewSettings.WebAttribute.AllowFileAccess,
            QWebViewSettings.WebAttribute.LocalContentCanAccessFileUrls,
        ):
            web_settings.setAttribute(attribute, True)

        container = QWidget.createWindowContainer(self.webview, self)
        container.setFocusPolicy(Qt.FocusPolicy.StrongFocus)
        container.setMinimumSize(QSize(640, 420))
        self.setCentralWidget(container)

        self.webview.titleChanged.connect(self._on_title_changed)
        self.webview.loadingChanged.connect(self._on_loading_changed)
        self.webview.urlChanged.connect(self._on_url_changed)

        self._install_shortcuts()
        self._restore_geometry()

        # Опрос страницы: перехват скачиваний (квитанции, CSV и др.)
        self._download_timer = QTimer(self)
        self._download_timer.setInterval(600)
        self._download_timer.timeout.connect(self._poll_downloads)
        self._download_timer.start()

    # ── Запуск ───────────────────────────────────────────────────────
    def start(self) -> None:
        if self._start_maximized:
            self.showMaximized()
        else:
            self.show()
        self.raise_()
        self.activateWindow()
        QTimer.singleShot(80, self.load)
        # Автообновление EXE: проверяем app-version.json только у собранного приложения.
        if getattr(sys, "frozen", False) and os.getenv("DOMCONTROL_NO_UPDATE") != "1":
            QTimer.singleShot(2500, self._check_updates)

    # ── Горячие клавиши ─────────────────────────────────────────────
    def _install_shortcuts(self) -> None:
        def bind(sequence, handler) -> None:
            shortcut = QShortcut(QKeySequence(sequence), self)
            shortcut.setContext(Qt.ShortcutContext.WindowShortcut)
            shortcut.activated.connect(handler)

        bind("F5", self.webview.reload)
        bind("Ctrl+R", self.webview.reload)
        bind("F11", self.toggle_fullscreen)
        bind("Esc", self._exit_fullscreen)
        bind("Alt+Left", self._go_back)
        bind("Alt+Right", self._go_forward)

    def handle_shortcut(self, key, modifiers) -> bool:
        if key == Qt.Key.Key_F5 or (key == Qt.Key.Key_R and modifiers & Qt.KeyboardModifier.ControlModifier):
            self.webview.reload()
            return True
        if key == Qt.Key.Key_F11:
            self.toggle_fullscreen()
            return True
        if key == Qt.Key.Key_Escape and self.is_fullscreen:
            self._exit_fullscreen()
            return True
        if key == Qt.Key.Key_Left and modifiers & Qt.KeyboardModifier.AltModifier and self.webview.canGoBack():
            self.webview.goBack()
            return True
        if key == Qt.Key.Key_Right and modifiers & Qt.KeyboardModifier.AltModifier and self.webview.canGoForward():
            self.webview.goForward()
            return True
        return False

    def _go_back(self) -> None:
        if self.webview.canGoBack():
            self.webview.goBack()

    def _go_forward(self) -> None:
        if self.webview.canGoForward():
            self.webview.goForward()

    def _exit_fullscreen(self) -> None:
        if self.is_fullscreen:
            self.is_fullscreen = False
            self.showNormal()

    # ── URL и загрузка ───────────────────────────────────────────────
    @staticmethod
    def _resolve_url() -> QUrl:
        value = (os.getenv("DOMCONTROL_WEB_URL") or DEFAULT_URL).strip()
        if "?" not in value and value.startswith(("http://", "https://")) and "native=" not in value:
            value += ("&" if "?" in value else "?") + "native=windows"
        return QUrl(value)

    def load(self) -> None:
        self._load_attempts = 0
        self._error_box_open = False
        self.webview.setUrl(self.url)

    def _on_title_changed(self, title: str) -> None:
        title = (title or "").strip()
        if not title or title.startswith("file://"):
            return
        if "domcontrol" in title.lower():
            self.setWindowTitle(title if "DomControl" in title else f"DomControl — {title}")
        else:
            self.setWindowTitle(f"DomControl — {title}")

    def _on_url_changed(self, url: QUrl) -> None:
        pass

    def _on_loading_changed(self, info: QWebViewLoadingInfo) -> None:
        status = info.status()
        if status == QWebViewLoadingInfo.LoadStatus.Succeeded:
            self._load_attempts = 0
            self._error_box_open = False
            self._poll_downloads()
            return
        if status == QWebViewLoadingInfo.LoadStatus.Failed:
            message = info.errorString() or "нет соединения"
            self._load_attempts += 1
            if self._load_attempts <= 3:
                self.setWindowTitle(f"DomControl — повтор подключения ({self._load_attempts}/3)…")
                QTimer.singleShot(1500, self.webview.reload)
            elif not self._error_box_open:
                self._error_box_open = True
                QTimer.singleShot(100, lambda: self._show_load_error(message))

    def _show_load_error(self, message: str) -> None:
        box = QMessageBox(self)
        box.setIcon(QMessageBox.Icon.Warning)
        box.setWindowTitle("DomControl")
        box.setText("Не удалось открыть интерфейс DomControl.")
        box.setInformativeText(
            f"Проверьте подключение к интернету и повторите попытку.\n\nТехническая информация: {message}"
        )
        retry = box.addButton("Повторить", QMessageBox.ButtonRole.AcceptRole)
        box.addButton("Выход", QMessageBox.ButtonRole.RejectRole)
        box.exec()
        if box.clickedButton() == retry:
            self.load()
        else:
            self.close()

    # ── Загрузки (квитанции, CSV) ────────────────────────────────────
    def _poll_downloads(self) -> None:
        script = r"""
        (() => {
          if (!window.__dcDownloadHook) {
            window.__dcDownloadHook = true;
            document.addEventListener('click', function (event) {
              try {
                const target = event.target;
                const anchor = target && target.closest ? target.closest('a[download]') : null;
                if (anchor) {
                  window.__dcDownload = JSON.stringify({
                    name: anchor.getAttribute('download') || '',
                    ts: Date.now()
                  });
                }
              } catch (err) {}
            }, true);
          }
          return window.__dcDownload || '';
        })()
        """

        def callback(result) -> None:
            if not result or not isinstance(result, str):
                return
            try:
                payload = json.loads(result)
            except Exception:
                return
            name = str(payload.get("name") or "")
            ts = int(payload.get("ts") or 0)
            token = f"{ts}:{name}"
            if token != self._last_download_token:
                self._last_download_token = token
                self._watch_download(name, ts)

        try:
            self.webview.runJavaScript(script, callback)
        except Exception:
            pass

    def _watch_download(self, name: str, ts: int) -> None:
        downloads = Path.home() / "Downloads"
        if not downloads.exists():
            return
        safe_name = os.path.basename(name.replace("\\", "/")) if name else ""
        stem = Path(safe_name).stem if safe_name else ""
        suffix = Path(safe_name).suffix.lower() if safe_name else ""
        check = {
            "dir": downloads,
            "name": safe_name,
            "stem": stem,
            "suffix": suffix,
            "started": ts / 1000.0,
            "tries": 0,
        }
        self._download_checks.append(check)
        QTimer.singleShot(350, lambda c=check: self._check_download(c))

    def _check_download(self, check: dict) -> None:
        if check["tries"] > 24:
            return
        check["tries"] += 1
        directory: Path = check["dir"]
        threshold = check["started"] - 4.0
        candidates: list[Path] = []
        try:
            for item in directory.iterdir():
                if not item.is_file():
                    continue
                if item.stat().st_mtime < threshold:
                    continue
                if check["name"]:
                    if item.name == check["name"] or (
                        check["stem"] and item.name.startswith(check["stem"]) and item.suffix.lower() == check["suffix"]
                    ):
                        candidates.append(item)
                else:
                    candidates.append(item)
        except OSError:
            pass
        if not candidates:
            QTimer.singleShot(350, lambda: self._check_download(check))
            return
        newest = max(candidates, key=lambda p: p.stat().st_mtime)
        if os.getenv("DOMCONTROL_NO_OPEN") != "1":
            QTimer.singleShot(250, lambda p=newest: QDesktopServices.openUrl(QUrl.fromLocalFile(str(p))))

    # ── Геометрия и полноэкранный режим ─────────────────────────────
    def _restore_geometry(self) -> None:
        screen = self.app.primaryScreen()
        available = screen.availableGeometry() if screen is not None else None
        try:
            x = int(self.settings.value("window/x", -1))
            y = int(self.settings.value("window/y", -1))
            w = int(self.settings.value("window/w", 0))
            h = int(self.settings.value("window/h", 0))
        except Exception:
            x = y = -1
            w = h = 0
        if available is not None:
            if w < 900 or h < 600:
                w = min(1440, max(1100, available.width() - 80))
                h = min(900, max(680, available.height() - 80))
                x = available.x() + (available.width() - w) // 2
                y = available.y() + (available.height() - h) // 2
            else:
                if x < available.x() - 50 or y < available.y() - 50:
                    x = available.x() + max(0, (available.width() - w) // 2)
                    y = available.y() + max(0, (available.height() - h) // 2)
                w = min(w, available.width())
                h = min(h, available.height())
        else:
            w, h, x, y = 1440, 900, 80, 60
        self.setGeometry(x, y, w, h)
        self._start_maximized = str(self.settings.value("window/maximized", "0")) == "1"

    def save_geometry(self) -> None:
        try:
            if self.is_fullscreen:
                return
            maximized = bool(self.windowState() & Qt.WindowState.WindowMaximized)
            if maximized:
                self.settings.setValue("window/maximized", "1")
                return
            self.settings.setValue("window/maximized", "0")
            geometry = self.normalGeometry() if self.isMaximized() else self.geometry()
            self.settings.setValue("window/x", geometry.x())
            self.settings.setValue("window/y", geometry.y())
            self.settings.setValue("window/w", geometry.width())
            self.settings.setValue("window/h", geometry.height())
        except Exception:
            pass

    def toggle_fullscreen(self) -> None:
        if self.is_fullscreen:
            self._exit_fullscreen()
        else:
            self.is_fullscreen = True
            self.showFullScreen()

    # ── Автообновление приложения ───────────────────────────────────
    def _check_updates(self) -> None:
        if self._update_checker is not None and self._update_checker.isRunning():
            return
        self._update_checker = UpdateChecker(APP_VERSION)
        self._update_checker.update_available.connect(self._on_update_available)
        self._update_checker.start()

    def _on_update_available(self, info: dict) -> None:
        version = str(info.get("version") or "")
        path = str(info.get("path") or "")
        if not version or not path:
            return
        box = QMessageBox(self)
        box.setWindowTitle("DomControl — обновление")
        box.setIcon(QMessageBox.Icon.Information)
        box.setText(f"Доступна новая версия DomControl {version}.")
        box.setInformativeText(
            "Обновить приложение сейчас? Оно перезапустится автоматически, вход и данные сохранятся."
        )
        update_btn = box.addButton("Обновить", QMessageBox.ButtonRole.AcceptRole)
        box.addButton("Позже", QMessageBox.ButtonRole.RejectRole)
        box.setDefaultButton(update_btn)
        box.exec()
        if box.clickedButton() != update_btn:
            try:
                Path(path).unlink(missing_ok=True)
            except Exception:
                pass
            return
        if apply_update(path):
            self.save_geometry()
            app = QApplication.instance()
            if app is not None:
                app.quit()
        else:
            QMessageBox.warning(
                self,
                "DomControl",
                "Не удалось запустить обновление. Попробуйте перезапустить приложение позже.",
            )
            try:
                Path(path).unlink(missing_ok=True)
            except Exception:
                pass

    def closeEvent(self, event) -> None:  # noqa: N802
        self.save_geometry()
        self._download_timer.stop()
        if self._update_checker is not None and self._update_checker.isRunning():
            self._update_checker.requestInterruption()
            if not self._update_checker.wait(1500):
                self._update_checker.terminate()
                self._update_checker.wait(500)
        super().closeEvent(event)


def main() -> int:
    if "--native" in sys.argv:
        import native_main
        return native_main.main()

    app = QApplication(sys.argv)
    app.setOrganizationName(ORG_NAME)
    app.setApplicationName(APP_NAME)
    app.setApplicationDisplayName("DomControl")
    icon = make_app_icon()
    if not icon.isNull():
        app.setWindowIcon(icon)
    app.setQuitOnLastWindowClosed(True)

    window = DomControlWindow(app)
    app.aboutToQuit.connect(window.save_geometry)
    window.start()
    return app.exec()


if __name__ == "__main__":
    raise SystemExit(main())
