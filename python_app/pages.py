"""Страницы PySide6-приложения DomControl."""
from __future__ import annotations

from typing import Any, Callable

from PySide6.QtCore import Qt, QTimer
from PySide6.QtGui import QColor, QFont
from PySide6.QtWidgets import (
    QCheckBox,
    QComboBox,
    QDialog,
    QFileDialog,
    QFormLayout,
    QFrame,
    QGridLayout,
    QHBoxLayout,
    QHeaderView,
    QInputDialog,
    QLabel,
    QLineEdit,
    QListWidget,
    QListWidgetItem,
    QMessageBox,
    QPlainTextEdit,
    QPushButton,
    QScrollArea,
    QSizePolicy,
    QTableWidget,
    QTableWidgetItem,
    QTabWidget,
    QTextEdit,
    QVBoxLayout,
    QWidget,
)

from widgets import (
    ToggleCheck,
    badge,
    card,
    clear_layout,
    export_csv,
    fill_table,
    format_date,
    ghost_button,
    kpi_row,
    label,
    money,
    page_header,
    priority_names,
    primary_button,
    role_names,
    soft_card,
    status_names,
    table,
)

STATUS_RU = status_names()
PRIORITY_RU = priority_names()
ROLE_RU = role_names()
ANNOUNCEMENT_KINDS = {
    "water": "Отключение воды",
    "work": "Плановые работы",
    "money": "Оплата и тарифы",
    "meeting": "Собрание",
}

COMPLEXES = [
    {"id": "comfort", "name": "Триумф Астаны"},
    {"id": "north", "name": "Бигвилль Поколение"},
    {"id": "city", "name": "Nexpo Classic Style"},
    {"id": "park", "name": "Qasteev"},
]

EMPLOYEES = [
    {"id": "emp-1", "name": "Данияр Нуртаев", "position": "Сантехник"},
    {"id": "emp-2", "name": "Арман Ибраев", "position": "Электрик"},
    {"id": "emp-3", "name": "Руслан Касымов", "position": "Техник"},
    {"id": "emp-4", "name": "Жанар Рахимова", "position": "Старшая по клинингу"},
]

PERMISSIONS = [
    ("view_all_complexes", "Видеть все ЖК"),
    ("manage_own_complex", "Управлять своим ЖК"),
    ("create_requests", "Создавать заявки"),
    ("assign_workers", "Назначать мастеров"),
    ("change_request_status", "Менять статус своей заявки"),
    ("billing", "Начисления и платежи"),
    ("add_employees", "Добавлять сотрудников"),
    ("platform_settings", "Настройки платформы"),
    ("own_meters", "Свои счётчики и оплата"),
]
ROLES_ORDER = ["superadmin", "director", "manager", "dispatcher", "accountant", "technician", "resident"]


def complex_name(complex_id: str | None) -> str:
    for item in COMPLEXES:
        if item["id"] == complex_id:
            return item["name"]
    return complex_id or "—"


def wrap_page() -> tuple[QWidget, QVBoxLayout]:
    page = QWidget()
    page.setObjectName("Page")
    layout = QVBoxLayout(page)
    layout.setContentsMargins(24, 20, 24, 24)
    layout.setSpacing(14)
    return page, layout


def scoped_requests(window) -> list[dict[str, Any]]:
    data = window.data
    requests = list(data.get("requests", []))
    role = window.role
    user = window.user
    if role == "resident":
        return [r for r in requests if r.get("residentId") == user.get("id")]
    if role == "technician":
        return [
            r
            for r in requests
            if r.get("assigneeId") == user.get("id")
            or (
                not r.get("assigneeId")
                and r.get("status") == "new"
                and r.get("complexId") == user.get("complexId")
            )
        ]
    if role in {"manager", "dispatcher"} and user.get("complexId"):
        return [r for r in requests if r.get("complexId") == user.get("complexId")]
    return requests


def scoped_bills(window) -> list[dict[str, Any]]:
    data = window.data
    bills = list(data.get("bills", []))
    role = window.role
    user = window.user
    if role == "resident":
        full = f"{user.get('firstName', '')} {user.get('lastName', '')}".strip()
        return [b for b in bills if b.get("resident") == full]
    if role in {"manager", "technician"} and user.get("complexId"):
        return [b for b in bills if b.get("complexId") == user.get("complexId")]
    return bills


def call_api(window, func: Callable[[], Any], success: str | None = None) -> Any:
    from PySide6.QtWidgets import QApplication

    QApplication.setOverrideCursor(Qt.WaitCursor)
    try:
        result = func()
        if success:
            window.show_info(success)
        return result
    except Exception as error:
        window.show_error(str(error))
        return None
    finally:
        QApplication.restoreOverrideCursor()
        window.refresh_data(False)


# ─────────────────────────────────────────────────────────────────────
#  ГЛАВНАЯ / ДАШБОРД
# ─────────────────────────────────────────────────────────────────────
def build_dashboard(window) -> QWidget:
    page, layout = wrap_page()
    data = window.data
    user = window.user
    role = window.role
    requests = scoped_requests(window)
    bills = scoped_bills(window)
    active_statuses = {"new", "accepted", "assigned", "inProgress", "waitingMaterials"}
    active = [r for r in requests if r.get("status") in active_statuses]
    done = [r for r in requests if r.get("status") in {"completed", "closed"}]
    charged = sum(float(b.get("amount") or 0) for b in bills)
    paid = sum(float(b.get("amount") or 0) for b in bills if b.get("paid"))
    debt = charged - paid
    parking = data.get("parkingSpaces", [])
    free_parking = len([p for p in parking if p.get("status") == "free"])
    cleaning = data.get("cleaningTasks", [])

    title_map = {
        "superadmin": ("Состояние DomControl", "Глобальная статистика и состояние сервисов"),
        "director": ("Обзор компании", "Результаты работы всех жилых комплексов"),
        "manager": ("Панель управляющего", "Инфраструктура, жители и текущие работы"),
        "dispatcher": ("Рабочий стол диспетчера", "Обращения, требующие внимания прямо сейчас"),
        "accountant": ("Рабочий стол бухгалтера", "Начисления, оплаты и платёжная дисциплина"),
        "technician": ("Мои задания", "Назначенные заявки и текущая загрузка"),
        "resident": ("Добрый день, " + str(user.get("firstName") or ""), "Оплата, заявки и объявления — всё в одном месте"),
    }
    title, subtitle = title_map.get(role, ("Главная", ""))
    layout.addWidget(page_header("DOMCONTROL", title, subtitle))

    if role == "resident":
        cards = [
            ("К оплате", money(debt), f"Счетов: {len(bills)}"),
            ("Активные заявки", str(len(active)), f"Всего заявок: {len(requests)}"),
            ("Свободно парковок", str(free_parking), f"Всего мест: {len(parking)}"),
            ("Последнее показание", str(data.get("meters", [{}])[0].get("month", "—")) if data.get("meters") else "—", "Передано в этом месяце"),
        ]
    elif role in {"accountant", "director", "superadmin"}:
        collection = round(paid / charged * 100) if charged else 0
        cards = [
            ("Активные заявки", str(len(active)), f"Выполнено: {len(done)}"),
            ("Начислено", money(charged), f"Счетов: {len(bills)}"),
            ("Оплачено", money(paid), f"Собираемость: {collection}%"),
            ("Задолженность", money(debt), "По выбранным ЖК" if role != "resident" else ""),
        ]
    elif role == "technician":
        cards = [
            ("Назначено", str(len(requests)), "Все заявки"),
            ("В работе", str(len([r for r in requests if r.get("status") in {"accepted", "assigned", "inProgress"}])), ""),
            ("Срочные", str(len([r for r in requests if r.get("priority") in {"critical", "high"}])), ""),
            ("Выполнено", str(len(done)), ""),
        ]
    else:
        cards = [
            ("Активные заявки", str(len(active)), f"Выполнено: {len(done)}"),
            ("Свободно парковок", str(free_parking), f"Всего мест: {len(parking)}"),
            ("Задания по уборке", str(len(cleaning)), f"Выполнено: {len([c for c in cleaning if c.get('status') == 'completed'])}"),
            ("Задолженность", money(debt), f"Начислено: {money(charged)}"),
        ]
    layout.addLayout(kpi_row(cards))

    columns = QHBoxLayout()
    columns.setSpacing(14)
    left, left_layout = card()
    left_layout.addWidget(label("Последние заявки", "CardTitle"))
    req_table = table(["ID", "Тема", "Квартира", "Приоритет", "Статус", "Исполнитель"], 250)
    fill_table(
        req_table,
        [
            [
                r.get("id"),
                r.get("title"),
                r.get("apartment"),
                PRIORITY_RU.get(r.get("priority"), r.get("priority")),
                STATUS_RU.get(r.get("status"), r.get("status")),
                r.get("assigneeName") or "Не назначен",
            ]
            for r in requests[:8]
        ],
    )
    left_layout.addWidget(req_table)
    columns.addWidget(left, 3)

    right = QVBoxLayout()
    right.setSpacing(14)
    ann_card, ann_layout = card()
    ann_layout.addWidget(label("Последние объявления", "CardTitle"))
    announcements = data.get("announcements", [])
    if not announcements:
        ann_layout.addWidget(label("Объявлений пока нет", "Muted"))
    for item in announcements[:4]:
        row = QFrame()
        row.setObjectName("SoftCard")
        row_layout = QVBoxLayout(row)
        row_layout.setContentsMargins(10, 8, 10, 8)
        row_layout.setSpacing(2)
        row_layout.addWidget(label(item.get("title", ""), "CardTitle", wrap=True))
        row_layout.addWidget(label(str(item.get("text", ""))[:120], "Muted", wrap=True))
        ann_layout.addWidget(row)
    right.addWidget(ann_card)

    quick, quick_layout = card()
    quick_layout.addWidget(label("Быстрые действия", "CardTitle"))
    actions = {
        "resident": [("Создать обращение", "create-request"), ("Показания", "utilities"), ("Оплатить счета", "finance"), ("Сообщения", "messages")],
        "dispatcher": [("Все заявки", "requests"), ("Новые задания", "requests:new"), ("Чат", "messages"), ("ИИ-помощник", "ai")],
        "technician": [("Новые задания", "requests:new"), ("В работе", "requests:inProgress"), ("Ожидают материалов", "requests:waitingMaterials"), ("ИИ-помощник", "ai")],
        "manager": [("Парковка", "parking"), ("Уборка", "cleaning"), ("Объявления", "announcements"), ("ИИ-помощник", "ai")],
        "accountant": [("Начисления", "finance:charges"), ("Оплаты", "finance:payments"), ("Задолженности", "finance:debts"), ("Отчёты", "reports")],
        "director": [("Заявки", "requests"), ("Финансы", "finance"), ("Отчёты", "reports"), ("ИИ-помощник", "ai")],
        "superadmin": [("Пользователи", "users"), ("Роли и права", "permissions"), ("ИИ-помощник", "ai"), ("Настройки", "settings")],
    }.get(role, [])
    grid = QGridLayout()
    grid.setSpacing(8)
    for index, (text, target) in enumerate(actions):
        button = ghost_button(text)
        button.clicked.connect(lambda _=False, p=target: window.navigate(p))
        grid.addWidget(button, index // 2, index % 2)
    quick_layout.addLayout(grid)
    right.addWidget(quick)
    right.addStretch(1)
    columns.addLayout(right, 1)
    layout.addLayout(columns)
    layout.addStretch(1)
    return page


# ─────────────────────────────────────────────────────────────────────
#  ЗАЯВКИ
# ─────────────────────────────────────────────────────────────────────
class RequestDialog(QDialog):
    def __init__(self, window, request: dict[str, Any]) -> None:
        super().__init__(window)
        self.window = window
        self.request = request
        self.setWindowTitle(f"Заявка {request.get('id')}")
        self.setMinimumWidth(560)
        layout = QVBoxLayout(self)
        layout.setSpacing(10)
        layout.addWidget(label(request.get("title", "Заявка"), "CardTitle", wrap=True))
        layout.addWidget(label(f"{request.get('id')} · {complex_name(request.get('complexId'))} · кв. {request.get('apartment')}", "Muted"))
        desc = label(request.get("description") or "Описание не указано", "PageSubtitle", wrap=True)
        layout.addWidget(desc)
        info = QFormLayout()
        info.addRow("Житель:", label(f"{request.get('residentName', '—')} · {request.get('residentPhone', '')}"))
        info.addRow("Категория:", label(str(request.get("category", "—"))))
        info.addRow("Создана:", label(str(request.get("createdAt", "—"))))
        info.addRow("Срок:", label(str(request.get("dueAt", "—"))))
        info.addRow("Приоритет:", label(PRIORITY_RU.get(request.get("priority"), str(request.get("priority")))))
        layout.addLayout(info)

        can_manage = window.role in {"dispatcher", "manager", "technician", "director", "superadmin"}
        status_combo = None
        assignee_combo = None
        if can_manage:
            form = QFormLayout()
            status_combo = QComboBox()
            for key, name in STATUS_RU.items():
                if key in {"planned", "overdue"}:
                    continue
                status_combo.addItem(name, key)
            idx = status_combo.findData(request.get("status"))
            if idx >= 0:
                status_combo.setCurrentIndex(idx)
            form.addRow("Статус:", status_combo)
            assignee_combo = QComboBox()
            assignee_combo.addItem("Не назначен", "")
            for emp in EMPLOYEES:
                assignee_combo.addItem(f"{emp['name']} · {emp['position']}", emp["id"])
            idx = assignee_combo.findData(request.get("assigneeId") or "")
            if idx >= 0:
                assignee_combo.setCurrentIndex(idx)
            form.addRow("Исполнитель:", assignee_combo)
            layout.addLayout(form)

        buttons = QHBoxLayout()
        buttons.addStretch(1)
        close = ghost_button("Закрыть")
        close.clicked.connect(self.reject)
        buttons.addWidget(close)
        if can_manage:
            save = primary_button("Сохранить")
            save.clicked.connect(lambda: self.save(status_combo, assignee_combo))
            buttons.addWidget(save)
        layout.addLayout(buttons)

    def save(self, status_combo: QComboBox | None, assignee_combo: QComboBox | None) -> None:
        if not status_combo or not assignee_combo:
            return
        patch: dict[str, Any] = {"status": status_combo.currentData()}
        emp_id = assignee_combo.currentData()
        patch["assigneeId"] = emp_id or None
        patch["assigneeName"] = next((e["name"] for e in EMPLOYEES if e["id"] == emp_id), "")
        patch["action"] = f"Статус изменён на «{STATUS_RU.get(status_combo.currentData(), status_combo.currentData())}»"
        result = call_api(self.window, lambda: self.window.api.update_request(self.request["id"], patch))
        if result is not None:
            self.accept()


class CreateRequestDialog(QDialog):
    def __init__(self, window) -> None:
        super().__init__(window)
        self.window = window
        self.setWindowTitle("Новая заявка")
        self.setMinimumWidth(520)
        layout = QVBoxLayout(self)
        form = QFormLayout()
        self.category = QComboBox()
        self.category.addItems(["Сантехника", "Электрика", "Двери и домофон", "Отопление", "Другое"])
        self.title = QLineEdit()
        self.title.setPlaceholderText("Кратко опишите проблему")
        self.description = QTextEdit()
        self.description.setPlaceholderText("Что случилось и где")
        self.description.setFixedHeight(110)
        self.priority = QComboBox()
        for key, name in PRIORITY_RU.items():
            self.priority.addItem(name, key)
        self.priority.setCurrentIndex(1)
        self.apartment = QLineEdit()
        self.apartment.setText(str(window.user.get("apartment") or ""))
        self.address = QLineEdit()
        self.address.setPlaceholderText("Адрес или ориентир")
        form.addRow("Категория:", self.category)
        form.addRow("Тема:", self.title)
        form.addRow("Описание:", self.description)
        form.addRow("Приоритет:", self.priority)
        form.addRow("Квартира:", self.apartment)
        form.addRow("Адрес:", self.address)
        layout.addLayout(form)
        buttons = QHBoxLayout()
        buttons.addStretch(1)
        cancel = ghost_button("Отмена")
        cancel.clicked.connect(self.reject)
        buttons.addWidget(cancel)
        submit = primary_button("Отправить заявку")
        submit.clicked.connect(self.submit)
        buttons.addWidget(submit)
        layout.addLayout(buttons)

    def submit(self) -> None:
        if not self.title.text().strip():
            QMessageBox.warning(self, "Заявка", "Укажите тему обращения")
            return
        payload = {
            "category": self.category.currentText(),
            "title": self.title.text().strip(),
            "description": self.description.toPlainText().strip(),
            "priority": self.priority.currentData(),
            "apartment": self.apartment.text().strip(),
            "address": self.address.text().strip(),
            "complexId": self.window.user.get("complexId") or "comfort",
        }
        result = call_api(self.window, lambda: self.window.api.create_request(payload), "Заявка создана")
        if result is not None:
            self.accept()


def build_requests(window, mode: str | None = None) -> QWidget:
    page, layout = wrap_page()
    data = window.data
    role = window.role
    all_requests = list(data.get("requests", []))
    if role == "resident":
        all_requests = [r for r in all_requests if r.get("residentId") == window.user.get("id")]
    elif role == "manager" and window.user.get("complexId"):
        all_requests = [r for r in all_requests if r.get("complexId") == window.user.get("complexId")]
    elif role == "technician":
        filtered = []
        for r in all_requests:
            if r.get("assigneeId") == window.user.get("id"):
                filtered.append(r)
            elif mode == "new" and not r.get("assigneeId") and r.get("complexId") == window.user.get("complexId"):
                filtered.append(r)
        all_requests = filtered

    active_statuses = {"accepted", "assigned", "inProgress"}
    mode_titles = {
        "new": ("Новые задания", "Поступили новые обращения — примите в работу"),
        "inProgress": ("Задания в работе", "Что уже выполняется и в каком статусе"),
        "waitingMaterials": ("Ожидают материалов", "Задания, которые ждут запчасти или расходники"),
        "completed": ("Выполненные задания", "Закрытые задания и выполненные работы"),
        "critical": ("Срочные задания", "Критические обращения, требующие внимания"),
    }
    if mode in mode_titles:
        title, subtitle = mode_titles[mode]
    elif role == "technician":
        title, subtitle = "Назначенные задания", "Заявки, назначенные на вас"
    elif role == "resident":
        title, subtitle = "Мои заявки", "История ваших обращений"
    else:
        title, subtitle = "Управление заявками", "Обращения жителей и сотрудников"
    layout.addWidget(page_header("ЗАЯВКИ", title, subtitle))

    toolbar = QHBoxLayout()
    search = QLineEdit()
    search.setPlaceholderText("Поиск по номеру, теме, жителю...")
    search.setMaximumWidth(320)
    toolbar.addWidget(search)
    status_filter = QComboBox()
    status_filter.addItem("Все статусы", "all")
    for key, name in STATUS_RU.items():
        if key in {"planned", "overdue"}:
            continue
        status_filter.addItem(name, key)
    toolbar.addWidget(status_filter)
    toolbar.addStretch(1)
    if role in {"resident", "dispatcher", "manager"}:
        create_btn = primary_button("Новая заявка")
        create_btn.clicked.connect(lambda: create_request_dialog(window))
        toolbar.addWidget(create_btn)
    layout.addLayout(toolbar)

    table_widget = table(["ID", "Тема", "Категория", "ЖК / квартира", "Приоритет", "Статус", "Исполнитель", "Срок"])
    layout.addWidget(table_widget, 1)

    def apply_mode(requests: list[dict[str, Any]]) -> list[dict[str, Any]]:
        if mode == "new":
            return [r for r in requests if r.get("status") == "new"]
        if mode == "inProgress":
            return [r for r in requests if r.get("status") in active_statuses]
        if mode == "waitingMaterials":
            return [r for r in requests if r.get("status") == "waitingMaterials"]
        if mode == "completed":
            return [r for r in requests if r.get("status") in {"completed", "closed"}]
        if mode == "critical":
            return [r for r in requests if r.get("priority") in {"critical", "high"}]
        return requests

    filtered_base = apply_mode(all_requests)

    def refresh_table() -> None:
        query = search.text().strip().lower()
        status = status_filter.currentData()
        rows = []
        for r in filtered_base:
            hay = f"{r.get('id')}{r.get('title')}{r.get('residentName')}{r.get('address')}".lower()
            if query and query not in hay:
                continue
            if status != "all" and r.get("status") != status:
                continue
            rows.append(
                [
                    r.get("id"),
                    r.get("title"),
                    r.get("category"),
                    f"{complex_name(r.get('complexId'))} · кв. {r.get('apartment')}",
                    PRIORITY_RU.get(r.get("priority"), r.get("priority")),
                    STATUS_RU.get(r.get("status"), r.get("status")),
                    r.get("assigneeName") or "Не назначен",
                    r.get("dueAt") or "—",
                ]
            )
        fill_table(table_widget, rows)

    def open_selected(row: int, _column: int) -> None:
        item = table_widget.item(row, 0)
        if not item:
            return
        request_id = item.text()
        request = next((r for r in data.get("requests", []) if r.get("id") == request_id), None)
        if request:
            dialog = RequestDialog(window, request)
            dialog.exec()
            window.refresh_data(False)

    table_widget.cellDoubleClicked.connect(open_selected)
    search.textChanged.connect(lambda _: refresh_table())
    status_filter.currentIndexChanged.connect(lambda _: refresh_table())
    refresh_table()
    return page


def create_request_dialog(window) -> None:
    dialog = CreateRequestDialog(window)
    dialog.exec()
    window.refresh_data(False)


def build_create_request(window) -> QWidget:
    page, layout = wrap_page()
    layout.addWidget(page_header("ЗАЯВКИ", "Новое обращение", "Опишите проблему — диспетчер назначит исполнителя"))
    form_card, form_layout = card(18)
    form = QFormLayout()
    category = QComboBox()
    category.addItems(["Сантехника", "Электрика", "Двери и домофон", "Отопление", "Другое"])
    title = QLineEdit()
    title.setPlaceholderText("Например: протечка под раковиной")
    description = QTextEdit()
    description.setPlaceholderText("Опишите, что произошло")
    description.setFixedHeight(120)
    priority = QComboBox()
    for key, name in PRIORITY_RU.items():
        priority.addItem(name, key)
    priority.setCurrentIndex(1)
    apartment = QLineEdit(str(window.user.get("apartment") or ""))
    address = QLineEdit()
    form.addRow("Категория:", category)
    form.addRow("Тема:", title)
    form.addRow("Описание:", description)
    form.addRow("Приоритет:", priority)
    form.addRow("Квартира:", apartment)
    form.addRow("Адрес:", address)
    form_layout.addLayout(form)
    submit = primary_button("Отправить заявку")
    form_layout.addWidget(submit)
    layout.addWidget(form_card)

    def send() -> None:
        if not title.text().strip():
            QMessageBox.warning(window, "Заявка", "Укажите тему обращения")
            return
        payload = {
            "category": category.currentText(),
            "title": title.text().strip(),
            "description": description.toPlainText().strip(),
            "priority": priority.currentData(),
            "apartment": apartment.text().strip(),
            "address": address.text().strip(),
            "complexId": window.user.get("complexId") or "comfort",
        }
        result = call_api(window, lambda: window.api.create_request(payload), "Заявка создана")
        if result is not None:
            window.navigate("requests")

    submit.clicked.connect(send)
    layout.addStretch(1)
    return page


# ─────────────────────────────────────────────────────────────────────
#  СООБЩЕНИЯ
# ─────────────────────────────────────────────────────────────────────
class MessagesPage(QWidget):
    def __init__(self, window) -> None:
        super().__init__()
        self.window = window
        self.setObjectName("Page")
        self.conversations: list[dict[str, Any]] = list(window.data.get("conversations", []))
        self.active_id: str | None = self.conversations[0]["id"] if self.conversations else None
        self.last_history: list[dict[str, str]] = []

        layout = QVBoxLayout(self)
        layout.setContentsMargins(24, 20, 24, 24)
        layout.setSpacing(14)
        layout.addWidget(page_header("COMMUNICATIONS", "Сообщения", "Общий чат, УК и специалисты. Сообщения сохраняются в базе"))
        body = QHBoxLayout()
        body.setSpacing(14)

        left_card, left_layout = card(10)
        left_card.setFixedWidth(310)
        self.list_widget = QListWidget()
        self.list_widget.setHorizontalScrollBarPolicy(Qt.ScrollBarAlwaysOff)
        self.list_widget.setTextElideMode(Qt.ElideRight)
        self.list_widget.currentRowChanged.connect(self.on_select)
        left_layout.addWidget(self.list_widget)
        new_row = QHBoxLayout()
        self.recipient_input = QLineEdit()
        self.recipient_input.setPlaceholderText("Кому (новый диалог)")
        new_row.addWidget(self.recipient_input)
        new_btn = ghost_button("+")
        new_btn.setFixedWidth(36)
        new_btn.clicked.connect(self.new_dialog)
        new_row.addWidget(new_btn)
        left_layout.addLayout(new_row)
        body.addWidget(left_card)

        right_card, right_layout = card(14)
        self.chat_header = label("", "CardTitle")
        right_layout.addWidget(self.chat_header)
        self.chat_scroll = QScrollArea()
        self.chat_scroll.setObjectName("ChatScroll")
        self.chat_scroll.setWidgetResizable(True)
        self.chat_holder = QWidget()
        self.chat_holder.setObjectName("ChatHolder")
        self.chat_messages_layout = QVBoxLayout(self.chat_holder)
        self.chat_messages_layout.setContentsMargins(4, 4, 4, 4)
        self.chat_messages_layout.setSpacing(8)
        self.chat_messages_layout.addStretch(1)
        self.chat_scroll.setWidget(self.chat_holder)
        right_layout.addWidget(self.chat_scroll, 1)
        send_row = QHBoxLayout()
        self.message_input = QLineEdit()
        self.message_input.setPlaceholderText("Написать сообщение...")
        self.message_input.returnPressed.connect(self.send)
        send_row.addWidget(self.message_input, 1)
        send_btn = primary_button("Отправить")
        send_btn.clicked.connect(self.send)
        send_row.addWidget(send_btn)
        right_layout.addLayout(send_row)
        body.addWidget(right_card, 1)
        layout.addLayout(body, 1)

        self.timer = QTimer(self)
        self.timer.timeout.connect(self.poll)
        self.timer.start(6000)
        self.reload_conversations()

    def active_conversation(self) -> dict[str, Any] | None:
        return next((c for c in self.conversations if c.get("id") == self.active_id), None)

    def reload_conversations(self) -> None:
        self.list_widget.blockSignals(True)
        self.list_widget.clear()
        for conversation in self.conversations:
            item = QListWidgetItem()
            name = conversation.get("name", "Диалог")
            role = conversation.get("role", "")
            text = str(conversation.get("text", ""))
            if len(text) > 22:
                text = text[:21].rstrip() + "…"
            time = conversation.get("time", "")
            item.setText(f"{name}\n{role}\n{text}  ·  {time}")
            item.setData(Qt.UserRole, conversation.get("id"))
            self.list_widget.addItem(item)
        self.list_widget.blockSignals(False)
        if self.active_id is None and self.conversations:
            self.active_id = self.conversations[0].get("id")
        for row in range(self.list_widget.count()):
            if self.list_widget.item(row).data(Qt.UserRole) == self.active_id:
                self.list_widget.setCurrentRow(row)
                break
        self.render_chat()

    def on_select(self, row: int) -> None:
        if row < 0:
            return
        item = self.list_widget.item(row)
        self.active_id = item.data(Qt.UserRole)
        self.render_chat()

    def render_chat(self) -> None:
        clear_layout(self.chat_messages_layout)
        conversation = self.active_conversation()
        if not conversation:
            self.chat_header.setText("Нет диалогов")
            self.chat_messages_layout.addWidget(label("Создайте новый диалог или выберите существующий.", "Muted"))
            self.chat_messages_layout.addStretch(1)
            return
        is_general = conversation.get("id") == "conv-general"
        self.chat_header.setText(f"{conversation.get('name', '')} · {conversation.get('role', '')}")
        for message in conversation.get("messages", []):
            mine = bool(message.get("mine"))
            bubble = QWidget()
            row = QHBoxLayout(bubble)
            row.setContentsMargins(0, 0, 0, 0)
            row.setSpacing(6)
            text = str(message.get("text", ""))
            sender = str(message.get("sender") or "")
            if not mine and is_general and sender:
                text = f"{sender}\n{text}"
            lbl = QLabel(text)
            lbl.setObjectName("AiBubbleUser" if mine else "AiBubble")
            lbl.setWordWrap(True)
            longest = max((len(line) for line in text.splitlines()), default=1)
            lbl.setFixedWidth(min(620, max(170, int(longest * 7.0) + 32)))
            lbl.setTextInteractionFlags(Qt.TextSelectableByMouse)
            if mine:
                row.addStretch(1)
                row.addWidget(lbl)
            else:
                row.addWidget(lbl)
                row.addStretch(1)
            self.chat_messages_layout.addWidget(bubble)
        self.chat_messages_layout.addStretch(1)
        QTimer.singleShot(50, lambda: self.chat_scroll.verticalScrollBar().setValue(self.chat_scroll.verticalScrollBar().maximum()))

    def send(self) -> None:
        text = self.message_input.text().strip()
        if not text:
            return
        conversation = self.active_conversation()
        try:
            self.window.api.send_message(conversation.get("id") if conversation else None, text)
            self.message_input.clear()
            self.reload_data()
        except Exception as error:
            self.window.show_error(str(error))

    def new_dialog(self) -> None:
        recipient = self.recipient_input.text().strip()
        if not recipient:
            recipient, ok = QInputDialog.getText(self, "Новый диалог", "Кому написать:")
            if not ok or not recipient.strip():
                return
            recipient = recipient.strip()
        text, ok = QInputDialog.getText(self, "Новый диалог", f"Первое сообщение для «{recipient}»:")
        if not ok or not text.strip():
            return
        try:
            self.window.api.send_message(None, text.strip(), recipient)
            self.recipient_input.clear()
            self.reload_data()
        except Exception as error:
            self.window.show_error(str(error))

    def reload_data(self) -> None:
        data = self.window.api.bootstrap()
        self.window.data = data
        self.window.user = data.get("user", self.window.user)
        self.conversations = list(data.get("conversations", []))
        if not self.active_id and self.conversations:
            self.active_id = self.conversations[0].get("id")
        self.reload_conversations()

    def poll(self) -> None:
        try:
            input_text = self.message_input.text()
            self.reload_data()
            self.message_input.setText(input_text)
        except Exception:
            pass


# ─────────────────────────────────────────────────────────────────────
#  ОБЪЯВЛЕНИЯ
# ─────────────────────────────────────────────────────────────────────
def build_announcements(window) -> QWidget:
    page, layout = wrap_page()
    layout.addWidget(page_header("DOMCONTROL", "Объявления", "Информирование жителей: отключения, работы, тарифы и собрания"))
    announcements = list(window.data.get("announcements", []))
    can_manage = window.role != "resident"

    if can_manage:
        top = QHBoxLayout()
        top.addStretch(1)
        add_btn = primary_button("Добавить объявление")
        top.addWidget(add_btn)
        layout.addLayout(top)

        def add_announcement() -> None:
            dialog = QDialog(window)
            dialog.setWindowTitle("Новое объявление")
            dialog.setMinimumWidth(480)
            v = QVBoxLayout(dialog)
            form = QFormLayout()
            title = QLineEdit()
            text = QTextEdit()
            text.setFixedHeight(110)
            kind = QComboBox()
            for key, name in [("water", "Отключение"), ("work", "Работы"), ("money", "Оплата"), ("meeting", "Собрание")]:
                kind.addItem(name, key)
            form.addRow("Заголовок:", title)
            form.addRow("Текст:", text)
            form.addRow("Тип:", kind)
            v.addLayout(form)
            row = QHBoxLayout()
            row.addStretch(1)
            cancel = ghost_button("Отмена")
            cancel.clicked.connect(dialog.reject)
            row.addWidget(cancel)
            save = primary_button("Опубликовать")
            row.addWidget(save)
            v.addLayout(row)

            def submit() -> None:
                if not title.text().strip() or not text.toPlainText().strip():
                    QMessageBox.warning(dialog, "Объявление", "Заполните заголовок и текст")
                    return
                payload = {
                    "title": title.text().strip(),
                    "text": text.toPlainText().strip(),
                    "kind": kind.currentData(),
                    "published": True,
                }
                result = call_api(window, lambda: window.api.add_announcement(payload), "Объявление опубликовано")
                if result is not None:
                    dialog.accept()
                    window.refresh_data(False)

            save.clicked.connect(submit)
            dialog.exec()

        add_btn.clicked.connect(add_announcement)

    if not announcements:
        empty_card, empty_layout = card(28)
        empty_layout.addWidget(label("Объявлений пока нет", "CardTitle"))
        empty_layout.addWidget(label("Новые объявления появятся здесь.", "Muted"))
        layout.addWidget(empty_card)
    for item in announcements:
        item_card, item_layout = card(14)
        head = QHBoxLayout()
        head.addWidget(label(item.get("title", ""), "CardTitle", wrap=True), 1)
        published = bool(item.get("published"))
        head.addWidget(badge("Опубликовано" if published else "Черновик", "green" if published else "gray"))
        item_layout.addLayout(head)
        item_layout.addWidget(label(item.get("text", ""), "PageSubtitle", wrap=True))
        kind_label = ANNOUNCEMENT_KINDS.get(str(item.get("kind", "")), str(item.get("kind", "")))
        item_layout.addWidget(label(f"{format_date(item.get('date'))} · {kind_label}", "Muted"))
        if can_manage:
            toggle = ghost_button("Снять с публикации" if published else "Опубликовать")
            toggle.setFixedWidth(190)
            toggle.clicked.connect(
                lambda _=False, a=item: call_api(
                    window, lambda: window.api.update_announcement(a["id"], {"published": not a.get("published")})
                )
            )
            item_layout.addWidget(toggle, alignment=Qt.AlignLeft)
        layout.addWidget(item_card)
    layout.addStretch(1)
    return page


# ─────────────────────────────────────────────────────────────────────
#  ПАРКОВКА И УБОРКА
# ─────────────────────────────────────────────────────────────────────
def build_parking_cleaning(window, initial_tab: str = "parking") -> QWidget:
    page, layout = wrap_page()
    layout.addWidget(page_header("FACILITY MANAGEMENT", "Парковка и уборка", "Контроль инфраструктуры и плановых работ"))
    tabs = QTabWidget()
    tabs.setCurrentIndex(1 if initial_tab == "cleaning" else 0)
    can_manage = window.role != "resident"

    # ── парковка ──────────────────────────────────────────────────────
    parking = list(window.data.get("parkingSpaces", []))
    parking_page = QWidget()
    p_layout = QVBoxLayout(parking_page)
    p_layout.setContentsMargins(0, 12, 0, 0)
    p_layout.setSpacing(12)
    free = len([p for p in parking if p.get("status") == "free"])
    occupied = len([p for p in parking if p.get("status") == "occupied"])
    unavailable = len([p for p in parking if p.get("status") == "unavailable"])
    p_layout.addLayout(
        kpi_row(
            [
                ("Всего мест", str(len(parking)), ""),
                ("Занято", str(occupied), ""),
                ("Свободно", str(free), ""),
                ("Недоступно", str(unavailable), ""),
            ]
        )
    )
    if can_manage:
        add_parking = primary_button("Добавить место")
        p_layout.addWidget(add_parking, alignment=Qt.AlignLeft)

        def add_space() -> None:
            number = f"A-{len(parking) + 1:02d}"
            payload = {"number": number, "apartment": "—", "owner": "—", "car": "—", "status": "free"}
            call_api(window, lambda: window.api.add_parking(payload), f"Место {number} добавлено")

        add_parking.clicked.connect(add_space)
    grid = QGridLayout()
    grid.setSpacing(10)
    order = ["free", "occupied", "reserved", "unavailable"]
    status_ru = {"free": "Свободно", "occupied": "Занято", "reserved": "Резерв", "unavailable": "Недоступно"}
    colors = {
        "free": ("#12362a", "#6ee7b7"),
        "occupied": ("#18234a", "#a9bcff"),
        "reserved": ("#3a2a12", "#ffc46b"),
        "unavailable": ("#3a1c1c", "#ff9a9a"),
    }
    for index, space in enumerate(parking):
        status = space.get("status", "free")
        bg, fg = colors.get(status, ("#15151c", "#f4f5f8"))
        button = QPushButton()
        button.setText(
            f"{space.get('number', '')}\n{space.get('car') if space.get('car') not in ('—', '', None) else status_ru.get(status, status)}"
        )
        button.setMinimumHeight(64)
        qc = QColor(fg)
        border_rgba = f"rgba({qc.red()}, {qc.green()}, {qc.blue()}, 0.35)"
        button.setStyleSheet(
            f"QPushButton {{ background: {bg}; color: {fg}; border: 1px solid {border_rgba}; border-radius: 10px; font-weight: 700; }}"
            "QPushButton:hover { border: 1px solid #ffffff; }"
        )
        button.setToolTip(f"{space.get('number')} · {space.get('owner')} · {space.get('car')}")
        if can_manage:
            def cycle(space_id=space.get("id"), current=status) -> None:
                nxt = order[(order.index(current) + 1) % len(order)] if current in order else "free"
                patch: dict[str, Any] = {"status": nxt}
                if nxt == "free":
                    patch.update({"owner": "—", "car": "—", "apartment": "—"})
                else:
                    original = next((p for p in parking if p.get("id") == space_id), {})
                    if original.get("owner") in ("—", "", None):
                        patch.update({"owner": "Демо-владелец", "car": "A 001 AA", "apartment": "999"})
                call_api(window, lambda sid=space_id, p=patch: window.api.update_parking(sid, p))

            button.clicked.connect(cycle)
        else:
            button.setEnabled(False)
        grid.addWidget(button, index // 5, index % 5)
    grid_widget = QWidget()
    grid_widget.setLayout(grid)
    grid_holder, grid_layout = card(16)
    grid_layout.addWidget(label("Схема парковки · уровень −1", "CardTitle"))
    grid_layout.addWidget(
        label(
            "Нажмите на место, чтобы изменить статус"
            if can_manage
            else "Свободные и занятые места вашего жилого комплекса",
            "Muted",
        )
    )
    grid_layout.addWidget(grid_widget)
    p_layout.addWidget(grid_holder)
    p_layout.addStretch(1)
    tabs.addTab(parking_page, "Парковка")

    # ── уборка ────────────────────────────────────────────────────────
    cleaning = list(window.data.get("cleaningTasks", []))
    cleaning_page = QWidget()
    c_layout = QVBoxLayout(cleaning_page)
    c_layout.setContentsMargins(0, 12, 0, 0)
    c_layout.setSpacing(12)
    c_layout.addLayout(
        kpi_row(
            [
                ("Всего заданий", str(len(cleaning)), ""),
                ("Запланировано", str(len([c for c in cleaning if c.get("status") == "planned"])), ""),
                ("В работе", str(len([c for c in cleaning if c.get("status") == "inProgress"])), ""),
                ("Выполнено", str(len([c for c in cleaning if c.get("status") == "completed"])), ""),
            ]
        )
    )
    cleaning_table = table(["Зона", "Работа", "Исполнитель", "Дата и время", "Статус"], 300)
    fill_table(
        cleaning_table,
        [
            [
                c.get("zone"),
                c.get("work"),
                c.get("employee"),
                f"{c.get('date')} · {c.get('time')}",
                STATUS_RU.get(c.get("status"), c.get("status")),
            ]
            for c in cleaning
        ],
    )
    c_layout.addWidget(cleaning_table)
    if can_manage:
        row = QHBoxLayout()
        add_task = primary_button("Новое задание")
        toggle_task = ghost_button("Изменить статус выбранного")
        row.addWidget(add_task)
        row.addWidget(toggle_task)
        row.addStretch(1)
        c_layout.addLayout(row)

        def add_cleaning() -> None:
            payload = {
                "zone": "Новая зона",
                "employee": "Не назначен",
                "date": __import__("datetime").date.today().strftime("%d.%m.%Y"),
                "time": "09:00–10:00",
                "work": "Плановая уборка",
                "status": "planned",
            }
            call_api(window, lambda: window.api.add_cleaning(payload), "Задание создано")

        def toggle_selected() -> None:
            row_index = cleaning_table.currentRow()
            if row_index < 0 or row_index >= len(cleaning):
                QMessageBox.information(window, "Уборка", "Выберите задание в таблице")
                return
            task = cleaning[row_index]
            order_cleaning = ["planned", "inProgress", "completed", "overdue"]
            current = task.get("status", "planned")
            nxt = order_cleaning[(order_cleaning.index(current) + 1) % len(order_cleaning)] if current in order_cleaning else "planned"
            call_api(window, lambda: window.api.update_cleaning(task["id"], {"status": nxt}))

        add_task.clicked.connect(add_cleaning)
        toggle_task.clicked.connect(toggle_selected)
    c_layout.addStretch(1)
    tabs.addTab(cleaning_page, "Уборка")
    layout.addWidget(tabs, 1)
    return page


# ─────────────────────────────────────────────────────────────────────
#  ФИНАНСЫ
# ─────────────────────────────────────────────────────────────────────
def build_finance(window, mode: str | None = None) -> QWidget:
    page, layout = wrap_page()
    role = window.role
    bills = scoped_bills(window)
    payments = list(window.data.get("payments", []))
    if role == "resident":
        full = f"{window.user.get('firstName', '')} {window.user.get('lastName', '')}".strip()
        payments = [p for p in payments if p.get("resident") == full]
    elif role == "manager" and window.user.get("complexId"):
        payments = [p for p in payments if p.get("complexId") == window.user.get("complexId")]

    charged = sum(float(b.get("amount") or 0) for b in bills)
    paid = sum(float(b.get("amount") or 0) for b in bills if b.get("paid"))
    debt = charged - paid
    unpaid = [b for b in bills if not b.get("paid")]

    titles = {
        "charges": ("Начисления", "Начисления по периодам и услугам"),
        "payments": ("Оплаты", "История поступивших платежей"),
        "debts": ("Задолженности", "Должники, суммы и просроченные периоды"),
        None: ("Финансы и операции" if role != "resident" else "Мои платежи", "Счета, оплаты и задолженность"),
    }
    title, subtitle = titles.get(mode, titles[None])
    layout.addWidget(page_header("ФИНАНСЫ", title, subtitle))
    layout.addLayout(
        kpi_row(
            [
                ("Начислено", money(charged), f"Счетов: {len(bills)}"),
                ("Оплачено", money(paid), f"Собираемость: {round(paid / charged * 100) if charged else 0}%"),
                ("Задолженность", money(debt), f"Не оплачено: {len(unpaid)}"),
                ("Платежей", str(len(payments)), "Проведено через систему"),
            ]
        )
    )

    if mode == "debts":
        debts_table = table(["Житель", "Квартира", "Период", "Сумма", "Статус", ""], 300)
        fill_table(
            debts_table,
            [
                [b.get("resident"), b.get("apartment"), b.get("period"), money(b.get("amount")), "Не оплачено", ""]
                for b in unpaid
            ],
        )
        layout.addWidget(debts_table)
        if window.role != "resident":
            remind = primary_button("Напомнить выбранному должнику")
            layout.addWidget(remind, alignment=Qt.AlignLeft)

            def remind_selected() -> None:
                row = debts_table.currentRow()
                if row < 0 or row >= len(unpaid):
                    QMessageBox.information(window, "Задолженности", "Выберите строку")
                    return
                bill = unpaid[row]
                QMessageBox.information(window, "Напоминание", f"Напоминание отправлено: {bill.get('resident')}, кв. {bill.get('apartment')}")

            remind.clicked.connect(remind_selected)
        else:
            layout.addWidget(label("Задолженностей нет." if not unpaid else "Оплатите счета в разделе «Мои платежи».", "Muted"))
    elif mode == "payments":
        pay_table = table(["Платёж", "Житель", "Квартира", "Дата", "Период", "Сумма", "Статус"], 320)
        fill_table(
            pay_table,
            [
                [
                    p.get("id"),
                    p.get("resident"),
                    p.get("apartmentId"),
                    p.get("date"),
                    p.get("period"),
                    money(p.get("amount")),
                    "Оплачено" if p.get("status") == "paid" else p.get("status"),
                ]
                for p in payments
            ],
        )
        layout.addWidget(pay_table)
    elif mode == "charges" or (mode is None and role != "resident"):
        charges_table = table(["Период", "Житель", "Квартира", "ЖК", "Сумма", "Статус"], 320)
        fill_table(
            charges_table,
            [
                [
                    b.get("period"),
                    b.get("resident"),
                    b.get("apartment"),
                    complex_name(b.get("complexId")),
                    money(b.get("amount")),
                    "Оплачено" if b.get("paid") else "Не оплачено",
                ]
                for b in bills
            ],
        )
        layout.addWidget(charges_table)
        if role in {"accountant", "manager", "director", "superadmin"} and mode in {"charges", None}:
            add_btn = primary_button("Создать начисление")
            layout.addWidget(add_btn, alignment=Qt.AlignLeft)

            def add_charge() -> None:
                dialog = QDialog(window)
                dialog.setWindowTitle("Новое начисление")
                dialog.setMinimumWidth(420)
                v = QVBoxLayout(dialog)
                form = QFormLayout()
                resident = QLineEdit()
                apartment = QLineEdit()
                complex_combo = QComboBox()
                for c in COMPLEXES:
                    complex_combo.addItem(c["name"], c["id"])
                amount = QLineEdit()
                period = QLineEdit("Декабрь 2026")
                form.addRow("Житель:", resident)
                form.addRow("Квартира:", apartment)
                form.addRow("ЖК:", complex_combo)
                form.addRow("Сумма, ₸:", amount)
                form.addRow("Период:", period)
                v.addLayout(form)
                btns = QHBoxLayout()
                btns.addStretch(1)
                cancel = ghost_button("Отмена")
                cancel.clicked.connect(dialog.reject)
                btns.addWidget(cancel)
                save = primary_button("Начислить")
                btns.addWidget(save)
                v.addLayout(btns)

                def submit() -> None:
                    try:
                        value = float(amount.text().replace(" ", "").replace(",", "."))
                    except ValueError:
                        QMessageBox.warning(dialog, "Начисление", "Укажите корректную сумму")
                        return
                    if not resident.text().strip() or not apartment.text().strip():
                        QMessageBox.warning(dialog, "Начисление", "Укажите жителя и квартиру")
                        return
                    payload = {
                        "resident": resident.text().strip(),
                        "apartment": apartment.text().strip(),
                        "complexId": complex_combo.currentData(),
                        "amount": value,
                        "period": period.text().strip() or "Текущий месяц",
                    }
                    result = call_api(window, lambda: window.api.add_bill(payload), "Начисление создано")
                    if result is not None:
                        dialog.accept()
                        window.refresh_data(False)

                save.clicked.connect(submit)
                dialog.exec()

            add_btn.clicked.connect(add_charge)
    else:
        # житель: счета и оплата
        bills_table = table(["Период", "Счёт", "Сумма", "Статус", "Оплачен"], 300)
        fill_table(
            bills_table,
            [
                [
                    b.get("period"),
                    b.get("id"),
                    money(b.get("amount")),
                    "Оплачено" if b.get("paid") else "Не оплачено",
                    b.get("paidDate") or "—",
                ]
                for b in bills
            ],
        )
        layout.addWidget(bills_table)
        if role == "resident":
            pay_btn = primary_button("Оплатить выбранный счёт (демо)")
            layout.addWidget(pay_btn, alignment=Qt.AlignLeft)

            def pay_selected() -> None:
                row = bills_table.currentRow()
                if row < 0 or row >= len(bills):
                    QMessageBox.information(window, "Оплата", "Выберите счёт в таблице")
                    return
                bill = bills[row]
                if bill.get("paid"):
                    QMessageBox.information(window, "Оплата", "Этот счёт уже оплачен")
                    return
                result = call_api(window, lambda: window.api.pay_bill(bill["id"], "Kaspi Gold"), "Платёж проведён (демо)")
                if result is not None:
                    save_receipt(window, bill)

            pay_btn.clicked.connect(pay_selected)
    layout.addStretch(1)
    return page


def save_receipt(window, bill: dict[str, Any]) -> None:
    user = window.user
    number = f"КВ-{str(bill.get('id', ''))[-6:]}"
    path, _ = QFileDialog.getSaveFileName(window, "Сохранить чек", f"Квитанция_{bill.get('period', '')}_{number}.html", "HTML (*.html)")
    if not path:
        return
    services = bill.get("services") or []
    rows_html = "".join(
        f"<div class='row'><span>{s.get('name', '')}</span><b>{money(s.get('amount', 0))}</b></div>"
        for s in services
    ) or f"<div class='row'><span>Коммунальные услуги</span><b>{money(bill.get('amount', 0))}</b></div>"
    html = f"""<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Квитанция {number}</title>
<style>body{{font-family:Arial,sans-serif;color:#15161c;padding:32px;max-width:720px;margin:auto}}
h1{{font-size:22px;margin:0 0 4px}}.muted{{color:#5a5e6e;font-size:13px}}
.row{{display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #e7e9f0;font-size:14px}}
.total{{display:flex;justify-content:space-between;padding:14px 0;font-size:18px;font-weight:800;border-top:2px solid #15161c;margin-top:8px}}
.badge{{background:#a8c97f;color:#14210a;padding:6px 12px;border-radius:999px;font-size:12px;font-weight:800}}</style></head>
<body><div style="display:flex;justify-content:space-between;margin-bottom:24px"><div><h1>DomControl · Квитанция</h1>
<div class="muted">{complex_name(user.get('complexId'))}, {user.get('complexId')}</div></div><div class="badge">Оплачено</div></div>
<div class="row"><span>Квитанция</span><b>{number}</b></div>
<div class="row"><span>Плательщик</span><b>{user.get('firstName', '')} {user.get('lastName', '')}</b></div>
<div class="row"><span>Квартира</span><b>кв. {user.get('apartment', '—')}</b></div>
<div class="row"><span>Период</span><b>{bill.get('period', '')}</b></div>
<h2 style="font-size:15px;margin:24px 0 8px">Из чего состоит сумма</h2>{rows_html}
<div class="total"><span>Итого</span><b>{money(bill.get('amount', 0))}</b></div>
<p class="muted">Демонстрационная квитанция DomControl.</p></body></html>"""
    try:
        with open(path, "w", encoding="utf-8") as file:
            file.write(html)
        QMessageBox.information(window, "Чек", f"Чек сохранён:\n{path}")
    except Exception as error:
        window.show_error(f"Не удалось сохранить чек: {error}")


# ─────────────────────────────────────────────────────────────────────
#  ПОКАЗАНИЯ СЧЁТЧИКОВ
# ─────────────────────────────────────────────────────────────────────
def build_utilities(window) -> QWidget:
    page, layout = wrap_page()
    role = window.role
    if role == "resident":
        meters = list(window.data.get("meters", []))
        layout.addWidget(page_header("КОММУНАЛЬНЫЕ УСЛУГИ", "Показания счётчиков", "Передавайте до 25 числа. Приложение проверит расход"))
        latest = meters[0] if meters else None
        prev = meters[1] if len(meters) > 1 else None
        tariffs = {"cold": 128, "hot": 489, "power": 24.9}

        def diff(key: str) -> float | None:
            if not latest or not prev or latest.get(key) is None or prev.get(key) is None:
                return None
            return float(latest[key]) - float(prev[key])

        cards = []
        for key, title, unit in [("cold", "Холодная вода", "м³"), ("hot", "Горячая вода", "м³"), ("power", "Электроэнергия", "кВт·ч")]:
            value = latest.get(key) if latest else None
            consumed = diff(key)
            cost = consumed * tariffs[key] if consumed is not None else None
            hint = f"Расход: {consumed:g} {unit} · К оплате: {money(cost)}" if consumed is not None else "Нет прошлых показаний"
            cards.append((title, f"{value if value is not None else '—'} {unit}", hint))
        layout.addLayout(kpi_row(cards))
        total = sum((diff(k) or 0) * tariffs[k] for k in tariffs)
        total_card, total_layout = card()
        total_layout.addWidget(label("Итого к оплате по счётчикам", "CardTitle"))
        total_layout.addWidget(label(money(total), "KpiValue"))
        layout.addWidget(total_card)

        meter_table = table(["Месяц", "Холодная", "Горячая", "Свет", "Расход"], 240)
        rows = []
        for index, m in enumerate(meters):
            p = meters[index + 1] if index + 1 < len(meters) else None
            def d(k):
                if not p or m.get(k) is None or p.get(k) is None:
                    return "—"
                return f"{float(m[k]) - float(p[k]):g}"
            rows.append([m.get("month"), m.get("cold"), m.get("hot"), m.get("power"), f"{d('cold')} / {d('hot')} / {d('power')}"])
        fill_table(meter_table, rows)
        layout.addWidget(meter_table)

        add_btn = primary_button("Передать показания")
        layout.addWidget(add_btn, alignment=Qt.AlignLeft)

        def add_meters() -> None:
            dialog = QDialog(window)
            dialog.setWindowTitle("Передать показания")
            dialog.setMinimumWidth(380)
            v = QVBoxLayout(dialog)
            form = QFormLayout()
            month = QLineEdit()
            from datetime import date
            month.setText(date.today().strftime("%Y-%m"))
            cold = QLineEdit()
            hot = QLineEdit()
            power = QLineEdit()
            if latest:
                cold.setText(str(latest.get("cold") or ""))
                hot.setText(str(latest.get("hot") or ""))
                power.setText(str(latest.get("power") or ""))
            form.addRow("Месяц (ГГГГ-ММ):", month)
            form.addRow("Холодная вода, м³:", cold)
            form.addRow("Горячая вода, м³:", hot)
            form.addRow("Электроэнергия, кВт·ч:", power)
            v.addLayout(form)
            row = QHBoxLayout()
            row.addStretch(1)
            cancel = ghost_button("Отмена")
            cancel.clicked.connect(dialog.reject)
            row.addWidget(cancel)
            save = primary_button("Сохранить")
            row.addWidget(save)
            v.addLayout(row)

            def submit() -> None:
                try:
                    payload = {
                        "month": month.text().strip(),
                        "cold": float(cold.text().replace(",", ".")) if cold.text().strip() else None,
                        "hot": float(hot.text().replace(",", ".")) if hot.text().strip() else None,
                        "power": float(power.text().replace(",", ".")) if power.text().strip() else None,
                    }
                except ValueError:
                    QMessageBox.warning(dialog, "Показания", "Введите корректные числа")
                    return
                if not payload["month"]:
                    QMessageBox.warning(dialog, "Показания", "Укажите месяц")
                    return
                result = call_api(window, lambda: window.api.save_meters(payload), "Показания сохранены")
                if result is not None:
                    dialog.accept()
                    window.refresh_data(False)

            save.clicked.connect(submit)
            dialog.exec()

        add_btn.clicked.connect(add_meters)
    else:
        layout.addWidget(page_header("КОММУНАЛЬНЫЕ УСЛУГИ", "Тарифы и поставщики", "Действуют с 1 января 2026"))
        tariffs_table = table(["Услуга", "Поставщик", "Тариф", "Норма"], 300)
        fill_table(
            tariffs_table,
            [
                ["Холодная вода", "Астана Су Арнасы", "78,4 ₸/м³", "4,2 м³/чел"],
                ["Горячая вода", "Астана Су Арнасы", "412,6 ₸/м³", "3,1 м³/чел"],
                ["Электроэнергия", "Астанаэнергосбыт", "24,9 ₸/кВт·ч", "180 кВт·ч"],
                ["Отопление", "Теплотранзит", "198,2 ₸/м²", "по площади"],
                ["Содержание жилья", "Nova Management", "128 ₸/м²", "по площади"],
                ["Вывоз ТБО", "Экосистема", "320 ₸/чел", "1 чел"],
            ],
        )
        layout.addWidget(tariffs_table)
    layout.addStretch(1)
    return page


# ─────────────────────────────────────────────────────────────────────
#  УВЕДОМЛЕНИЯ
# ─────────────────────────────────────────────────────────────────────
def build_notifications(window) -> QWidget:
    page, layout = wrap_page()
    notifications = list(window.data.get("notifications", []))
    layout.addWidget(page_header("NOTIFICATIONS CENTER", "Уведомления", f"{len([n for n in notifications if not n.get('read')])} непрочитанных уведомлений"))
    top = QHBoxLayout()
    top.addStretch(1)
    read_all = primary_button("Прочитать все")
    top.addWidget(read_all)
    layout.addLayout(top)
    read_all.clicked.connect(lambda: call_api(window, lambda: window.api.mark_notification(None)))

    if not notifications:
        c, cl = card(24)
        cl.addWidget(label("Уведомлений пока нет", "CardTitle"))
        cl.addWidget(label("Новые события появятся здесь.", "Muted"))
        layout.addWidget(c)
    for item in notifications:
        item_card, item_layout = card(12)
        head = QHBoxLayout()
        head.addWidget(label(item.get("title", ""), "CardTitle"), 1)
        head.addWidget(badge("Новое" if not item.get("read") else "Прочитано", "orange" if not item.get("read") else "gray"))
        item_layout.addLayout(head)
        item_layout.addWidget(label(item.get("text", ""), "PageSubtitle", wrap=True))
        item_layout.addWidget(label(format_date(item.get("date")), "Muted"))
        if not item.get("read"):
            mark = ghost_button("Отметить прочитанным")
            mark.setFixedWidth(190)
            mark.clicked.connect(lambda _=False, n=item: call_api(window, lambda: window.api.mark_notification(n.get("id"))))
            item_layout.addWidget(mark, alignment=Qt.AlignLeft)
        layout.addWidget(item_card)
    layout.addStretch(1)
    return page


# ─────────────────────────────────────────────────────────────────────
#  ПОЛЬЗОВАТЕЛИ / ПРАВА / ОТЧЁТЫ / ИСТОРИЯ
# ─────────────────────────────────────────────────────────────────────
def build_users(window) -> QWidget:
    page, layout = wrap_page()
    directory = list(window.data.get("directory", []))
    if not directory:
        # Резервный вариант, если сервер не вернул справочник пользователей:
        # собираем сотрудников и жителей из доступных данных ЖК.
        derived: list[dict[str, Any]] = []
        seen: set[tuple[str, str]] = set()
        for request in window.data.get("requests", []):
            name = request.get("residentName")
            key = (str(name), str(request.get("apartment")))
            if name and key not in seen:
                seen.add(key)
                derived.append(
                    {
                        "name": name,
                        "email": request.get("residentPhone") or "—",
                        "role": "resident",
                        "position": "Житель",
                        "complexId": request.get("complexId"),
                        "apartment": request.get("apartment"),
                    }
                )
        for bill in window.data.get("bills", []):
            name = bill.get("resident")
            key = (str(name), str(bill.get("apartment")))
            if name and key not in seen:
                seen.add(key)
                derived.append(
                    {
                        "name": name,
                        "email": "—",
                        "role": "resident",
                        "position": "Житель",
                        "complexId": bill.get("complexId"),
                        "apartment": bill.get("apartment"),
                    }
                )
        for employee in EMPLOYEES:
            derived.append(
                {
                    "name": employee["name"],
                    "email": "—",
                    "role": "technician",
                    "position": employee["position"],
                    "complexId": window.user.get("complexId"),
                    "apartment": "—",
                }
            )
        directory = derived

    is_admin = window.role == "superadmin"
    title = "Пользователи" if is_admin else "Сотрудники и жители"
    subtitle = f"{len(directory)} учётных записей" + ("" if is_admin else " · сотрудники УК и жители вашего ЖК")
    layout.addWidget(page_header("АККАУНТЫ", title, subtitle))

    if window.role != "resident":
        top = QHBoxLayout()
        top.addStretch(1)
        add_btn = primary_button("Добавить жителя")
        top.addWidget(add_btn)
        layout.addLayout(top)

        def add_resident() -> None:
            dialog = QDialog(window)
            dialog.setWindowTitle("Новый житель")
            dialog.setMinimumWidth(460)
            v = QVBoxLayout(dialog)
            v.setSpacing(10)
            v.addWidget(label("Учётная запись жителя", "CardTitle"))
            form = QFormLayout()
            first_name = QLineEdit()
            last_name = QLineEdit()
            phone = QLineEdit()
            phone.setPlaceholderText("+7 7XX XXX XX XX")
            email = QLineEdit()
            email.setPlaceholderText("name@example.com")
            apartment = QLineEdit()
            apartment.setPlaceholderText("Например, 24-115")
            password = QLineEdit("demo1234")
            password.setEchoMode(QLineEdit.Password)
            complex_combo = QComboBox()
            for item in COMPLEXES:
                complex_combo.addItem(item["name"], item["id"])
            own_complex = window.user.get("complexId")
            if own_complex:
                idx = complex_combo.findData(own_complex)
                if idx >= 0:
                    complex_combo.setCurrentIndex(idx)
            form.addRow("Имя:", first_name)
            form.addRow("Фамилия:", last_name)
            form.addRow("Телефон:", phone)
            form.addRow("Электронная почта:", email)
            form.addRow("ЖК:", complex_combo)
            form.addRow("Квартира:", apartment)
            form.addRow("Пароль:", password)
            v.addLayout(form)
            row = QHBoxLayout()
            row.addStretch(1)
            cancel = ghost_button("Отмена")
            cancel.clicked.connect(dialog.reject)
            row.addWidget(cancel)
            save = primary_button("Создать жителя")
            row.addWidget(save)
            v.addLayout(row)

            def submit() -> None:
                em = email.text().strip().lower()
                if not first_name.text().strip() or not last_name.text().strip():
                    QMessageBox.warning(dialog, "Житель", "Укажите имя и фамилию")
                    return
                if "@" not in em:
                    QMessageBox.warning(dialog, "Житель", "Укажите корректную почту")
                    return
                if len(password.text()) < 6:
                    QMessageBox.warning(dialog, "Житель", "Пароль должен быть не короче 6 символов")
                    return
                payload = {
                    "firstName": first_name.text().strip(),
                    "lastName": last_name.text().strip(),
                    "phone": phone.text().strip(),
                    "email": em,
                    "password": password.text(),
                    "complexId": complex_combo.currentData(),
                    "apartment": apartment.text().strip(),
                }
                result = call_api(window, lambda: window.api.add_resident(payload), "Житель добавлен")
                if result is not None:
                    dialog.accept()
                    window.refresh_data(False)

            save.clicked.connect(submit)
            dialog.exec()

        add_btn.clicked.connect(add_resident)

    directory.sort(key=lambda u: (0 if u.get("role") != "resident" else 1, ROLE_RU.get(str(u.get("role")), ""), str(u.get("name", ""))))
    user_table = table(["Имя", "Почта / телефон", "Роль", "Должность", "ЖК", "Квартира"], 340)
    fill_table(
        user_table,
        [
            [
                u.get("name"),
                u.get("email"),
                ROLE_RU.get(u.get("role"), u.get("role")),
                u.get("position") or "—",
                complex_name(u.get("complexId")),
                u.get("apartment") or "—",
            ]
            for u in directory
        ],
    )
    layout.addWidget(user_table)
    layout.addStretch(1)
    return page


def build_permissions(window) -> QWidget:
    page, layout = wrap_page()
    permissions = list(window.data.get("permissions", []))
    directory = list(window.data.get("directory", []))
    layout.addWidget(page_header("ДОСТУП", "Роли и права", "Отметьте право, чтобы разрешить или запретить возможность. Изменения сохраняются в базе"))

    perm_table = table(["Возможность"] + [ROLE_RU[r].split()[0] for r in ROLES_ORDER], 420)
    perm_table.horizontalHeader().setSectionResizeMode(0, QHeaderView.ResizeMode.ResizeToContents)
    perm_table.verticalHeader().setDefaultSectionSize(38)
    perm_table.setStyleSheet("QTableWidget::item { padding: 0px; }")
    perm_table.setRowCount(len(PERMISSIONS))
    for row_index, (permission_id, label_text) in enumerate(PERMISSIONS):
        perm_table.setItem(row_index, 0, QTableWidgetItem(label_text))
        for col_index, role in enumerate(ROLES_ORDER, start=1):
            stored = next((p for p in permissions if p.get("role") == role and p.get("permission") == permission_id), None)
            allowed = bool(stored.get("allowed")) if stored else False
            check = ToggleCheck()
            check.setChecked(allowed)
            check.setToolTip(f"{label_text} · {ROLE_RU.get(role, role)}")
            perm_widget = QWidget()
            pl = QHBoxLayout(perm_widget)
            pl.setContentsMargins(0, 0, 0, 0)
            pl.setAlignment(Qt.AlignCenter)
            pl.addWidget(check)
            check.toggled.connect(
                lambda checked, r=role, perm=permission_id: call_api(
                    window, lambda: window.api.update_permission(r, perm, bool(checked))
                )
            )
            perm_table.setCellWidget(row_index, col_index, perm_widget)
    layout.addWidget(perm_table)

    layout.addWidget(label("Пользователи и роли", "CardTitle"))
    user_table = table(["Имя", "Почта", "Роль"], 260)
    fill_table(
        user_table,
        [[u.get("name"), u.get("email"), ROLE_RU.get(u.get("role"), u.get("role"))] for u in directory],
    )
    layout.addWidget(user_table)
    role_row = QHBoxLayout()
    role_combo = QComboBox()
    for role in ROLES_ORDER:
        role_combo.addItem(ROLE_RU[role], role)
    role_row.addWidget(QLabel("Новая роль:"))
    role_row.addWidget(role_combo)
    apply_btn = primary_button("Сменить роль выбранному")
    role_row.addWidget(apply_btn)
    role_row.addStretch(1)
    layout.addLayout(role_row)

    def change_role() -> None:
        row = user_table.currentRow()
        if row < 0 or row >= len(directory):
            QMessageBox.information(window, "Роли", "Выберите пользователя в таблице")
            return
        user_item = directory[row]
        if user_item.get("id") == window.user.get("id"):
            QMessageBox.warning(window, "Роли", "Нельзя изменить собственную роль")
            return
        call_api(window, lambda: window.api.update_user_role(user_item["id"], role_combo.currentData()), "Роль изменена")

    apply_btn.clicked.connect(change_role)
    return page


def build_reports(window) -> QWidget:
    page, layout = wrap_page()
    data = window.data
    requests = scoped_requests(window)
    bills = scoped_bills(window)
    active = len([r for r in requests if r.get("status") in {"new", "accepted", "assigned", "inProgress", "waitingMaterials"}])
    done = len([r for r in requests if r.get("status") in {"completed", "closed"}])
    charged = sum(float(b.get("amount") or 0) for b in bills)
    paid = sum(float(b.get("amount") or 0) for b in bills if b.get("paid"))
    collection = round(paid / charged * 100) if charged else 0
    layout.addWidget(page_header("DOMCONTROL", "Отчёты", "Регламентная и управленческая отчётность"))
    layout.addLayout(
        kpi_row(
            [
                ("Собираемость", f"{collection}%", money(charged)),
                ("Активные заявки", str(active), f"Выполнено: {done}"),
                ("Всего заявок", str(len(requests)), ""),
                ("Счетов", str(len(bills)), f"Оплачено: {money(paid)}"),
            ]
        )
    )
    reports = [
        ("Сбор платежей", "Финансы", f"{collection}%", "Готов"),
        ("Заявки и сроки", "Заявки", f"{done} закрыто", "Готов"),
        ("Парковка и уборка", "Инфраструктура", f"{len(data.get('parkingSpaces', []))} мест", "Готов"),
        ("Объявления", "Информирование", f"{len(data.get('announcements', []))} записей", "Готов"),
    ]
    rep_table = table(["Отчёт", "Тип", "Показатель", "Статус"], 240)
    fill_table(rep_table, [list(r) for r in reports])
    layout.addWidget(rep_table)
    export = ghost_button("Экспорт CSV")
    export.clicked.connect(lambda: export_csv(window, "domcontrol-reports.csv", ["Отчёт", "Тип", "Показатель", "Статус"], [list(r) for r in reports]))
    layout.addWidget(export, alignment=Qt.AlignLeft)
    layout.addStretch(1)
    return page


def build_history(window) -> QWidget:
    page, layout = wrap_page()
    requests = window.data.get("requests", [])
    cleaning = window.data.get("cleaningTasks", [])
    done_requests = [r for r in requests if r.get("status") in {"completed", "closed"}]
    done_cleaning = [c for c in cleaning if c.get("status") == "completed"]
    layout.addWidget(page_header("DOMCONTROL", "История работ", "Завершённые задания и уборки"))
    history_table = table(["Объект", "Работа", "Исполнитель", "Дата"], 320)
    rows = [
        [f"кв. {r.get('apartment')}", r.get("title"), r.get("assigneeName") or "—", format_date(r.get("createdAt"), False)]
        for r in done_requests
    ] + [[c.get("zone"), c.get("work"), c.get("employee"), c.get("date")] for c in done_cleaning]
    fill_table(history_table, rows)
    layout.addWidget(history_table)
    return page


# ─────────────────────────────────────────────────────────────────────
#  НАСТРОЙКИ
# ─────────────────────────────────────────────────────────────────────
def build_settings(window) -> QWidget:
    page, layout = wrap_page()
    layout.addWidget(page_header("АККАУНТ", "Настройки", "Профиль, тема оформления, безопасность"))
    user = window.user
    profile_card, profile_layout = card(18)
    profile_layout.addWidget(label("Личные данные", "CardTitle"))
    form = QFormLayout()
    first_name = QLineEdit(str(user.get("firstName") or ""))
    last_name = QLineEdit(str(user.get("lastName") or ""))
    phone = QLineEdit(str(user.get("phone") or ""))
    email = QLineEdit(str(user.get("email") or ""))
    apartment = QLineEdit(str(user.get("apartment") or ""))
    form.addRow("Имя:", first_name)
    form.addRow("Фамилия:", last_name)
    form.addRow("Телефон:", phone)
    form.addRow("Электронная почта:", email)
    if user.get("apartment"):
        form.addRow("Квартира:", apartment)
    profile_layout.addLayout(form)
    save = primary_button("Сохранить")
    profile_layout.addWidget(save, alignment=Qt.AlignLeft)

    def save_profile() -> None:
        payload = {
            "firstName": first_name.text().strip(),
            "lastName": last_name.text().strip(),
            "phone": phone.text().strip(),
            "email": email.text().strip(),
        }
        if user.get("apartment"):
            payload["apartment"] = apartment.text().strip()
        result = call_api(window, lambda: window.api.update_profile(payload), "Профиль сохранён")
        if result is not None:
            window.refresh_data(False)

    save.clicked.connect(save_profile)
    layout.addWidget(profile_card)

    password_card, password_layout = card(18)
    password_layout.addWidget(label("Безопасность", "CardTitle"))
    pform = QFormLayout()
    current = QLineEdit()
    current.setEchoMode(QLineEdit.Password)
    new_pass = QLineEdit()
    new_pass.setEchoMode(QLineEdit.Password)
    repeat = QLineEdit()
    repeat.setEchoMode(QLineEdit.Password)
    pform.addRow("Текущий пароль:", current)
    pform.addRow("Новый пароль:", new_pass)
    pform.addRow("Повторите пароль:", repeat)
    password_layout.addLayout(pform)
    change = primary_button("Изменить пароль")
    password_layout.addWidget(change, alignment=Qt.AlignLeft)

    def change_password() -> None:
        if new_pass.text() != repeat.text():
            QMessageBox.warning(window, "Пароль", "Пароли не совпадают")
            return
        result = call_api(window, lambda: window.api.change_password(current.text(), new_pass.text()), "Пароль изменён")
        if result is not None:
            current.clear()
            new_pass.clear()
            repeat.clear()

    change.clicked.connect(change_password)
    layout.addWidget(password_card)

    theme_card, theme_layout = card(18)
    theme_layout.addWidget(label("Оформление", "CardTitle"))
    theme_row = QHBoxLayout()
    dark_btn = ghost_button("Тёмная тема")
    light_btn = ghost_button("Светлая тема")
    dark_btn.clicked.connect(lambda: window.set_theme("dark"))
    light_btn.clicked.connect(lambda: window.set_theme("light"))
    theme_row.addWidget(dark_btn)
    theme_row.addWidget(light_btn)
    theme_row.addStretch(1)
    theme_layout.addLayout(theme_row)
    layout.addWidget(theme_card)

    ai_card, ai_layout = card(18)
    ai_layout.addWidget(label("ИИ-помощник", "CardTitle"))
    ai_layout.addWidget(
        label(
            "Язык ответов нейросети Groq. Интерфейс приложения остаётся на русском.",
            "Muted",
            wrap=True,
        )
    )
    ai_lang_row = QHBoxLayout()
    ai_lang_row.setSpacing(10)
    ai_lang_row.addWidget(label("Язык ответов:", "PageSubtitle"))
    ai_lang = QComboBox()
    ai_lang.addItem("Русский", "RU")
    ai_lang.addItem("Қазақша", "KZ")
    current_language = getattr(window, "language", "RU")
    lang_index = ai_lang.findData(current_language)
    if lang_index >= 0:
        ai_lang.setCurrentIndex(lang_index)
    ai_lang.setFixedWidth(220)
    ai_lang.currentIndexChanged.connect(lambda _=0: window.set_language(ai_lang.currentData()))
    ai_lang_row.addWidget(ai_lang)
    ai_lang_row.addStretch(1)
    ai_layout.addLayout(ai_lang_row)
    layout.addWidget(ai_card)
    layout.addStretch(1)
    return page


# ─────────────────────────────────────────────────────────────────────
#  ИИ-ПОМОЩНИК
# ─────────────────────────────────────────────────────────────────────
class AiPage(QWidget):
    def __init__(self, window) -> None:
        super().__init__()
        self.window = window
        self.setObjectName("Page")
        state = getattr(window, "ai_state", None)
        if not state or "messages" not in state:
            greeting = f"Здравствуйте{', ' + window.user.get('firstName', '') if window.user.get('firstName') else ''}! Я ИИ-помощник DomControl. Спросите о заявках, счетах, парковке, уборке, объявлениях или показаниях."
            state = {"history": [], "messages": [("assistant", greeting, "local")]}
            window.ai_state = state
        self.history: list[dict[str, str]] = state["history"]
        self.messages: list[tuple[str, str, str]] = state["messages"]
        window.ai_ui_callback = self.on_reply
        layout = QVBoxLayout(self)
        layout.setContentsMargins(24, 20, 24, 24)
        layout.setSpacing(14)
        layout.addWidget(page_header("ARTIFICIAL INTELLIGENCE", "ИИ-помощник DomControl", "Использует актуальные данные из базы Neon: заявки, счета, парковку, уборку, объявления и показания"))
        chat_card, chat_layout = card(14)
        self.scroll = QScrollArea()
        self.scroll.setObjectName("ChatScroll")
        self.scroll.setWidgetResizable(True)
        self.holder = QWidget()
        self.holder.setObjectName("ChatHolder")
        self.messages_layout = QVBoxLayout(self.holder)
        self.messages_layout.setSpacing(10)
        self.messages_layout.setContentsMargins(4, 4, 4, 4)
        self.messages_layout.addStretch(1)
        self.scroll.setWidget(self.holder)
        chat_layout.addWidget(self.scroll, 1)

        suggestions = {
            "resident": ["Сколько у меня открытых заявок?", "Какая задолженность по счетам?", "Какое у меня парковочное место?", "Что нового в объявлениях?"],
            "technician": ["Какие задания новые?", "Сколько заданий в работе?", "Какие задания ждут материалы?", "Что по парковке?"],
            "accountant": ["Какая общая задолженность?", "Сколько начислено и оплачено?", "Какие последние объявления?", "Что по уборке?"],
            "dispatcher": ["Сколько новых заявок?", "Какие критические заявки?", "Что по парковке?", "Какие задания ждут материалы?"],
        }.get(window.role, ["Сколько открытых заявок?", "Какая задолженность?", "Что по парковке?", "Что по уборке?"])
        chips = QHBoxLayout()
        chips.setSpacing(6)
        for text in suggestions:
            chip = ghost_button(text)
            chip.setStyleSheet("font-size: 11px; padding: 6px 10px; border-radius: 14px;")
            chip.clicked.connect(lambda _=False, t=text: self.send(t))
            chips.addWidget(chip)
        chips.addStretch(1)
        chat_layout.addLayout(chips)

        input_row = QHBoxLayout()
        self.input = QLineEdit()
        self.input.setPlaceholderText("Напишите вопрос ИИ-помощнику...")
        self.input.returnPressed.connect(lambda: self.send())
        input_row.addWidget(self.input, 1)
        self.send_btn = primary_button("Отправить")
        self.send_btn.clicked.connect(lambda: self.send())
        if getattr(window, "ai_busy", False):
            self.send_btn.setEnabled(False)
        input_row.addWidget(self.send_btn)
        chat_layout.addLayout(input_row)
        layout.addWidget(chat_card, 1)
        self.render_messages()

    def render_messages(self) -> None:
        clear_layout(self.messages_layout)
        for role, text, source in self.messages:
            row = QHBoxLayout()
            lbl = QLabel(text)
            lbl.setWordWrap(True)
            longest = max((len(line) for line in text.splitlines()), default=1)
            min_width = 150 if role == "user" else 300
            lbl.setFixedWidth(min(760, max(min_width, int(longest * 7.1) + 34)))
            lbl.setTextInteractionFlags(Qt.TextSelectableByMouse)
            lbl.setObjectName("AiBubbleUser" if role == "user" else "AiBubble")
            if role == "user":
                row.addStretch(1)
                row.addWidget(lbl)
            else:
                column = QVBoxLayout()
                column.setSpacing(3)
                column.addWidget(lbl)
                if source == "gateway":
                    caption_text = "Ответ нейросети · Groq"
                    lbl.setToolTip("Ответ сгенерирован нейросетью Groq по данным Neon")
                elif source == "error":
                    caption_text = "Сервер ИИ временно недоступен"
                else:
                    caption_text = "Локальный ИИ-ассистент · данные Neon"
                caption = QLabel(caption_text)
                caption.setObjectName("ChatSource")
                column.addWidget(caption)
                row.addLayout(column)
                row.addStretch(1)
            self.messages_layout.addLayout(row)
        self.messages_layout.addStretch(1)
        QTimer.singleShot(50, lambda: self.scroll.verticalScrollBar().setValue(self.scroll.verticalScrollBar().maximum()))

    def send(self, preset: str | None = None) -> None:
        text = (preset or self.input.text()).strip()
        if not text or not self.send_btn.isEnabled():
            return
        self.input.clear()
        self.messages.append(("user", text, "local"))
        self.render_messages()
        self.send_btn.setEnabled(False)
        self.window.run_ai_request(text, list(self.history), self.on_reply)

    def on_reply(self, reply: str, source: str, model: str, user_message: str) -> None:
        self.history.append({"role": "user", "content": user_message})
        self.history.append({"role": "assistant", "content": reply})
        self.messages.append(("assistant", reply, source))
        self.render_messages()
        self.send_btn.setEnabled(True)


# ─────────────────────────────────────────────────────────────────────
#  ДИСПЕТЧЕР СТРАНИЦ
# ─────────────────────────────────────────────────────────────────────
def build_page(window, page_id: str) -> QWidget:
    parts = page_id.split(":", 1)
    base = parts[0]
    mode = parts[1] if len(parts) > 1 else None
    if base == "dashboard":
        return build_dashboard(window)
    if base == "requests":
        return build_requests(window, mode)
    if base == "create-request":
        return build_create_request(window)
    if base == "messages":
        return MessagesPage(window)
    if base == "announcements":
        return build_announcements(window)
    if base == "parking":
        return build_parking_cleaning(window, "parking")
    if base == "cleaning":
        return build_parking_cleaning(window, "cleaning")
    if base == "finance":
        return build_finance(window, mode)
    if base == "utilities":
        return build_utilities(window)
    if base == "notifications":
        return build_notifications(window)
    if base == "users":
        return build_users(window)
    if base == "permissions":
        return build_permissions(window)
    if base == "reports":
        return build_reports(window)
    if base == "history":
        return build_history(window)
    if base == "settings":
        return build_settings(window)
    if base == "ai":
        return AiPage(window)
    return build_dashboard(window)
