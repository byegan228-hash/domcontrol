"""Общие UI-элементы PySide6-приложения DomControl."""
from __future__ import annotations

import csv
from typing import Any, Iterable

from PySide6.QtCore import QRectF, Qt
from PySide6.QtGui import QColor, QPainter, QPainterPath, QPen
from PySide6.QtWidgets import (
    QAbstractItemView,
    QCheckBox,
    QFrame,
    QHBoxLayout,
    QHeaderView,
    QLabel,
    QPushButton,
    QTableWidget,
    QTableWidgetItem,
    QVBoxLayout,
    QWidget,
)


class ToggleCheck(QCheckBox):
    """Квадратный переключатель с галочкой для матрицы прав."""

    def __init__(self, parent: QWidget | None = None) -> None:
        super().__init__(parent)
        self.setFixedSize(28, 28)
        self.setCursor(Qt.CursorShape.PointingHandCursor)
        self.setToolTip("Нажмите, чтобы разрешить или запретить право")

    def paintEvent(self, _event) -> None:  # noqa: N802
        painter = QPainter(self)
        painter.setRenderHint(QPainter.RenderHint.Antialiasing, True)
        rect = QRectF(4, 4, self.width() - 8, self.height() - 8)
        checked = self.isChecked()
        hovered = self.underMouse()
        box = QPainterPath()
        box.addRoundedRect(rect, 6, 6)
        if checked:
            painter.fillPath(box, QColor("#9fc177"))
            painter.setPen(QPen(QColor("#8eb466") if not hovered else QColor("#c2de9b"), 1.4))
            painter.drawPath(box)
            pen = QPen(QColor("#14210a"), 2.4)
            pen.setCapStyle(Qt.PenCapStyle.RoundCap)
            pen.setJoinStyle(Qt.PenJoinStyle.RoundJoin)
            painter.setPen(pen)
            check = QPainterPath()
            check.moveTo(rect.left() + 4.2, rect.top() + rect.height() * 0.52)
            check.lineTo(rect.left() + rect.width() * 0.42, rect.bottom() - 4.2)
            check.lineTo(rect.right() - 4.0, rect.top() + 4.6)
            painter.drawPath(check)
        else:
            painter.fillPath(box, QColor(255, 255, 255, 10 if not hovered else 20))
            painter.setPen(QPen(QColor("#7b8296") if not hovered else QColor("#a8c97f"), 1.6))
            painter.drawPath(box)
        if self.hasFocus():
            focus_pen = QPen(QColor("#a8c97f"), 1)
            focus_pen.setStyle(Qt.PenStyle.DotLine)
            painter.setPen(focus_pen)
            painter.drawRoundedRect(QRectF(1, 1, self.width() - 2, self.height() - 2), 8, 8)
        painter.end()


def money(value: Any) -> str:
    try:
        return f"{round(float(value)):,}".replace(",", " ") + " ₸"
    except Exception:
        return "0 ₸"


def format_date(value: Any, with_time: bool = True) -> str:
    """Форматирует ISO-дату из API в привычный вид: 08.12.2026 · 20:58."""
    from datetime import datetime

    text = str(value or "").strip()
    if not text:
        return "—"
    try:
        parsed = datetime.fromisoformat(text.replace("Z", "+00:00"))
        if parsed.tzinfo is not None:
            parsed = parsed.astimezone()
        return parsed.strftime("%d.%m.%Y · %H:%M" if with_time else "%d.%m.%Y")
    except Exception:
        if "T" in text and len(text) >= 16:
            date_part, time_part = text[:10], text[11:16]
            parts = date_part.split("-")
            if len(parts) == 3:
                return f"{parts[2]}.{parts[1]}.{parts[0]} · {time_part}" if with_time else f"{parts[2]}.{parts[1]}.{parts[0]}"
        return text


def clear_layout(layout) -> None:
    while layout.count():
        item = layout.takeAt(0)
        widget = item.widget()
        if widget is not None:
            widget.deleteLater()
        elif item.layout() is not None:
            clear_layout(item.layout())


def card(padding: int = 16, spacing: int = 10) -> tuple[QFrame, QVBoxLayout]:
    frame = QFrame()
    frame.setObjectName("Card")
    layout = QVBoxLayout(frame)
    layout.setContentsMargins(padding, padding, padding, padding)
    layout.setSpacing(spacing)
    return frame, layout


def soft_card(padding: int = 12, spacing: int = 6) -> tuple[QFrame, QVBoxLayout]:
    frame = QFrame()
    frame.setObjectName("SoftCard")
    layout = QVBoxLayout(frame)
    layout.setContentsMargins(padding, padding, padding, padding)
    layout.setSpacing(spacing)
    return frame, layout


def label(text: str, object_name: str | None = None, wrap: bool = False) -> QLabel:
    lbl = QLabel(str(text))
    if object_name:
        lbl.setObjectName(object_name)
    if wrap:
        lbl.setWordWrap(True)
    return lbl


def badge(text: str, tone: str = "gray") -> QLabel:
    names = {
        "green": "BadgeGreen",
        "red": "BadgeRed",
        "orange": "BadgeOrange",
        "blue": "BadgeBlue",
        "gray": "Badge",
    }
    lbl = QLabel(text)
    lbl.setObjectName(names.get(tone, "Badge"))
    lbl.setAlignment(Qt.AlignCenter)
    return lbl


def primary_button(text: str) -> QPushButton:
    button = QPushButton(text)
    button.setObjectName("PrimaryButton")
    button.setCursor(Qt.PointingHandCursor)
    return button


def ghost_button(text: str) -> QPushButton:
    button = QPushButton(text)
    button.setObjectName("GhostButton")
    button.setCursor(Qt.PointingHandCursor)
    return button


def page_header(eyebrow: str, title: str, subtitle: str = "") -> QWidget:
    widget = QWidget()
    layout = QVBoxLayout(widget)
    layout.setContentsMargins(0, 0, 0, 6)
    layout.setSpacing(3)
    if eyebrow:
        layout.addWidget(label(eyebrow.upper(), "Eyebrow"))
    layout.addWidget(label(title, "PageTitle"))
    if subtitle:
        layout.addWidget(label(subtitle, "PageSubtitle", wrap=True))
    return widget


def kpi_card(title: str, value: str, hint: str = "") -> QFrame:
    frame = QFrame()
    frame.setObjectName("KpiCard")
    layout = QVBoxLayout(frame)
    layout.setContentsMargins(16, 14, 16, 14)
    layout.setSpacing(4)
    layout.addWidget(label(title, "KpiLabel"))
    layout.addWidget(label(value, "KpiValue"))
    if hint:
        layout.addWidget(label(hint, "Muted"))
    return frame


def kpi_row(cards: Iterable[tuple[str, str, str]]) -> QHBoxLayout:
    row = QHBoxLayout()
    row.setSpacing(12)
    for title, value, hint in cards:
        row.addWidget(kpi_card(title, value, hint))
    return row


def table(headers: list[str], min_height: int = 240) -> QTableWidget:
    widget = QTableWidget(0, len(headers))
    widget.setHorizontalHeaderLabels(headers)
    widget.verticalHeader().setVisible(False)
    widget.setEditTriggers(QAbstractItemView.NoEditTriggers)
    widget.setSelectionBehavior(QAbstractItemView.SelectRows)
    widget.setSelectionMode(QAbstractItemView.SingleSelection)
    widget.setAlternatingRowColors(True)
    widget.setMinimumHeight(min_height)
    widget.horizontalHeader().setSectionResizeMode(QHeaderView.Stretch)
    widget.horizontalHeader().setStretchLastSection(True)
    return widget


def fill_table(widget: QTableWidget, rows: list[list[Any]]) -> None:
    widget.setRowCount(0)
    for row_data in rows:
        row = widget.rowCount()
        widget.insertRow(row)
        for column, value in enumerate(row_data):
            item = QTableWidgetItem(str(value if value is not None else "—"))
            item.setToolTip(str(value if value is not None else ""))
            widget.setItem(row, column, item)


def status_names() -> dict[str, str]:
    return {
        "new": "Новая",
        "accepted": "Принята",
        "assigned": "Назначена",
        "inProgress": "В работе",
        "waitingMaterials": "Ожидает материалов",
        "completed": "Выполнена",
        "closed": "Закрыта",
        "rejected": "Отклонена",
        "planned": "Запланировано",
        "overdue": "Просрочено",
    }


def priority_names() -> dict[str, str]:
    return {"low": "Низкий", "medium": "Средний", "high": "Высокий", "critical": "Критический"}


def role_names() -> dict[str, str]:
    return {
        "superadmin": "Суперадминистратор",
        "director": "Руководитель УК",
        "manager": "Управляющий ЖК",
        "dispatcher": "Диспетчер",
        "accountant": "Бухгалтер",
        "technician": "Технический сотрудник",
        "resident": "Житель",
    }


def export_csv(parent, filename: str, headers: list[str], rows: list[list[Any]]) -> None:
    from PySide6.QtWidgets import QFileDialog, QMessageBox

    path, _ = QFileDialog.getSaveFileName(parent, "Сохранить CSV", filename, "CSV файлы (*.csv)")
    if not path:
        return
    try:
        with open(path, "w", encoding="utf-8-sig", newline="") as file:
            writer = csv.writer(file, delimiter=";")
            writer.writerow(headers)
            writer.writerows(rows)
        QMessageBox.information(parent, "Экспорт", f"Файл сохранён:\n{path}")
    except Exception as error:
        QMessageBox.warning(parent, "Экспорт", f"Не удалось сохранить файл: {error}")


def select_combo_value(combo, value: str, fallback: str = "") -> None:
    index = combo.findData(value)
    if index >= 0:
        combo.setCurrentIndex(index)
    elif fallback:
        combo.setCurrentText(fallback)
