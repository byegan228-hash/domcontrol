"""Темы оформления PySide6-приложения DomControl."""
from __future__ import annotations

DARK = {
    "page": "#0b0b0f",
    "surface": "#15151c",
    "surface2": "#1c1c24",
    "surface3": "#262632",
    "border": "#2a2a38",
    "text": "#f4f5f8",
    "text2": "#b4b7c4",
    "text3": "#7f8293",
    "accent": "#a8c97f",
    "accent_ink": "#14210a",
    "accent_hover": "#badb90",
    "blue": "#6f8cff",
    "green": "#4ee0a4",
    "orange": "#ffb454",
    "red": "#ff7a86",
    "input": "#101018",
    "sidebar": "#111118",
    "sidebar_text": "#c9cdd8",
    "sidebar_muted": "#6f7486",
}

LIGHT = {
    "page": "#edf1ea",
    "surface": "#f7f9f4",
    "surface2": "#e9eee4",
    "surface3": "#dde5d8",
    "border": "#d0dac8",
    "text": "#15161c",
    "text2": "#545c66",
    "text3": "#7b8490",
    "accent": "#93b56a",
    "accent_ink": "#14210a",
    "accent_hover": "#a4c47d",
    "blue": "#4263c7",
    "green": "#148662",
    "orange": "#b8741b",
    "red": "#b91c1c",
    "input": "#fbfcf9",
    "sidebar": "#141821",
    "sidebar_text": "#d7dae3",
    "sidebar_muted": "#80869a",
}


def build_qss(theme: str = "dark") -> str:
    c = LIGHT if theme == "light" else DARK
    return f"""
* {{
    font-family: "Segoe UI", "Manrope", Arial, sans-serif;
    font-size: 13px;
    color: {c['text']};
    outline: none;
}}
QMainWindow, QWidget#Root, QWidget#Page, QDialog {{
    background: {c['page']};
}}
QWidget#Sidebar {{
    background: {c['sidebar']};
    border-right: 1px solid {c['border']};
}}
QWidget#TopBar {{
    background: {c['surface']};
    border-bottom: 1px solid {c['border']};
}}
QLabel#BrandTitle {{
    color: #ffffff;
    font-size: 20px;
    font-weight: 800;
}}
QLabel#SidebarGroup {{
    color: {c['sidebar_muted']};
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 1px;
}}
QLabel#SidebarUser {{
    color: {c['sidebar_text']};
    font-size: 12px;
    font-weight: 600;
}}
QLabel#SidebarRole {{
    color: {c['sidebar_muted']};
    font-size: 10px;
}}
QPushButton#NavButton {{
    text-align: left;
    background: transparent;
    color: {c['sidebar_text']};
    border: 0;
    border-radius: 10px;
    padding: 10px 12px;
    font-size: 13px;
    font-weight: 600;
}}
QPushButton#NavButton:hover {{
    background: rgba(255, 255, 255, 0.07);
    color: #ffffff;
}}
QPushButton#NavButton:checked {{
    background: {c['accent']};
    color: {c['accent_ink']};
    font-weight: 800;
}}
QPushButton {{
    background: {c['surface2']};
    color: {c['text']};
    border: 1px solid {c['border']};
    border-radius: 9px;
    padding: 8px 14px;
    font-weight: 600;
}}
QPushButton:hover {{
    border-color: {c['accent']};
}}
QPushButton:disabled {{
    color: {c['text3']};
    opacity: 0.6;
}}
QPushButton#PrimaryButton {{
    background: {c['accent']};
    color: {c['accent_ink']};
    border: 1px solid {c['accent']};
    font-weight: 800;
}}
QPushButton#PrimaryButton:hover {{
    background: {c['accent_hover']};
}}
QPushButton#GhostButton {{
    background: transparent;
    border: 1px solid {c['border']};
}}
QPushButton#ThemeToggle {{
    background: transparent;
    border: 1px solid {c['border']};
    color: {c['sidebar_text']};
    padding: 6px 10px;
    border-radius: 8px;
    font-size: 11px;
}}
QPushButton#ThemeToggle:checked {{
    background: rgba(255, 255, 255, 0.12);
    color: #ffffff;
}}
QFrame#Card {{
    background: {c['surface']};
    border: 1px solid {c['border']};
    border-radius: 14px;
}}
QFrame#KpiCard {{
    background: {c['surface']};
    border: 1px solid {c['border']};
    border-radius: 14px;
}}
QFrame#SoftCard {{
    background: {c['surface2']};
    border: 1px solid {c['border']};
    border-radius: 12px;
}}
QLabel#PageTitle {{
    font-size: 26px;
    font-weight: 800;
    color: {c['text']};
}}
QLabel#PageSubtitle {{
    font-size: 12px;
    color: {c['text2']};
}}
QLabel#Eyebrow {{
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 1px;
    color: {c['accent']};
}}
QLabel#CardTitle {{
    font-size: 14px;
    font-weight: 700;
    color: {c['text']};
}}
QLabel#Muted {{
    color: {c['text3']};
    font-size: 11px;
}}
QLabel#KpiLabel {{
    color: {c['text2']};
    font-size: 11px;
}}
QLabel#KpiValue {{
    color: {c['text']};
    font-size: 26px;
    font-weight: 800;
}}
QLabel#Badge {{
    border-radius: 8px;
    padding: 3px 8px;
    font-size: 10px;
    font-weight: 700;
    background: {c['surface3']};
    color: {c['text2']};
}}
QLabel#BadgeGreen {{
    border-radius: 8px;
    padding: 3px 8px;
    font-size: 10px;
    font-weight: 700;
    background: #1d3b2f;
    color: #7ff0b7;
}}
QLabel#BadgeRed {{
    border-radius: 8px;
    padding: 3px 8px;
    font-size: 10px;
    font-weight: 700;
    background: #3a1c1c;
    color: #ff9a9a;
}}
QLabel#BadgeOrange {{
    border-radius: 8px;
    padding: 3px 8px;
    font-size: 10px;
    font-weight: 700;
    background: #3a2a12;
    color: #ffc46b;
}}
QLabel#BadgeBlue {{
    border-radius: 8px;
    padding: 3px 8px;
    font-size: 10px;
    font-weight: 700;
    background: #1f2a4d;
    color: #9db6ff;
}}
QLabel#AiBubble {{
    background: {c['surface2']};
    border: 1px solid {c['border']};
    border-radius: 12px;
    padding: 10px 12px;
    color: {c['text']};
    font-size: 12px;
}}
QLabel#AiBubbleUser {{
    background: {c['accent']};
    border: 1px solid {c['accent']};
    border-radius: 12px;
    padding: 10px 12px;
    color: {c['accent_ink']};
    font-weight: 600;
    font-size: 12px;
}}
QLabel#ChatSource {{
    color: {c['text3']};
    font-size: 9.5px;
    padding-left: 4px;
}}
QLineEdit, QTextEdit, QPlainTextEdit, QComboBox, QSpinBox, QDoubleSpinBox, QDateEdit {{
    background: {c['input']};
    color: {c['text']};
    border: 1px solid {c['border']};
    border-radius: 9px;
    padding: 8px 10px;
    selection-background-color: {c['accent']};
    selection-color: {c['accent_ink']};
}}
QLineEdit:focus, QTextEdit:focus, QPlainTextEdit:focus, QComboBox:focus {{
    border-color: {c['accent']};
}}
QComboBox QAbstractItemView {{
    background: {c['surface']};
    color: {c['text']};
    border: 1px solid {c['border']};
    selection-background-color: {c['surface3']};
}}
QTableWidget {{
    background: {c['surface']};
    alternate-background-color: {c['surface2']};
    border: 1px solid {c['border']};
    border-radius: 12px;
    gridline-color: {c['border']};
    selection-background-color: {c['surface3']};
    selection-color: {c['text']};
}}
QTableWidget::item {{
    padding: 7px 6px;
    border-bottom: 1px solid {c['border']};
}}
QHeaderView::section {{
    background: {c['surface2']};
    color: {c['text2']};
    border: 0;
    border-bottom: 1px solid {c['border']};
    padding: 9px 6px;
    font-size: 10.5px;
    font-weight: 800;
    letter-spacing: 0.5px;
}}
QScrollArea#ChatScroll, QScrollArea#ChatScroll > QWidget > QWidget, QWidget#ChatHolder {{
    background: transparent;
    border: 0;
}}
QListWidget {{
    outline: none;
}}
QListWidget {{
    background: {c['surface']};
    border: 1px solid {c['border']};
    border-radius: 12px;
    padding: 6px;
}}
QListWidget::item {{
    padding: 10px;
    border-radius: 9px;
    margin: 2px 0;
}}
QListWidget::item:selected {{
    background: {c['surface3']};
    color: {c['text']};
}}
QListWidget::item:hover {{
    background: {c['surface2']};
}}
QScrollArea {{
    border: 0;
    background: transparent;
}}
QScrollBar:vertical {{
    background: transparent;
    width: 10px;
    margin: 2px;
}}
QScrollBar::handle:vertical {{
    background: {c['surface3']};
    border-radius: 5px;
    min-height: 30px;
}}
QScrollBar::add-line:vertical, QScrollBar::sub-line:vertical {{
    height: 0;
}}
QScrollBar:horizontal {{
    background: transparent;
    height: 10px;
}}
QScrollBar::handle:horizontal {{
    background: {c['surface3']};
    border-radius: 5px;
    min-width: 30px;
}}
QScrollBar::add-line:horizontal, QScrollBar::sub-line:horizontal {{
    width: 0;
}}
QCheckBox {{
    spacing: 8px;
}}
QCheckBox::indicator {{
    width: 18px;
    height: 18px;
    border-radius: 5px;
    border: 1px solid {c['border']};
    background: {c['input']};
}}
QCheckBox::indicator:checked {{
    background: {c['accent']};
    border-color: {c['accent']};
}}
QToolTip {{
    background: {c['surface3']};
    color: {c['text']};
    border: 1px solid {c['border']};
    padding: 5px;
}}
QMessageBox {{
    background: {c['surface']};
}}
QMessageBox QLabel {{
    color: {c['text']};
}}
QWidget#ContentArea, QWidget#PageHost, QScrollArea#PageScroll, QWidget#PageViewport, QWidget#PageScroll > QWidget > QWidget {{
    background: {c['page']};
    border: 0;
}}
QScrollArea#PageScroll {{
    border: 0;
}}
QScrollArea#NavScroll, QScrollArea#NavScroll > QWidget > QWidget, QWidget#NavHolder, QWidget#NavViewport {{
    background: transparent;
    border: 0;
}}
QLabel#BrandSub {{
    color: {c['sidebar_muted']};
    font-size: 9.5px;
    font-weight: 600;
    letter-spacing: 0.4px;
}}
QFrame#SidebarDivider {{
    background: rgba(255, 255, 255, 0.08);
    max-height: 1px;
    min-height: 1px;
    margin: 2px 2px;
}}
QLabel#SidebarAvatar, QLabel#TopAvatar {{
    background: {c['accent']};
    color: {c['accent_ink']};
    border-radius: 18px;
    font-size: 11px;
    font-weight: 800;
}}
QLabel#SidebarAvatar {{
    border-radius: 10px;
}}
QLabel#TopAvatar {{
    border-radius: 17px;
}}
QLabel#TopTitle {{
    color: {c['text']};
    font-size: 17px;
    font-weight: 800;
}}
QLabel#TopSubtitle {{
    color: {c['text3']};
    font-size: 10.5px;
}}
QLabel#OnlinePill {{
    color: {c['green']};
    background: {c['surface2']};
    border: 1px solid {c['border']};
    border-radius: 999px;
    padding: 5px 11px;
    font-size: 10.5px;
    font-weight: 700;
}}
QPushButton#TopButton {{
    background: {c['surface']};
    color: {c['text2']};
    border: 1px solid {c['border']};
    border-radius: 9px;
    padding: 7px 11px;
    font-size: 11px;
    font-weight: 600;
}}
QPushButton#TopButton:hover {{
    border-color: {c['accent']};
    color: {c['text']};
}}
QFrame#ThemeSwitch {{
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 10px;
}}
QPushButton#ThemeTab {{
    background: transparent;
    color: {c['sidebar_muted']};
    border: 0;
    border-radius: 7px;
    padding: 6px 8px;
    font-size: 10.5px;
    font-weight: 700;
}}
QPushButton#ThemeTab:hover {{
    color: #ffffff;
}}
QPushButton#ThemeTab:checked {{
    background: {c['accent']};
    color: {c['accent_ink']};
    font-weight: 800;
}}
QPushButton#LogoutButton {{
    background: transparent;
    color: {c['sidebar_muted']};
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 9px;
    padding: 8px 10px;
    font-size: 10.5px;
    font-weight: 600;
}}
QPushButton#LogoutButton:hover {{
    color: #ffb0b8;
    border-color: #7a343c;
    background: rgba(255, 70, 85, 0.08);
}}
QPushButton#NavButton {{
    padding: 9px 11px;
    font-size: 12px;
}}
QLabel#PageSubtitle {{
    color: {c['text2']};
}}
QTabWidget::pane {{
    border: 0;
    background: transparent;
}}
QTabBar::tab {{
    background: {c['surface2']};
    color: {c['text2']};
    border: 1px solid {c['border']};
    border-radius: 9px;
    padding: 8px 14px;
    margin-right: 6px;
    font-weight: 600;
    font-size: 11.5px;
}}
QTabBar::tab:selected {{
    background: {c['accent']};
    color: {c['accent_ink']};
    border-color: {c['accent']};
    font-weight: 800;
}}
QTabBar::tab:hover:!selected {{
    border-color: {c['accent']};
    color: {c['text']};
}}
QDialog {{
    background: {c['page']};
}}
QDialog QLabel {{
    color: {c['text']};
}}
"""
