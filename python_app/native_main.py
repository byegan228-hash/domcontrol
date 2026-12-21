"""DomControl Desktop — главное приложение на Python + PySide6.

Запуск:
    python python_app/main.py

Приложение работает с общей базой Neon PostgreSQL через REST API DomControl,
поэтому данные синхронизируются с сайтом и Android-версией.
"""
from __future__ import annotations

import os
import sys
from pathlib import Path
from typing import Any, Callable

# Позволяем запускать файл как `python python_app/main.py` и как модуль.
if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parent))

from PySide6.QtCore import QObject, QPointF, QRectF, QSettings, QSize, Qt, QThread, QTimer, Signal
from PySide6.QtGui import (
    QColor,
    QFont,
    QFontDatabase,
    QIcon,
    QLinearGradient,
    QPainter,
    QPainterPath,
    QPen,
    QPixmap,
)
from PySide6.QtWidgets import (
    QApplication,
    QButtonGroup,
    QCheckBox,
    QComboBox,
    QDialog,
    QFrame,
    QGraphicsDropShadowEffect,
    QGridLayout,
    QHBoxLayout,
    QLabel,
    QLineEdit,
    QMainWindow,
    QMessageBox,
    QPushButton,
    QScrollArea,
    QSizePolicy,
    QSpacerItem,
    QVBoxLayout,
    QWidget,
)

from api import ApiClient, ApiError, DEFAULT_API_URL
from theme import DARK, LIGHT, build_qss
from widgets import badge, clear_layout, label, primary_button, ghost_button
import pages as pages_module
from pages import build_page


ORG_NAME = "DomControl"
APP_NAME = "DomControl Desktop"
FALLBACK_DEMO = [
    {"email": "admin@domcontrol.kz", "firstName": "Евгений", "lastName": "Усик", "role": "superadmin", "position": "Администратор платформы"},
    {"email": "director@domcontrol.kz", "firstName": "Айдана", "lastName": "Сеитова", "role": "director", "position": "Руководитель УК"},
    {"email": "manager@domcontrol.kz", "firstName": "Саян", "lastName": "Абдрахманов", "role": "manager", "position": "Управляющий ЖК «Триумф Астаны»"},
    {"email": "dispatcher@domcontrol.kz", "firstName": "Алина", "lastName": "Касенова", "role": "dispatcher", "position": "Диспетчер"},
    {"email": "accountant@domcontrol.kz", "firstName": "Мадина", "lastName": "Орлова", "role": "accountant", "position": "Бухгалтер"},
    {"email": "technician@domcontrol.kz", "firstName": "Данияр", "lastName": "Нуртаев", "role": "technician", "position": "Сантехник · Триумф Астаны"},
    {"email": "resident@domcontrol.kz", "firstName": "Айгерим", "lastName": "Садыкова", "role": "resident", "position": "Житель · кв. 24-115"},
]
ROLE_NAMES = {
    "superadmin": "Суперадминистратор",
    "director": "Руководитель УК",
    "manager": "Управляющий ЖК",
    "dispatcher": "Диспетчер",
    "accountant": "Бухгалтер",
    "technician": "Технический сотрудник",
    "resident": "Житель",
}
ROLE_SHORT = {
    "superadmin": "Суперадмин",
    "director": "Директор",
    "manager": "Управляющий",
    "dispatcher": "Диспетчер",
    "accountant": "Бухгалтер",
    "technician": "Техник",
    "resident": "Житель",
}


# ─────────────────────────────────────────────────────────────────────────
#  Навигация по ролям
# ─────────────────────────────────────────────────────────────────────────
NAVIGATION: dict[str, list[tuple[str, list[tuple[str, str, str]]]]] = {
    "superadmin": [
        ("ОСНОВНОЕ", [("dashboard", "Обзор платформы", "◈"), ("ai", "ИИ-помощник", "✦")]),
        (
            "УПРАВЛЕНИЕ",
            [
                ("users", "Пользователи", "◉"),
                ("permissions", "Роли и права", "◇"),
                ("reports", "Отчёты и аналитика", "▤"),
                ("history", "Журнал работ", "◷"),
            ],
        ),
        ("СИСТЕМА", [("settings", "Настройки", "⚙")]),
    ],
    "director": [
        ("ОСНОВНОЕ", [("dashboard", "Обзор компании", "◈"), ("ai", "ИИ-помощник", "✦")]),
        (
            "РАБОТА",
            [
                ("requests", "Заявки", "▣"),
                ("users", "Сотрудники и жители", "◉"),
                ("finance", "Финансы", "₸"),
                ("messages", "Сообщения", "≡"),
                ("reports", "Отчёты", "▤"),
            ],
        ),
        ("СИСТЕМА", [("settings", "Настройки", "⚙")]),
    ],
    "manager": [
        ("ОСНОВНОЕ", [("dashboard", "Панель управляющего", "◈"), ("ai", "ИИ-помощник", "✦")]),
        (
            "ЖК",
            [
                ("requests", "Заявки", "▣"),
                ("users", "Сотрудники и жители", "◉"),
                ("finance", "Финансы", "₸"),
                ("announcements", "Объявления", "◫"),
                ("parking", "Парковка", "▥"),
                ("cleaning", "Уборка", "✓"),
                ("utilities", "Тарифы и услуги", "⌁"),
                ("messages", "Сообщения", "≡"),
                ("reports", "Отчёты", "▤"),
            ],
        ),
        ("СИСТЕМА", [("settings", "Настройки", "⚙")]),
    ],
    "dispatcher": [
        ("ОСНОВНОЕ", [("dashboard", "Рабочий стол", "◈"), ("ai", "ИИ-помощник", "✦")]),
        (
            "ОБРАЩЕНИЯ",
            [
                ("requests", "Все заявки", "▣"),
                ("requests:new", "Новые обращения", "＋"),
                ("requests:critical", "Срочные", "!"),
                ("requests:inProgress", "В работе", "◷"),
                ("requests:waitingMaterials", "Ожидают материалов", "◌"),
            ],
        ),
        (
            "КОММУНИКАЦИИ",
            [("messages", "Сообщения", "≡"), ("notifications", "Уведомления", "◫")],
        ),
        ("СИСТЕМА", [("settings", "Настройки", "⚙")]),
    ],
    "accountant": [
        ("ОСНОВНОЕ", [("dashboard", "Рабочий стол", "◈"), ("ai", "ИИ-помощник", "✦")]),
        (
            "ФИНАНСЫ",
            [
                ("finance:charges", "Начисления", "▤"),
                ("finance:payments", "Оплаты", "₸"),
                ("finance:debts", "Задолженности", "!"),
                ("finance", "Все операции", "◷"),
                ("utilities", "Тарифы и поставщики", "⌁"),
                ("reports", "Отчёты", "▥"),
            ],
        ),
        ("СИСТЕМА", [("settings", "Настройки", "⚙")]),
    ],
    "technician": [
        ("ОСНОВНОЕ", [("dashboard", "Мои задания", "◈"), ("ai", "ИИ-помощник", "✦")]),
        (
            "ЗАДАНИЯ",
            [
                ("requests:new", "Новые задания", "＋"),
                ("requests:inProgress", "В работе", "◷"),
                ("requests:waitingMaterials", "Ожидают материалов", "◌"),
                ("requests:completed", "Выполненные", "✓"),
                ("history", "История работ", "▤"),
            ],
        ),
        ("СИСТЕМА", [("settings", "Профиль и настройки", "⚙")]),
    ],
    "resident": [
        ("ОСНОВНОЕ", [("dashboard", "Главная", "◈"), ("ai", "ИИ-помощник", "✦")]),
        (
            "МОЙ ДОМ",
            [
                ("create-request", "Новая заявка", "＋"),
                ("requests", "Мои заявки", "▣"),
                ("utilities", "Показания счётчиков", "⌁"),
                ("finance", "Мои платежи", "₸"),
                ("announcements", "Объявления", "◫"),
                ("parking", "Парковка", "▥"),
                ("messages", "Сообщения", "≡"),
                ("notifications", "Уведомления", "◌"),
            ],
        ),
        ("АККАУНТ", [("settings", "Профиль и настройки", "⚙")]),
    ],
}

EXTRA_TITLES = {
    "ai": "ИИ-помощник",
    "notifications": "Уведомления",
    "create-request": "Новая заявка",
    "history": "Журнал работ",
    "reports": "Отчёты",
    "settings": "Настройки",
    "finance": "Финансы",
    "finance:charges": "Начисления",
    "finance:payments": "Оплаты",
    "finance:debts": "Задолженности",
}
AUTO_REBUILD_PAGES = {"dashboard"}


def nav_title(role: str, page_id: str) -> str:
    for _group, items in NAVIGATION.get(role, []):
        for pid, title, _icon in items:
            if pid == page_id:
                return title
    return EXTRA_TITLES.get(page_id.split(":")[0], "DomControl")


def nav_subtitle(role: str) -> str:
    return ROLE_NAMES.get(role, "Пользователь") + " · общие данные Neon"


# ─────────────────────────────────────────────────────────────────────────
#  Общие визуальные элементы
# ─────────────────────────────────────────────────────────────────────────
class LogoMark(QWidget):
    """Логотип DomControl: скруглённый квадрат с буквой D."""

    def __init__(self, size: int = 38, parent: QWidget | None = None) -> None:
        super().__init__(parent)
        self._size = size
        self.setFixedSize(size, size)

    def paintEvent(self, _event) -> None:
        painter = QPainter(self)
        painter.setRenderHint(QPainter.RenderHint.Antialiasing, True)
        rect = QRectF(1, 1, self._size - 2, self._size - 2)
        gradient = QLinearGradient(rect.topLeft(), rect.bottomRight())
        gradient.setColorAt(0.0, QColor("#c2de9b"))
        gradient.setColorAt(1.0, QColor("#8eb466"))
        path = QPainterPath()
        path.addRoundedRect(rect, self._size * 0.28, self._size * 0.28)
        painter.fillPath(path, gradient)
        painter.setPen(QPen(QColor(255, 255, 255, 55), 1))
        painter.drawPath(path)
        font = QFont("Segoe UI", int(self._size * 0.42), QFont.Weight.Black)
        painter.setFont(font)
        painter.setPen(QColor("#14210a"))
        painter.drawText(rect, Qt.AlignmentFlag.AlignCenter, "D")
        painter.end()


def resource_path(relative: str) -> Path:
    base = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent))
    return base / relative


def make_app_icon() -> QIcon:
    for name in ("assets/domcontrol.ico", "assets/domcontrol.png"):
        candidate = resource_path(name)
        if candidate.exists():
            return QIcon(str(candidate))
    pixmap = QPixmap(64, 64)
    pixmap.fill(Qt.GlobalColor.transparent)
    painter = QPainter(pixmap)
    painter.setRenderHint(QPainter.RenderHint.Antialiasing, True)
    rect = QRectF(2, 2, 60, 60)
    gradient = QLinearGradient(rect.topLeft(), rect.bottomRight())
    gradient.setColorAt(0.0, QColor("#c2de9b"))
    gradient.setColorAt(1.0, QColor("#8eb466"))
    path = QPainterPath()
    path.addRoundedRect(rect, 18, 18)
    painter.fillPath(path, gradient)
    painter.setFont(QFont("Segoe UI", 30, QFont.Weight.Black))
    painter.setPen(QColor("#14210a"))
    painter.drawText(rect, Qt.AlignmentFlag.AlignCenter, "D")
    painter.end()
    return QIcon(pixmap)


def avatar_text(first_name: str, last_name: str) -> str:
    a = (first_name or "").strip()[:1]
    b = (last_name or "").strip()[:1]
    return (a + b).upper() or "DC"


LOGIN_QSS = f"""
* {{
    font-family: "Segoe UI", "Manrope", Arial, sans-serif;
    font-size: 13px;
    color: #f4f5f8;
    outline: none;
}}
QWidget#LoginRoot, QDialog#RegisterDialog {{
    background: #0d0f15;
}}
QWidget#LoginFormPane, QDialog#RegisterDialog, QScrollArea#LoginScroll, QWidget#LoginScrollViewport {{
    background: #10131b;
    border: 0;
}}
QLabel#HeroEyebrow {{
    color: {DARK['accent']};
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 2px;
}}
QLabel#HeroTitle {{
    color: #ffffff;
    font-size: 34px;
    font-weight: 800;
}}
QLabel#HeroSubtitle {{
    color: #aeb4c4;
    font-size: 14px;
    line-height: 1.6;
}}
QLabel#HeroFeature {{
    color: #d9dde8;
    font-size: 13px;
}}
QLabel#HeroChip {{
    background: rgba(255, 255, 255, 0.07);
    border: 1px solid rgba(255, 255, 255, 0.13);
    border-radius: 999px;
    padding: 7px 12px;
    color: #dfe3ee;
    font-size: 11px;
    font-weight: 600;
}}
QLabel#HeroStatValue {{
    color: #ffffff;
    font-size: 22px;
    font-weight: 800;
}}
QLabel#HeroStatLabel {{
    color: #8e95a8;
    font-size: 10.5px;
}}
QFrame#HeroStat {{
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.09);
    border-radius: 14px;
}}
QLabel#FormEyebrow {{
    color: {DARK['accent']};
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 1.8px;
}}
QLabel#FormTitle {{
    color: #ffffff;
    font-size: 27px;
    font-weight: 800;
}}
QLabel#FormSubtitle {{
    color: #8f95a7;
    font-size: 12px;
}}
QLabel#FieldLabel {{
    color: #c1c6d4;
    font-size: 11px;
    font-weight: 600;
}}
QLabel#LoginError {{
    color: #ff9ca4;
    background: #3a1a1e;
    border: 1px solid #5c2a30;
    border-radius: 9px;
    padding: 9px 11px;
    font-size: 11.5px;
}}
QWidget#LoginFormPane QLineEdit {{
    background: #171b25;
    color: #f4f5f8;
    border: 1px solid #2a3040;
    border-radius: 10px;
    padding: 0 12px;
    min-height: 42px;
    font-size: 13px;
    selection-background-color: {DARK['accent']};
    selection-color: #14210a;
}}
QWidget#LoginFormPane QLineEdit:focus {{
    border-color: {DARK['accent']};
}}
QDialog#RegisterDialog QLineEdit, QDialog#RegisterDialog QComboBox {{
    background: #171b25;
    color: #f4f5f8;
    border: 1px solid #2a3040;
    border-radius: 10px;
    padding: 8px 12px;
    min-height: 22px;
    font-size: 13px;
}}
QDialog#RegisterDialog QLineEdit:focus, QDialog#RegisterDialog QComboBox:focus {{
    border-color: {DARK['accent']};
}}
QDialog#RegisterDialog QComboBox QAbstractItemView {{
    background: #171b25;
    color: #f4f5f8;
    border: 1px solid #2a3040;
    selection-background-color: #262c3b;
}}
QPushButton#LoginButton {{
    background: {DARK['accent']};
    color: #14210a;
    border: 1px solid {DARK['accent']};
    border-radius: 10px;
    min-height: 44px;
    font-size: 13px;
    font-weight: 800;
}}
QPushButton#LoginButton:hover {{
    background: #badb90;
}}
QPushButton#LoginButton:disabled {{
    background: #4d5a3c;
    color: #a9b49a;
    border-color: #4d5a3c;
}}
QPushButton#LinkButton {{
    background: transparent;
    border: 0;
    color: {DARK['accent']};
    font-size: 12px;
    font-weight: 700;
    padding: 4px 2px;
}}
QPushButton#LinkButton:hover {{
    color: #d3ecb5;
}}
QPushButton#DemoRow {{
    text-align: left;
    background: #151923;
    color: #dfe3ee;
    border: 1px solid #222838;
    border-radius: 10px;
    padding: 8px 12px;
    min-height: 18px;
    font-size: 11.5px;
}}
QPushButton#DemoRow:hover {{
    border-color: {DARK['accent']};
    background: #1a202c;
    color: #ffffff;
}}
QPushButton#DemoRow:disabled {{
    color: #6f7688;
}}
QPushButton#SecondaryButton {{
    background: #1a1f2b;
    color: #e4e7ef;
    border: 1px solid #2c3344;
    border-radius: 10px;
    padding: 8px 16px;
    font-weight: 600;
}}
QPushButton#SecondaryButton:hover {{
    border-color: {DARK['accent']};
}}
QCheckBox {{
    color: #9aa1b3;
    font-size: 11.5px;
    spacing: 7px;
}}
QCheckBox::indicator {{
    width: 16px;
    height: 16px;
}}
QLabel#FooterNote {{
    color: #656d80;
    font-size: 10.5px;
}}
QFrame#LoginDivider {{
    background: #232838;
    max-height: 1px;
    min-height: 1px;
}}
"""


# ─────────────────────────────────────────────────────────────────────────
#  Фоновые задачи (сеть не блокирует интерфейс)
# ─────────────────────────────────────────────────────────────────────────
class LoginWorker(QThread):
    succeeded = Signal(object)
    failed = Signal(str)

    def __init__(self, base_url: str, email: str, password: str) -> None:
        super().__init__()
        self.base_url = base_url
        self.email = email
        self.password = password

    def run(self) -> None:
        try:
            api = ApiClient(self.base_url)
            api.login(self.email, self.password)
            data = api.bootstrap()
            self.succeeded.emit({"api": api, "data": data})
        except Exception as error:  # noqa: BLE001
            self.failed.emit(str(error))


class DemoAccountsWorker(QThread):
    loaded = Signal(list)

    def __init__(self, base_url: str) -> None:
        super().__init__()
        self.base_url = base_url

    def run(self) -> None:
        try:
            accounts = ApiClient(self.base_url).demo_accounts()
            if accounts:
                self.loaded.emit(accounts)
        except Exception:  # noqa: BLE001
            pass


class AiWorker(QThread):
    succeeded = Signal(dict)
    failed = Signal(str)

    def __init__(self, base_url: str, token: str, message: str, history: list[dict[str, str]], language: str) -> None:
        super().__init__()
        self.base_url = base_url
        self.token = token
        self.message = message
        self.history = history
        self.language = language

    def run(self) -> None:
        try:
            client = ApiClient(self.base_url, self.token)
            result = client.ask_ai(self.message, self.history, self.language)
            self.succeeded.emit(result)
        except Exception as error:  # noqa: BLE001
            self.failed.emit(str(error))


class SyncWorker(QThread):
    loaded = Signal(dict)
    failed = Signal(str)

    def __init__(self, base_url: str, token: str) -> None:
        super().__init__()
        self.base_url = base_url
        self.token = token

    def run(self) -> None:
        try:
            client = ApiClient(self.base_url, self.token)
            self.loaded.emit(client.bootstrap())
        except Exception as error:  # noqa: BLE001
            self.failed.emit(str(error))


def stop_thread(thread: QThread | None, timeout: int = 800) -> None:
    """Аккуратно останавливает фоновый поток при закрытии окна."""
    if thread is not None and thread.isRunning():
        thread.quit()
        if not thread.wait(timeout):
            thread.terminate()
            thread.wait(300)


# ─────────────────────────────────────────────────────────────────────────
#  Регистрация жителя
# ─────────────────────────────────────────────────────────────────────────
class RegisterDialog(QDialog):
    def __init__(self, base_url: str, parent: QWidget | None = None) -> None:
        super().__init__(parent)
        self.base_url = base_url
        self.credentials: tuple[str, str] | None = None
        self.setObjectName("RegisterDialog")
        self.setWindowTitle("Регистрация жителя · DomControl")
        self.setMinimumWidth(470)
        layout = QVBoxLayout(self)
        layout.setContentsMargins(28, 24, 28, 24)
        layout.setSpacing(12)
        title = QLabel("Регистрация жителя")
        title.setObjectName("FormTitle")
        layout.addWidget(title)
        subtitle = QLabel("Аккаунт жителя с доступом к заявкам, счетам и показаниям")
        subtitle.setObjectName("FormSubtitle")
        subtitle.setWordWrap(True)
        layout.addWidget(subtitle)

        grid = QGridLayout()
        grid.setHorizontalSpacing(12)
        grid.setVerticalSpacing(8)
        self.first_name = QLineEdit()
        self.last_name = QLineEdit()
        self.phone = QLineEdit()
        self.phone.setPlaceholderText("+7 7XX XXX XX XX")
        self.email = QLineEdit()
        self.email.setPlaceholderText("name@example.com")
        self.complex = QComboBox()
        self.complex.addItem("Триумф Астаны", "comfort")
        self.complex.addItem("Бигвилль Поколение", "north")
        self.complex.addItem("Nexpo Classic Style", "city")
        self.complex.addItem("Qasteev", "park")
        self.apartment = QLineEdit()
        self.apartment.setPlaceholderText("Например, 24-115")
        self.password = QLineEdit()
        self.password.setEchoMode(QLineEdit.EchoMode.Password)
        self.password.setPlaceholderText("Минимум 6 символов")
        self.repeat = QLineEdit()
        self.repeat.setEchoMode(QLineEdit.EchoMode.Password)

        def add_field(row: int, col: int, text: str, widget: QWidget) -> None:
            lbl = QLabel(text)
            lbl.setObjectName("FieldLabel")
            grid.addWidget(lbl, row * 2, col)
            grid.addWidget(widget, row * 2 + 1, col)

        add_field(0, 0, "Имя", self.first_name)
        add_field(0, 1, "Фамилия", self.last_name)
        add_field(1, 0, "Телефон", self.phone)
        add_field(1, 1, "Электронная почта", self.email)
        add_field(2, 0, "Жилой комплекс", self.complex)
        add_field(2, 1, "Квартира", self.apartment)
        add_field(3, 0, "Пароль", self.password)
        add_field(3, 1, "Повторите пароль", self.repeat)
        layout.addLayout(grid)

        self.error = QLabel("")
        self.error.setObjectName("LoginError")
        self.error.setWordWrap(True)
        self.error.hide()
        layout.addWidget(self.error)

        buttons = QHBoxLayout()
        buttons.addStretch(1)
        cancel = QPushButton("Отмена")
        cancel.setObjectName("SecondaryButton")
        cancel.clicked.connect(self.reject)
        buttons.addWidget(cancel)
        submit = QPushButton("Создать аккаунт")
        submit.setObjectName("LoginButton")
        submit.setMinimumWidth(170)
        submit.clicked.connect(self.submit)
        buttons.addWidget(submit)
        layout.addLayout(buttons)
        self.repeat.returnPressed.connect(self.submit)

    def submit(self) -> None:
        email = self.email.text().strip().lower()
        password = self.password.text()
        if not self.first_name.text().strip() or not self.last_name.text().strip():
            self.show_error("Укажите имя и фамилию")
            return
        if "@" not in email:
            self.show_error("Укажите корректную электронную почту")
            return
        if len(password) < 6:
            self.show_error("Пароль должен быть не короче 6 символов")
            return
        if password != self.repeat.text():
            self.show_error("Пароли не совпадают")
            return
        payload = {
            "email": email,
            "password": password,
            "firstName": self.first_name.text().strip(),
            "lastName": self.last_name.text().strip(),
            "phone": self.phone.text().strip(),
            "complexId": self.complex.currentData(),
            "apartment": self.apartment.text().strip(),
        }
        try:
            QApplication.setOverrideCursor(Qt.CursorShape.WaitCursor)
            ApiClient(self.base_url).register(payload)
        except Exception as error:  # noqa: BLE001
            self.show_error(str(error))
            return
        finally:
            QApplication.restoreOverrideCursor()
        self.credentials = (email, password)
        self.accept()

    def show_error(self, text: str) -> None:
        self.error.setText(text)
        self.error.show()


# ─────────────────────────────────────────────────────────────────────────
#  Окно входа
# ─────────────────────────────────────────────────────────────────────────
class LoginWindow(QWidget):
    logged_in = Signal(object)

    def __init__(self, base_url: str, settings: QSettings) -> None:
        super().__init__()
        self.base_url = base_url
        self.settings = settings
        self.accounts = list(FALLBACK_DEMO)
        self._worker: LoginWorker | None = None
        self._demo_worker: DemoAccountsWorker | None = None
        self.setObjectName("LoginRoot")
        self.setWindowTitle("DomControl — вход в систему")
        self.setWindowIcon(make_app_icon())
        self.resize(1220, 840)
        self.setMinimumSize(1040, 640)

        root = QHBoxLayout(self)
        root.setContentsMargins(0, 0, 0, 0)
        root.setSpacing(0)

        # ── левая брендовая панель ────────────────────────────────────
        hero = QFrame()
        hero.setObjectName("LoginHero")
        hero.setFixedWidth(478)
        hero.setStyleSheet(
            "QFrame#LoginHero { border: 0; background: qlineargradient(x1:0, y1:0, x2:1, y2:1, "
            "stop:0 #12160f, stop:0.55 #0f131c, stop:1 #101725); }"
        )
        hero_layout = QVBoxLayout(hero)
        hero_layout.setContentsMargins(42, 36, 42, 32)
        hero_layout.setSpacing(0)

        brand_row = QHBoxLayout()
        brand_row.setSpacing(12)
        brand_row.addWidget(LogoMark(42))
        brand_col = QVBoxLayout()
        brand_col.setSpacing(1)
        brand_name = QLabel("DomControl")
        brand_name.setStyleSheet("font-size: 20px; font-weight: 800; color: #ffffff;")
        brand_tag = QLabel("Платформа управления жилыми комплексами")
        brand_tag.setStyleSheet("font-size: 10.5px; color: #8f97aa;")
        brand_col.addWidget(brand_name)
        brand_col.addWidget(brand_tag)
        brand_row.addLayout(brand_col)
        brand_row.addStretch(1)
        hero_layout.addLayout(brand_row)
        hero_layout.addStretch(2)

        eyebrow = QLabel("ЖИЛЫЕ КОМПЛЕКСЫ · ОДНО ОКНО")
        eyebrow.setObjectName("HeroEyebrow")
        hero_layout.addWidget(eyebrow)
        hero_layout.addSpacing(14)

        title = QLabel("Ваш жилой комплекс\nпод полным контролем")
        title.setObjectName("HeroTitle")
        title.setWordWrap(True)
        hero_layout.addWidget(title)
        hero_layout.addSpacing(14)

        subtitle = QLabel(
            "Заявки жителей, финансы, парковка, уборка и объявления — в одном "
            "приложении. Данные хранятся в Neon PostgreSQL и синхронизируются "
            "с сайтом и Android-версией."
        )
        subtitle.setObjectName("HeroSubtitle")
        subtitle.setWordWrap(True)
        hero_layout.addWidget(subtitle)
        hero_layout.addSpacing(26)

        features = [
            "Реальные данные из общей базы Neon",
            "ИИ-помощник на основе Groq (Qwen 3.8)",
            "7 ролей с разграничением прав доступа",
        ]
        for item in features:
            row = QHBoxLayout()
            row.setSpacing(10)
            dot = QLabel("●")
            dot.setStyleSheet(f"color: {DARK['accent']}; font-size: 9px;")
            row.addWidget(dot)
            text = QLabel(item)
            text.setObjectName("HeroFeature")
            row.addWidget(text)
            row.addStretch(1)
            hero_layout.addLayout(row)
            hero_layout.addSpacing(10)

        hero_layout.addSpacing(16)
        stats = QHBoxLayout()
        stats.setSpacing(12)
        for value, caption in [("7", "ролей доступа"), ("24/7", "доступ к данным"), ("Python", "PySide6 + Neon")]:
            card = QFrame()
            card.setObjectName("HeroStat")
            card_layout = QVBoxLayout(card)
            card_layout.setContentsMargins(16, 13, 16, 13)
            card_layout.setSpacing(2)
            val = QLabel(value)
            val.setObjectName("HeroStatValue")
            cap = QLabel(caption)
            cap.setObjectName("HeroStatLabel")
            card_layout.addWidget(val)
            card_layout.addWidget(cap)
            stats.addWidget(card)
        hero_layout.addLayout(stats)
        hero_layout.addStretch(3)

        chips = QHBoxLayout()
        chips.setSpacing(8)
        for chip_text in ["Python 3", "PySide6", "Neon PostgreSQL", "Groq AI"]:
            chip = QLabel(chip_text)
            chip.setObjectName("HeroChip")
            chips.addWidget(chip)
        chips.addStretch(1)
        hero_layout.addLayout(chips)
        footer = QLabel("DomControl · итоговый проект · International University Astana")
        footer.setObjectName("FooterNote")
        hero_layout.addSpacing(16)
        hero_layout.addWidget(footer)
        root.addWidget(hero)

        # ── правая панель входа ───────────────────────────────────────
        pane = QWidget()
        pane.setObjectName("LoginFormPane")
        pane_layout = QVBoxLayout(pane)
        pane_layout.setContentsMargins(40, 24, 40, 22)
        pane_layout.setSpacing(0)

        form_wrap = QWidget()
        form_wrap.setMaximumWidth(450)
        form_layout = QVBoxLayout(form_wrap)
        form_layout.setContentsMargins(0, 0, 0, 0)
        form_layout.setSpacing(0)

        form_eyebrow = QLabel("ВХОД В СИСТЕМУ")
        form_eyebrow.setObjectName("FormEyebrow")
        form_layout.addWidget(form_eyebrow)
        form_layout.addSpacing(8)
        form_title = QLabel("Добро пожаловать")
        form_title.setObjectName("FormTitle")
        form_layout.addWidget(form_title)
        form_layout.addSpacing(5)
        form_sub = QLabel("Войдите в свой аккаунт DomControl, чтобы продолжить")
        form_sub.setObjectName("FormSubtitle")
        form_layout.addWidget(form_sub)
        form_layout.addSpacing(22)

        email_lbl = QLabel("Электронная почта")
        email_lbl.setObjectName("FieldLabel")
        form_layout.addWidget(email_lbl)
        form_layout.addSpacing(6)
        self.email_input = QLineEdit()
        self.email_input.setPlaceholderText("name@domcontrol.kz")
        self.email_input.setText(str(settings.value("last_email", "") or ""))
        self.email_input.setClearButtonEnabled(True)
        form_layout.addWidget(self.email_input)
        form_layout.addSpacing(14)

        pass_row = QHBoxLayout()
        pass_lbl = QLabel("Пароль")
        pass_lbl.setObjectName("FieldLabel")
        pass_row.addWidget(pass_lbl)
        pass_row.addStretch(1)
        self.show_password = QCheckBox("Показать пароль")
        self.show_password.toggled.connect(self._toggle_password)
        pass_row.addWidget(self.show_password)
        form_layout.addLayout(pass_row)
        form_layout.addSpacing(6)
        self.password_input = QLineEdit()
        self.password_input.setPlaceholderText("Введите пароль")
        self.password_input.setEchoMode(QLineEdit.EchoMode.Password)
        self.password_input.returnPressed.connect(self.submit)
        form_layout.addWidget(self.password_input)
        form_layout.addSpacing(14)

        self.error_label = QLabel("")
        self.error_label.setObjectName("LoginError")
        self.error_label.setWordWrap(True)
        self.error_label.hide()
        form_layout.addWidget(self.error_label)
        form_layout.addSpacing(12)

        self.login_btn = QPushButton("Войти в систему")
        self.login_btn.setObjectName("LoginButton")
        self.login_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.login_btn.clicked.connect(self.submit)
        form_layout.addWidget(self.login_btn)
        form_layout.addSpacing(10)

        register_row = QHBoxLayout()
        register_row.setSpacing(4)
        no_account = QLabel("Нет аккаунта?")
        no_account.setObjectName("FooterNote")
        register_row.addWidget(no_account)
        register_link = QPushButton("Регистрация жителя")
        register_link.setObjectName("LinkButton")
        register_link.setCursor(Qt.CursorShape.PointingHandCursor)
        register_link.clicked.connect(self.open_register)
        register_row.addWidget(register_link)
        register_row.addStretch(1)
        form_layout.addLayout(register_row)

        form_layout.addSpacing(18)
        divider = QFrame()
        divider.setObjectName("LoginDivider")
        divider.setFixedHeight(1)
        form_layout.addWidget(divider)
        form_layout.addSpacing(14)

        demo_head = QHBoxLayout()
        demo_title = QLabel("Быстрый вход · демо-аккаунты")
        demo_title.setObjectName("FieldLabel")
        demo_head.addWidget(demo_title)
        demo_head.addStretch(1)
        demo_hint = QLabel("нажмите на роль")
        demo_hint.setObjectName("FooterNote")
        demo_head.addWidget(demo_hint)
        form_layout.addLayout(demo_head)
        form_layout.addSpacing(8)

        self.demo_holder = QWidget()
        self.demo_layout = QGridLayout(self.demo_holder)
        self.demo_layout.setContentsMargins(0, 0, 0, 0)
        self.demo_layout.setHorizontalSpacing(8)
        self.demo_layout.setVerticalSpacing(6)
        form_layout.addWidget(self.demo_holder)
        form_layout.addSpacing(10)

        api_note = QLabel("Сервер: Neon Functions · общая база с сайтом и Android")
        api_note.setObjectName("FooterNote")
        form_layout.addWidget(api_note)

        pane_layout.addStretch(1)
        pane_layout.addWidget(form_wrap, 0, Qt.AlignmentFlag.AlignHCenter)
        pane_layout.addStretch(1)

        form_scroll = QScrollArea()
        form_scroll.setObjectName("LoginScroll")
        form_scroll.setWidgetResizable(True)
        form_scroll.setFrameShape(QFrame.Shape.NoFrame)
        form_scroll.setHorizontalScrollBarPolicy(Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
        form_scroll.viewport().setObjectName("LoginScrollViewport")
        form_scroll.setWidget(pane)
        root.addWidget(form_scroll, 1)

        self._render_demo_accounts()
        self._load_demo_accounts()
        self.email_input.setFocus()
        if self.email_input.text():
            self.password_input.setFocus()

    # ── демо-аккаунты ────────────────────────────────────────────────
    def _load_demo_accounts(self) -> None:
        self._demo_worker = DemoAccountsWorker(self.base_url)
        self._demo_worker.loaded.connect(self._on_demo_loaded)
        self._demo_worker.start()

    def _on_demo_loaded(self, accounts: list) -> None:
        if accounts:
            self.accounts = accounts
            self._render_demo_accounts()

    def _render_demo_accounts(self) -> None:
        clear_layout(self.demo_layout)
        for index, account in enumerate(self.accounts):
            role = str(account.get("role", ""))
            email = str(account.get("email", ""))
            first = str(account.get("firstName", ""))
            last = str(account.get("lastName", ""))
            button = QPushButton(f"{ROLE_SHORT.get(role, role):<11}  {first} {last}  ·  {email}")
            button.setObjectName("DemoRow")
            button.setToolTip(f"Войти как {ROLE_NAMES.get(role, role)} ({email})")
            button.setCursor(Qt.CursorShape.PointingHandCursor)
            button.setEnabled(self._worker is None)
            font = button.font()
            font.setFamily("Segoe UI")
            button.setFont(font)
            button.clicked.connect(lambda _=False, e=email, r=role: self.demo_login(e, r))
            self.demo_layout.addWidget(button, index, 0)

    def demo_login(self, email: str, role: str) -> None:
        self.email_input.setText(email)
        self.password_input.setText("admin1234" if role == "superadmin" else "demo1234")
        self.submit()

    # ── вход ─────────────────────────────────────────────────────────
    def _toggle_password(self, visible: bool) -> None:
        self.password_input.setEchoMode(
            QLineEdit.EchoMode.Normal if visible else QLineEdit.EchoMode.Password
        )

    def _show_error(self, text: str) -> None:
        self.error_label.setText(text)
        self.error_label.show()

    def _set_busy(self, busy: bool) -> None:
        self.login_btn.setEnabled(not busy)
        self.login_btn.setText("Проверка данных..." if busy else "Войти в систему")
        self.email_input.setEnabled(not busy)
        self.password_input.setEnabled(not busy)
        self._render_demo_accounts()

    def submit(self) -> None:
        if self._worker is not None:
            return
        email = self.email_input.text().strip().lower()
        password = self.password_input.text()
        if not email or "@" not in email:
            self._show_error("Введите корректную электронную почту")
            return
        if not password:
            self._show_error("Введите пароль")
            return
        self.error_label.hide()
        self.settings.setValue("last_email", email)
        self._set_busy(True)
        self._worker = LoginWorker(self.base_url, email, password)
        self._worker.succeeded.connect(self._on_login_success)
        self._worker.failed.connect(self._on_login_error)
        self._worker.finished.connect(self._on_login_finished)
        self._worker.start()

    def _on_login_finished(self) -> None:
        worker = self._worker
        self._worker = None
        if worker is not None:
            worker.deleteLater()
        self._set_busy(False)

    def _on_login_error(self, text: str) -> None:
        self._show_error(text or "Не удалось войти. Проверьте данные и соединение.")
        self.password_input.selectAll()
        self.password_input.setFocus()

    def _on_login_success(self, payload: object) -> None:
        self.logged_in.emit(payload)

    def open_register(self) -> None:
        dialog = RegisterDialog(self.base_url, self)
        if dialog.exec() == QDialog.DialogCode.Accepted and dialog.credentials:
            email, password = dialog.credentials
            self.email_input.setText(email)
            self.password_input.setText(password)
            self.submit()

    def closeEvent(self, event) -> None:
        stop_thread(self._worker, 1200)
        stop_thread(self._demo_worker, 1200)
        super().closeEvent(event)


# ─────────────────────────────────────────────────────────────────────────
#  Главное окно
# ─────────────────────────────────────────────────────────────────────────
class MainWindow(QMainWindow):
    logout_requested = Signal()

    def __init__(self, api: ApiClient, data: dict[str, Any], settings: QSettings, theme: str = "dark") -> None:
        super().__init__()
        self.api = api
        self.data: dict[str, Any] = data
        self.settings = settings
        self.user: dict[str, Any] = data.get("user", {})
        self.role: str = str(self.user.get("role", "resident"))
        self.theme: str = theme if theme in ("dark", "light") else "dark"
        saved_language = str(settings.value("ai_language", "RU") or "RU")
        self.language = "KZ" if saved_language == "KZ" else "RU"
        self.current_page = "dashboard"
        self.ai_state: dict[str, Any] = {}
        self._nav_buttons: dict[str, QPushButton] = {}
        self._content_scroll: QScrollArea | None = None
        self._page_widget: QWidget | None = None
        self._ai_workers: list[AiWorker] = []
        self._ai_callback: Callable[..., None] | None = None
        self.ai_ui_callback: Callable[..., None] | None = None
        self.ai_busy = False
        self._ai_pending_message = ""
        self._sync_worker: SyncWorker | None = None
        self._sync_busy = False
        self._sidebar_buttons: dict[str, QPushButton] = {}

        self.setWindowTitle(f"DomControl — {ROLE_NAMES.get(self.role, 'Пользователь')}")
        self.setWindowIcon(make_app_icon())
        self.setMinimumSize(1080, 660)
        screen = QApplication.primaryScreen()
        if screen is not None:
            available = screen.availableGeometry()
            self.resize(
                min(1440, max(1120, available.width() - 60)),
                min(900, max(680, available.height() - 70)),
            )
        else:
            self.resize(1440, 900)

        root = QWidget()
        root.setObjectName("Root")
        self.setCentralWidget(root)
        root_layout = QHBoxLayout(root)
        root_layout.setContentsMargins(0, 0, 0, 0)
        root_layout.setSpacing(0)

        self._build_sidebar(root_layout)
        self._build_content(root_layout)

        self._sync_timer = QTimer(self)
        self._sync_timer.timeout.connect(self._auto_sync)
        self._sync_timer.start(15000)

        self.set_theme(self.theme, rebuild=False)
        self.navigate("dashboard", force=True)

    # ── сайдбар ──────────────────────────────────────────────────────
    def _build_sidebar(self, root_layout: QHBoxLayout) -> None:
        sidebar = QFrame()
        sidebar.setObjectName("Sidebar")
        sidebar.setFixedWidth(254)
        layout = QVBoxLayout(sidebar)
        layout.setContentsMargins(16, 18, 16, 14)
        layout.setSpacing(10)

        brand_row = QHBoxLayout()
        brand_row.setSpacing(10)
        brand_row.addWidget(LogoMark(36))
        brand_col = QVBoxLayout()
        brand_col.setSpacing(0)
        brand_title = QLabel("DomControl")
        brand_title.setObjectName("BrandTitle")
        brand_title.setStyleSheet("font-size: 20px;")
        brand_sub = QLabel("Python · PySide6")
        brand_sub.setObjectName("BrandSub")
        brand_col.addWidget(brand_title)
        brand_col.addWidget(brand_sub)
        brand_row.addLayout(brand_col)
        brand_row.addStretch(1)
        layout.addLayout(brand_row)
        layout.addSpacing(4)

        self.nav_scroll = QScrollArea()
        self.nav_scroll.setObjectName("NavScroll")
        self.nav_scroll.setWidgetResizable(True)
        self.nav_scroll.setFrameShape(QFrame.Shape.NoFrame)
        self.nav_scroll.viewport().setObjectName("NavViewport")
        self.nav_scroll.setHorizontalScrollBarPolicy(Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
        nav_holder = QWidget()
        nav_holder.setObjectName("NavHolder")
        nav_layout = QVBoxLayout(nav_holder)
        nav_layout.setContentsMargins(0, 2, 0, 2)
        nav_layout.setSpacing(3)
        self._nav_group = QButtonGroup(self)
        self._nav_group.setExclusive(True)

        for group_title, items in NAVIGATION.get(self.role, []):
            group_label = QLabel(group_title)
            group_label.setObjectName("SidebarGroup")
            group_label.setStyleSheet("margin-top: 10px; margin-bottom: 2px;")
            nav_layout.addWidget(group_label)
            for page_id, title, icon in items:
                button = QPushButton(f"{icon}    {title}")
                button.setObjectName("NavButton")
                button.setCheckable(True)
                button.setCursor(Qt.CursorShape.PointingHandCursor)
                button.setMinimumHeight(38)
                button.clicked.connect(lambda _=False, pid=page_id: self.navigate(pid))
                self._nav_group.addButton(button)
                self._nav_buttons[page_id] = button
                nav_layout.addWidget(button)
        nav_layout.addStretch(1)
        self.nav_scroll.setWidget(nav_holder)
        layout.addWidget(self.nav_scroll, 1)

        divider = QFrame()
        divider.setObjectName("SidebarDivider")
        divider.setFixedHeight(1)
        layout.addWidget(divider)

        # профиль пользователя
        user_row = QHBoxLayout()
        user_row.setSpacing(10)
        self.avatar_label = QLabel("")
        self.avatar_label.setObjectName("SidebarAvatar")
        self.avatar_label.setFixedSize(36, 36)
        self.avatar_label.setAlignment(Qt.AlignmentFlag.AlignCenter)
        user_row.addWidget(self.avatar_label)
        user_col = QVBoxLayout()
        user_col.setSpacing(0)
        self.sidebar_name = QLabel("")
        self.sidebar_name.setObjectName("SidebarUser")
        self.sidebar_role = QLabel("")
        self.sidebar_role.setObjectName("SidebarRole")
        user_col.addWidget(self.sidebar_name)
        user_col.addWidget(self.sidebar_role)
        user_row.addLayout(user_col, 1)
        layout.addLayout(user_row)

        theme_row = QHBoxLayout()
        theme_row.setSpacing(0)
        theme_holder = QFrame()
        theme_holder.setObjectName("ThemeSwitch")
        theme_holder_layout = QHBoxLayout(theme_holder)
        theme_holder_layout.setContentsMargins(3, 3, 3, 3)
        theme_holder_layout.setSpacing(3)
        self._theme_group = QButtonGroup(self)
        self._theme_group.setExclusive(True)
        self.dark_tab = QPushButton("Тёмная")
        self.light_tab = QPushButton("Светлая")
        for tab, value in ((self.dark_tab, "dark"), (self.light_tab, "light")):
            tab.setObjectName("ThemeTab")
            tab.setCheckable(True)
            tab.setCursor(Qt.CursorShape.PointingHandCursor)
            tab.clicked.connect(lambda _=False, v=value: self.set_theme(v))
            self._theme_group.addButton(tab)
            theme_holder_layout.addWidget(tab)
        theme_row.addWidget(theme_holder, 1)
        layout.addLayout(theme_row)

        self.logout_btn = QPushButton("Выйти из аккаунта")
        self.logout_btn.setObjectName("LogoutButton")
        self.logout_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.logout_btn.clicked.connect(self._confirm_logout)
        layout.addWidget(self.logout_btn)

        self._update_sidebar_user()
        root_layout.addWidget(sidebar)

    def _update_sidebar_user(self) -> None:
        first = str(self.user.get("firstName") or "")
        last = str(self.user.get("lastName") or "")
        self.avatar_label.setText(avatar_text(first, last))
        self.sidebar_name.setText(f"{first} {last}".strip() or "Пользователь")
        role_text = ROLE_NAMES.get(self.role, self.role)
        if self.user.get("position") and self.role != "resident":
            role_text = str(self.user.get("position"))
        self.sidebar_role.setText(role_text)
        self.sidebar_role.setToolTip(str(self.user.get("email") or ""))

    # ── контент и верхняя панель ─────────────────────────────────────
    def _build_content(self, root_layout: QHBoxLayout) -> None:
        content = QWidget()
        content.setObjectName("ContentArea")
        content_layout = QVBoxLayout(content)
        content_layout.setContentsMargins(0, 0, 0, 0)
        content_layout.setSpacing(0)

        topbar = QFrame()
        topbar.setObjectName("TopBar")
        topbar.setFixedHeight(68)
        top_layout = QHBoxLayout(topbar)
        top_layout.setContentsMargins(26, 0, 24, 0)
        top_layout.setSpacing(10)

        title_col = QVBoxLayout()
        title_col.setSpacing(1)
        self.top_title = QLabel("Обзор")
        self.top_title.setObjectName("TopTitle")
        self.top_subtitle = QLabel("")
        self.top_subtitle.setObjectName("TopSubtitle")
        title_col.addWidget(self.top_title)
        title_col.addWidget(self.top_subtitle)
        top_layout.addLayout(title_col)
        top_layout.addStretch(1)

        self.online_pill = QLabel("●  Онлайн · Neon")
        self.online_pill.setObjectName("OnlinePill")
        top_layout.addWidget(self.online_pill)

        self.refresh_btn = QPushButton("↻  Обновить")
        self.refresh_btn.setObjectName("TopButton")
        self.refresh_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.refresh_btn.setToolTip("Загрузить свежие данные из базы Neon")
        self.refresh_btn.clicked.connect(lambda: self.refresh_data(True))
        top_layout.addWidget(self.refresh_btn)

        self.notify_btn = QPushButton("◌  Уведомления")
        self.notify_btn.setObjectName("TopButton")
        self.notify_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.notify_btn.clicked.connect(lambda: self.navigate("notifications"))
        top_layout.addWidget(self.notify_btn)

        self.theme_btn = QPushButton("☀  Светлая")
        self.theme_btn.setObjectName("TopButton")
        self.theme_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.theme_btn.setToolTip("Переключить тему оформления")
        self.theme_btn.clicked.connect(
            lambda: self.set_theme("light" if self.theme == "dark" else "dark")
        )
        top_layout.addWidget(self.theme_btn)

        self.top_avatar = QLabel("")
        self.top_avatar.setObjectName("TopAvatar")
        self.top_avatar.setFixedSize(34, 34)
        self.top_avatar.setAlignment(Qt.AlignmentFlag.AlignCenter)
        top_layout.addSpacing(4)
        top_layout.addWidget(self.top_avatar)
        self._update_topbar_user()

        content_layout.addWidget(topbar)

        self.page_host = QWidget()
        self.page_host.setObjectName("PageHost")
        self._page_host_layout = QVBoxLayout(self.page_host)
        self._page_host_layout.setContentsMargins(0, 0, 0, 0)
        self._page_host_layout.setSpacing(0)
        content_layout.addWidget(self.page_host, 1)
        root_layout.addWidget(content, 1)

    def _update_topbar_user(self) -> None:
        first = str(self.user.get("firstName") or "")
        last = str(self.user.get("lastName") or "")
        self.top_avatar.setText(avatar_text(first, last))
        unread = len([n for n in self.data.get("notifications", []) if not n.get("read")])
        self.notify_btn.setText(f"◌  Уведомления · {unread}" if unread else "◌  Уведомления")
        self.notify_btn.setToolTip(f"Непрочитанных уведомлений: {unread}")

    def _update_nav_checks(self, page_id: str) -> None:
        button = self._nav_buttons.get(page_id)
        if button is not None:
            button.setChecked(True)
        else:
            checked = self._nav_group.checkedButton()
            if checked is not None:
                self._nav_group.setExclusive(False)
                checked.setChecked(False)
                self._nav_group.setExclusive(True)

    def _update_theme_controls(self) -> None:
        is_dark = self.theme == "dark"
        self.dark_tab.setChecked(is_dark)
        self.light_tab.setChecked(not is_dark)
        self.theme_btn.setText("☀  Светлая" if is_dark else "☾  Тёмная")

    # ── навигация и страницы ─────────────────────────────────────────
    def navigate(self, page_id: str, force: bool = False) -> None:
        if not force and page_id == self.current_page and self._page_widget is not None:
            self._update_nav_checks(page_id if page_id in self._nav_buttons else self.current_page)
            return
        self.current_page = page_id
        self.top_title.setText(nav_title(self.role, page_id))
        self.top_subtitle.setText(nav_subtitle(self.role))
        self._update_nav_checks(page_id)
        self._render_page()

    def _render_page(self) -> None:
        if self._page_widget is not None:
            self._page_widget.setParent(None)
            self._page_widget.deleteLater()
            self._page_widget = None
        if self._content_scroll is not None:
            self._content_scroll.setParent(None)
            self._content_scroll.deleteLater()
            self._content_scroll = None
        try:
            page = build_page(self, self.current_page)
        except Exception as error:  # noqa: BLE001
            page = self._error_page(error)
        scroll = QScrollArea()
        scroll.setObjectName("PageScroll")
        scroll.setWidgetResizable(True)
        scroll.setFrameShape(QFrame.Shape.NoFrame)
        scroll.setHorizontalScrollBarPolicy(Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
        scroll.viewport().setObjectName("PageViewport")
        scroll.setWidget(page)
        self._content_scroll = scroll
        self._page_widget = page
        self._page_host_layout.addWidget(scroll)

    def _error_page(self, error: Exception) -> QWidget:
        page = QWidget()
        page.setObjectName("Page")
        layout = QVBoxLayout(page)
        layout.setContentsMargins(28, 28, 28, 28)
        layout.setSpacing(10)
        title = QLabel("Не удалось открыть раздел")
        title.setObjectName("PageTitle")
        layout.addWidget(title)
        text = QLabel(str(error))
        text.setObjectName("PageSubtitle")
        text.setWordWrap(True)
        layout.addWidget(text)
        layout.addStretch(1)
        return page

    # ── данные ───────────────────────────────────────────────────────
    def refresh_data(self, show_message: bool = True) -> None:
        try:
            QApplication.setOverrideCursor(Qt.CursorShape.WaitCursor)
            data = self.api.bootstrap()
        except Exception as error:  # noqa: BLE001
            QApplication.restoreOverrideCursor()
            self.show_error(str(error))
            return
        QApplication.restoreOverrideCursor()
        self._apply_data(data)
        if self.current_page not in {"messages", "ai", "create-request", "settings"}:
            self._render_page()
        if show_message:
            self.show_info("Данные обновлены из базы Neon")

    def _apply_data(self, data: dict[str, Any]) -> None:
        self.data = data
        self.user = data.get("user", self.user)
        self.role = str(self.user.get("role", self.role))
        self._update_sidebar_user()
        self._update_topbar_user()

    def _auto_sync(self) -> None:
        if self._sync_busy or self._sync_worker is not None:
            return
        if QApplication.activeModalWidget() is not None:
            return
        if self.current_page in {"ai", "create-request", "settings"}:
            return
        self._sync_busy = True
        self._sync_worker = SyncWorker(self.api.base_url, self.api.token)
        self._sync_worker.loaded.connect(self._on_sync_loaded)
        self._sync_worker.failed.connect(self._on_sync_failed)
        self._sync_worker.finished.connect(self._on_sync_finished)
        self._sync_worker.start()

    def _on_sync_loaded(self, data: dict) -> None:
        self._apply_data(data)
        if self.current_page in AUTO_REBUILD_PAGES:
            self._render_page()

    def _on_sync_failed(self, _message: str) -> None:
        pass

    def _on_sync_finished(self) -> None:
        worker = self._sync_worker
        self._sync_worker = None
        self._sync_busy = False
        if worker is not None:
            worker.deleteLater()

    # ── тема ─────────────────────────────────────────────────────────
    def set_theme(self, theme: str, rebuild: bool = True) -> None:
        self.theme = "light" if theme == "light" else "dark"
        app = QApplication.instance()
        if app is not None:
            app.setStyleSheet(build_qss(self.theme))
        self.settings.setValue("theme", self.theme)
        self._update_theme_controls()
        if rebuild and self.current_page not in {"ai", "messages"} and self._page_widget is not None:
            QTimer.singleShot(0, self._render_page)

    def set_language(self, language: str) -> None:
        self.language = "KZ" if language == "KZ" else "RU"
        self.settings.setValue("ai_language", self.language)

    # ── ИИ ───────────────────────────────────────────────────────────
    def run_ai_request(self, message: str, history: list[dict[str, str]], callback: Callable[..., None]) -> None:
        self._ai_callback = callback
        self.ai_busy = True
        self._ai_pending_message = message
        worker = AiWorker(self.api.base_url, self.api.token, message, history, self.language)
        worker.succeeded.connect(self._on_ai_success)
        worker.failed.connect(self._on_ai_failure)
        worker.finished.connect(lambda w=worker: self._cleanup_ai_worker(w))
        self._ai_workers.append(worker)
        worker.start()

    def _remember_ai_reply(self, reply: str, source: str) -> None:
        state = self.ai_state
        if not state or "messages" not in state:
            return
        history = state.setdefault("history", [])
        if self._ai_pending_message:
            history.append({"role": "user", "content": self._ai_pending_message})
        history.append({"role": "assistant", "content": reply})
        state["messages"].append(("assistant", reply, source))

    def _on_ai_success(self, result: dict) -> None:
        reply = str(result.get("reply") or "")
        source = str(result.get("source") or "local")
        model = str(result.get("model") or "local")
        callback = self._ai_callback
        self._ai_callback = None
        active_callback = self.ai_ui_callback if self.current_page == "ai" else None
        if active_callback is not None:
            try:
                active_callback(reply, source, model, self._ai_pending_message)
            except RuntimeError:
                self._remember_ai_reply(reply, source)
        else:
            self._remember_ai_reply(reply, source)
        self.ai_busy = False
        self._ai_pending_message = ""

    def _on_ai_failure(self, error: str) -> None:
        reply = f"Не удалось получить ответ от ИИ-помощника: {error}"
        callback = self._ai_callback
        self._ai_callback = None
        active_callback = self.ai_ui_callback if self.current_page == "ai" else None
        if active_callback is not None:
            try:
                active_callback(reply, "error", "error", self._ai_pending_message)
            except RuntimeError:
                self._remember_ai_reply(reply, "error")
        else:
            self._remember_ai_reply(reply, "error")
        self.ai_busy = False
        self._ai_pending_message = ""

    def _cleanup_ai_worker(self, worker: AiWorker) -> None:
        if worker in self._ai_workers:
            self._ai_workers.remove(worker)
        worker.deleteLater()

    # ── утилиты ──────────────────────────────────────────────────────
    def show_info(self, text: str) -> None:
        QMessageBox.information(self, "DomControl", text)

    def show_error(self, text: str) -> None:
        QMessageBox.warning(self, "DomControl — ошибка", text)

    def _confirm_logout(self) -> None:
        answer = QMessageBox.question(
            self,
            "Выход",
            "Выйти из аккаунта DomControl?",
            QMessageBox.StandardButton.Yes | QMessageBox.StandardButton.No,
            QMessageBox.StandardButton.No,
        )
        if answer == QMessageBox.StandardButton.Yes:
            self._sync_timer.stop()
            self.logout_requested.emit()

    def closeEvent(self, event) -> None:
        self._sync_timer.stop()
        for worker in list(self._ai_workers):
            stop_thread(worker, 500)
        stop_thread(self._sync_worker, 500)
        super().closeEvent(event)


# ─────────────────────────────────────────────────────────────────────────
#  Контроллер приложения
# ─────────────────────────────────────────────────────────────────────────
class DesktopApp(QObject):
    def __init__(self, app: QApplication) -> None:
        super().__init__()
        self.app = app
        self.settings = QSettings(ORG_NAME, APP_NAME)
        self.base_url = (os.getenv("DOMCONTROL_API_URL") or DEFAULT_API_URL).rstrip("/")
        self.login_window: LoginWindow | None = None
        self.main_window: MainWindow | None = None

    def start(self) -> None:
        self.show_login()

    def show_login(self) -> None:
        self.app.setStyleSheet(LOGIN_QSS)
        if self.main_window is not None:
            self.main_window.close()
            self.main_window.deleteLater()
            self.main_window = None
        self.login_window = LoginWindow(self.base_url, self.settings)
        screen = QApplication.primaryScreen()
        if screen is not None:
            available = screen.availableGeometry()
            self.login_window.resize(
                min(1220, max(1040, available.width() - 50)),
                min(850, max(640, available.height() - 70)),
            )
        self.login_window.logged_in.connect(self._open_main)
        self.login_window.show()

    def _open_main(self, payload: object) -> None:
        info = payload if isinstance(payload, dict) else {}
        api: ApiClient = info["api"]
        data: dict[str, Any] = info["data"]
        theme = str(self.settings.value("theme", "dark") or "dark")
        if self.login_window is not None:
            self.login_window.close()
            self.login_window.deleteLater()
            self.login_window = None
        self.main_window = MainWindow(api, data, self.settings, theme)
        self.main_window.logout_requested.connect(self.show_login)
        self.main_window.show()


def main() -> int:
    QApplication.setHighDpiScaleFactorRoundingPolicy(
        Qt.HighDpiScaleFactorRoundingPolicy.PassThrough
    )
    app = QApplication(sys.argv)
    app.setOrganizationName(ORG_NAME)
    app.setApplicationName(APP_NAME)
    app.setApplicationDisplayName("DomControl")
    app.setWindowIcon(make_app_icon())
    app.setQuitOnLastWindowClosed(True)
    controller = DesktopApp(app)
    controller.start()
    return app.exec()


if __name__ == "__main__":
    raise SystemExit(main())
