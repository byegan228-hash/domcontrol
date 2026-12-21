"""Создание итогового видеоролика DomControl (озвучка edge-tts + слайды PIL + ffmpeg)."""
from __future__ import annotations

import asyncio
import math
import re
import shutil
import subprocess
import sys
import time
import wave
from pathlib import Path

import imageio_ffmpeg
from PIL import Image, ImageDraw, ImageFilter, ImageFont

PROJECT = Path(r"C:\Users\byega\Downloads\Telegram Desktop\DomControl-PWA\DomControl")
FIG = PROJECT / "docs" / "final-report-assets" / "figures"
WORK = Path(r"C:\Users\byega\AppData\Local\Temp\opencode\dc_video_build_v3")
OUT_DIR = PROJECT / "docs"
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
VOICE = "ru-RU-SvetlanaNeural"
RATE = "+3%"
TEMPO = 1.0

FONT_REG = r"C:\Windows\Fonts\segoeui.ttf"
FONT_BOLD = r"C:\Windows\Fonts\segoeuib.ttf"
FONT_SEMI = r"C:\Windows\Fonts\seguisb.ttf"
FONT_BLACK = r"C:\Windows\Fonts\seguibl.ttf"

W, H = 1920, 1080
INK = (244, 247, 251)
MUTED = (165, 176, 196)
DIM = (108, 120, 144)
ACCENT = (168, 201, 127)
ACCENT_DARK = (20, 33, 10)
SAGE_BG = (24, 40, 18)
BLUE = (124, 156, 255)
ORANGE = (255, 190, 100)
RED = (255, 130, 140)
CARD = (20, 27, 42, 235)
CARD2 = (25, 34, 52, 240)
BORDER = (48, 61, 86)


def font(size: int, weight: str = "reg") -> ImageFont.FreeTypeFont:
    path = {"reg": FONT_REG, "bold": FONT_BOLD, "semi": FONT_SEMI, "black": FONT_BLACK}[weight]
    return ImageFont.truetype(path, size)


def wrap(draw: ImageDraw.ImageDraw, text: str, fnt, max_width: int) -> list[str]:
    lines: list[str] = []
    for para in text.split("\n"):
        words = para.split()
        if not words:
            lines.append("")
            continue
        cur = words[0]
        for word in words[1:]:
            t = cur + " " + word
            if draw.textlength(t, font=fnt) <= max_width:
                cur = t
            else:
                lines.append(cur)
                cur = word
        lines.append(cur)
    return lines


def draw_text(draw, xy, text, fnt, fill, max_width=None, line_gap=8, align="left"):
    x, y = xy
    lines = wrap(draw, text, fnt, max_width) if max_width else text.split("\n")
    for ln in lines:
        tw = draw.textlength(ln, font=fnt)
        tx = x if align == "left" else (x - tw / 2 if align == "center" else x - tw)
        draw.text((tx, y), ln, font=fnt, fill=fill)
        y += fnt.size + line_gap
    return y


def background() -> Image.Image:
    base = Image.new("RGBA", (W, H), (8, 12, 22, 255))
    px = base.load()
    top = (8, 13, 24)
    bottom = (15, 25, 44)
    for yy in range(H):
        t = yy / (H - 1)
        col = tuple(int(top[i] * (1 - t) + bottom[i] * t) for i in range(3)) + (255,)
        for xx in range(W):
            px[xx, yy] = col
    # glows
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((-260, -300, 700, 500), fill=(82, 124, 54, 85))
    gd.ellipse((1400, 720, 2300, 1450), fill=(42, 72, 140, 100))
    glow = glow.filter(ImageFilter.GaussianBlur(140))
    base = Image.alpha_composite(base, glow)
    # grid
    grid = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gdr = ImageDraw.Draw(grid)
    for xx in range(0, W, 80):
        gdr.line([(xx, 0), (xx, H)], fill=(255, 255, 255, 7), width=1)
    for yy in range(0, H, 80):
        gdr.line([(0, yy), (W, yy)], fill=(255, 255, 255, 7), width=1)
    return Image.alpha_composite(base, grid)


def header(slide: Image.Image, index: int, section: str = "ПРОЕКТ") -> None:
    d = ImageDraw.Draw(slide)
    d.text((84, 52), "DOMCONTROL · SMART HOUSING", font=font(23, "bold"), fill=ACCENT)
    d.text((84, 86), section, font=font(19, "semi"), fill=DIM)
    tag = f"{index:02d} / 08"
    tw = d.textlength(tag, font=font(24, "bold"))
    d.text((W - 84 - tw, 62), tag, font=font(24, "bold"), fill=(150, 160, 180))


def footer(slide: Image.Image, text: str = "DomControl · Python + PySide6 · Neon PostgreSQL · Groq AI") -> None:
    d = ImageDraw.Draw(slide)
    d.line([(84, H - 66), (W - 84, H - 66)], fill=(255, 255, 255, 22), width=1)
    d.text((84, H - 48), text, font=font(19), fill=DIM)


def rounded_image(path: str | Path, box: tuple[int, int, int, int], radius: int = 26, bg=(13, 19, 32)) -> Image.Image:
    x0, y0, x1, y1 = box
    bw, bh = x1 - x0, y1 - y0
    src = Image.open(path).convert("RGB")
    scale = min(bw / src.width, bh / src.height)
    nw, nh = int(src.width * scale), int(src.height * scale)
    src = src.resize((nw, nh), Image.LANCZOS)
    canvas = Image.new("RGBA", (bw, bh), bg + (255,))
    off = ((bw - nw) // 2, (bh - nh) // 2)
    canvas.paste(src, off)
    mask = Image.new("L", (bw, bh), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, bw - 1, bh - 1), radius=radius, fill=255)
    canvas.putalpha(mask)
    return canvas


def paste_panel(slide: Image.Image, panel: Image.Image, xy: tuple[int, int], border=BORDER, radius: int = 26, shadow: bool = True) -> None:
    x, y = xy
    w, h = panel.size
    if shadow:
        sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        sd = ImageDraw.Draw(sh)
        sd.rounded_rectangle((x + 10, y + 18, x + w + 10, y + h + 18), radius=radius, fill=(0, 0, 0, 150))
        sh = sh.filter(ImageFilter.GaussianBlur(28))
        slide.alpha_composite(sh)
    slide.alpha_composite(panel, (x, y))
    d = ImageDraw.Draw(slide)
    d.rounded_rectangle((x, y, x + w - 1, y + h - 1), radius=radius, outline=border, width=2)


def panel(path: str | Path, box: tuple[int, int, int, int], border=BORDER, radius: int = 26, shadow: bool = True) -> None:
    x0, y0, x1, y1 = box
    p = rounded_image(path, (x0, y0, x1, y1), radius=radius)
    # rounded_image uses local box size
    paste_panel(slide_current[0], p, (x0, y0), border=border, radius=radius, shadow=shadow)


slide_current: list[Image.Image] = []


def set_current(slide: Image.Image) -> None:
    if slide_current:
        slide_current[0] = slide
    else:
        slide_current.append(slide)


def start_slide(index: int, section: str, title_text: str | None = None, subtitle: str | None = None) -> Image.Image:
    slide = background()
    set_current(slide)
    header(slide, index, section)
    d = ImageDraw.Draw(slide)
    y = 150
    if title_text:
        d.text((84, y), title_text, font=font(62, "bold"), fill=INK)
        y += 84
    if subtitle:
        d.text((84, y), subtitle, font=font(28), fill=MUTED)
    return slide


def add_footer(slide: Image.Image, text: str | None = None) -> None:
    footer(slide, text or "DomControl · Python + PySide6 · Neon PostgreSQL · Groq AI")


def chip(draw, x, y, text, fg=ACCENT, bg=(30, 44, 36), size=23, pad_x=18, pad_y=10, border=None):
    f = font(size, "semi")
    tw = draw.textlength(text, font=f)
    w = int(tw + pad_x * 2)
    h = size + pad_y * 2
    draw.rounded_rectangle((x, y, x + w, y + h), radius=h // 2, fill=bg, outline=border or bg, width=2)
    draw.text((x + pad_x, y + pad_y - 2), text, font=f, fill=fg)
    return x + w


def card(draw, box, fill=CARD, outline=BORDER, radius=24, width=2):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


# ─────────────────────────────────────────────────────────────────────
#  Слайды
# ─────────────────────────────────────────────────────────────────────
def slide1() -> Image.Image:
    slide = background()
    set_current(slide)
    header(slide, 1, "ИТОГОВЫЙ ПРОЕКТ · 2026")
    d = ImageDraw.Draw(slide)
    # brand mark
    d.rounded_rectangle((84, 160, 148, 224), radius=18, fill=ACCENT)
    d.text((100, 158), "D", font=font(46, "black"), fill=ACCENT_DARK)
    d.text((172, 158), "DomControl", font=font(46, "bold"), fill=INK)
    d.text((84, 300), "DomControl", font=font(112, "black"), fill=INK)
    y = draw_text(d, (88, 438), "цифровая платформа\nуправления жилыми комплексами", font(46, "semi"), ACCENT, line_gap=10)
    d.line([(88, 592), (620, 592)], fill=(255, 255, 255, 35), width=2)
    draw_text(d, (88, 622), "Заявки, платежи, показания, парковка, уборка,\nобъявления, чат и ИИ-помощник — в одном продукте.", font(29), MUTED, line_gap=10)
    x = 88
    for t in ["Python + PySide6", "Neon PostgreSQL", "Groq AI"]:
        x = chip(d, x, 760, t, size=24) + 14
    d.text((88, 852), "Авторы: Усик Евгений · Сексембаев Адиль", font=font(29, "bold"), fill=INK)
    d.text((88, 896), "Группа ИС-24Б · Международный университет Астана", font=font(24), fill=MUTED)
    # screenshot panel right
    panel(FIG / "python_login.png", (1076, 168, 1838, 770), border=(60, 78, 110))
    d.rounded_rectangle((1076, 790, 1838, 890), radius=22, fill=(22, 31, 48), outline=BORDER, width=2)
    d.text((1104, 812), "Основное приложение: Python 3 + PySide6", font=font(26, "bold"), fill=INK)
    d.text((1104, 850), "7 ролей · тёмная и светлая темы · QThread", font=font(21), fill=MUTED)
    add_footer(slide)
    return slide


def slide2() -> Image.Image:
    slide = start_slide(2, "ПРОБЛЕМА И РЕШЕНИЕ", "От разрозненного учёта — к единой платформе", "Почему управляющим компаниям нужен DomControl")
    d = ImageDraw.Draw(slide)
    problems = [
        ("01", "Заявки в мессенджерах", "Теряются сроки, статусы и история обращений"),
        ("02", "Ручные начисления", "Ошибки в счетах, долгах и квитанциях"),
        ("03", "Нет общей базы", "Сайт, телефон и компьютер работают отдельно"),
        ("04", "Нет ИИ-помощи", "Поиск информации по дому занимает время"),
    ]
    for i, (num, title_t, desc) in enumerate(problems):
        col = i % 2
        row = i // 2
        x = 84 + col * 470
        y = 286 + row * 240
        card(d, (x, y, x + 438, y + 206), fill=(24, 26, 38, 235), outline=(66, 50, 62))
        d.text((x + 28, y + 24), num, font=font(24, "bold"), fill=RED)
        d.text((x + 76, y + 22), title_t, font=font(28, "bold"), fill=INK)
        draw_text(d, (x + 28, y + 82), desc, font(23), MUTED, max_width=380, line_gap=8)
    # solution panel
    card(d, (1060, 286, 1838, 902), fill=(21, 37, 23, 240), outline=(96, 130, 72), width=3)
    d.text((1100, 318), "РЕШЕНИЕ", font=font(22, "bold"), fill=ACCENT)
    d.text((1100, 354), "DomControl", font=font(64, "black"), fill=INK)
    items = [
        ("7 ролей", "житель, техник, диспетчер, бухгалтер, управляющий, руководитель, админ"),
        ("Общая база Neon", "единые данные для сайта, Android и Python-приложения"),
        ("Синхронизация", "SSE для веба, автообновление и ручное обновление в Python"),
        ("ИИ-помощник", "отвечает по реальным заявкам, счетам и инфраструктуре"),
    ]
    yy = 458
    for title_t, desc in items:
        d.ellipse((1102, yy + 9, 1122, yy + 29), fill=ACCENT)
        d.text((1142, yy), title_t, font=font(28, "bold"), fill=INK)
        draw_text(d, (1142, yy + 38), desc, font(21), MUTED, max_width=640, line_gap=5)
        yy += 104
    add_footer(slide)
    return slide


def slide3() -> Image.Image:
    slide = start_slide(3, "ОСНОВНОЕ ПРИЛОЖЕНИЕ", "Python + PySide6: знакомый интерфейс", "QtWebView + системный WebView2 · единый веб-интерфейс DomControl")
    d = ImageDraw.Draw(slide)
    panel(FIG / "python_manager_dashboard.png", (844, 268, 1838, 926), border=(64, 82, 114))
    features = [
        ("◈", "Интерфейс как раньше", "Тот же дизайн, что на сайте и в прежней версии"),
        ("◐", "Тёмная и светлая темы", "Мягкая шалфейная палитра и контрастный тёмный режим"),
        ("◷", "Системный WebView2", "Без тяжёлого Chromium — сборка около 49 МБ"),
        ("▤", "Python-оболочка", "Окно, настройки, сессия, горячие клавиши, загрузки"),
        ("⚙", "Сборка PyInstaller", "DomControl.exe и папка _internal в Windows ZIP"),
    ]
    yy = 280
    for icon, title_t, desc in features:
        d.rounded_rectangle((84, yy, 146, yy + 62), radius=16, fill=(25, 38, 32), outline=(66, 94, 54), width=2)
        tw = d.textlength(icon, font=font(30, "bold"))
        d.text((84 + (62 - tw) / 2, yy + 11), icon, font=font(30, "bold"), fill=ACCENT)
        d.text((168, yy + 2), title_t, font=font(29, "bold"), fill=INK)
        draw_text(d, (168, yy + 42), desc, font(21), MUTED, max_width=630, line_gap=4)
        yy += 124
    add_footer(slide)
    return slide


def slide4() -> Image.Image:
    slide = start_slide(4, "РОЛИ И МОДУЛИ", "Семь ролей — один рабочий контур", "Права настраиваются в интерфейсе и сохраняются в PostgreSQL")
    d = ImageDraw.Draw(slide)
    roles = [
        ("Житель", "заявки, счета, показания, чат, ИИ"),
        ("Техник", "задания, статусы, материалы, история"),
        ("Диспетчер", "все заявки, срочные, в работе, чат"),
        ("Бухгалтер", "начисления, оплаты, долги, отчёты"),
        ("Управляющий ЖК", "инфраструктура, жители, KPI"),
        ("Руководитель УК", "обзор, сотрудники, финансы, отчёты"),
        ("Суперадмин", "пользователи, права, аудит, настройки"),
    ]
    # left roles column
    y = 278
    for i, (r, desc) in enumerate(roles):
        fill = (24, 37, 28, 240) if i < 4 else (20, 27, 42, 235)
        outline = (82, 112, 62) if i < 4 else BORDER
        card(d, (84, y, 748, y + 74), fill=fill, outline=outline, radius=18)
        d.text((106, y + 19), r, font=font(24, "bold"), fill=INK if i >= 4 else ACCENT)
        d.text((374, y + 24), desc, font=font(18), fill=MUTED)
        y += 86
    panel(FIG / "python_permissions.png", (790, 276, 1838, 916), border=(64, 82, 114))
    add_footer(slide)
    return slide


def slide5() -> Image.Image:
    slide = start_slide(5, "АРХИТЕКТУРА И ДАННЫЕ", "Единая база Neon и синхронизация", "REST · JWT · SSE · 14 таблиц PostgreSQL")
    d = ImageDraw.Draw(slide)
    # custom architecture diagram (large fonts)
    # clients column
    clients = [
        ("Python + PySide6", "основное приложение", ACCENT, (24, 38, 24)),
        ("Веб-версия React", "PWA · RU / KZ", BLUE, (20, 29, 52)),
        ("Android · Java", "WebView · APK", ORANGE, (42, 32, 20)),
    ]
    cy = 292
    for title_t, desc, col, bg in clients:
        card(d, (84, cy, 470, cy + 132), fill=bg + (240,), outline=col, radius=22, width=3)
        d.text((110, cy + 24), title_t, font=font(29, "bold"), fill=INK)
        d.text((110, cy + 70), desc, font=font(22), fill=col)
        # arrow right
        d.line([(470, cy + 66), (590, cy + 66)], fill=col, width=4)
        d.polygon([(590, cy + 66), (574, cy + 55), (574, cy + 77)], fill=col)
        cy += 160
    # API box
    card(d, (600, 292, 1120, 760), fill=(18, 26, 44, 242), outline=(86, 110, 170), radius=26, width=3)
    d.text((632, 320), "Облачный API", font=font(36, "bold"), fill=INK)
    d.text((632, 370), "Neon Functions · Hono · TypeScript", font=font(22), fill=MUTED)
    api_items = ["Аутентификация: scrypt + JWT", "Bootstrap по роли и ЖК", "Заявки · счета · платежи", "Парковка · уборка · объявления", "Чат · уведомления · права", "POST /api/ai/chat", "GET /api/events (SSE)"]
    yy = 430
    for it in api_items:
        d.rounded_rectangle((632, yy + 8, 648, yy + 24), radius=4, fill=BLUE)
        d.text((664, yy), it, font=font(22, "semi"), fill=(220, 228, 244))
        yy += 44
    # arrows API -> DB and AI
    d.line([(1120, 430), (1230, 430)], fill=BLUE, width=4)
    d.polygon([(1230, 430), (1214, 419), (1214, 441)], fill=BLUE)
    d.line([(1120, 620), (1230, 620)], fill=ACCENT, width=4)
    d.polygon([(1230, 620), (1214, 609), (1214, 631)], fill=ACCENT)
    card(d, (1240, 336, 1838, 510), fill=(20, 29, 52, 242), outline=BLUE, radius=24, width=3)
    d.text((1268, 360), "Neon PostgreSQL", font=font(33, "bold"), fill=INK)
    d.text((1268, 408), "14 таблиц · JSONB · пул соединений", font=font(22), fill=MUTED)
    d.text((1268, 446), "общие данные для всех клиентов", font=font(22), fill=BLUE)
    card(d, (1240, 544, 1838, 760), fill=(22, 37, 24, 242), outline=(96, 130, 72), radius=24, width=3)
    d.text((1268, 568), "Groq API", font=font(33, "bold"), fill=INK)
    d.text((1268, 616), "Qwen 3.8 27B · контекст из bootstrap", font=font(22), fill=MUTED)
    d.text((1268, 654), "fallback: AI Gateway → OpenRouter → Gemini", font=font(20), fill=MUTED)
    d.text((1268, 692), "→ локальный ИИ-ассистент", font=font(22, "semi"), fill=ACCENT)
    # bottom sync strip
    card(d, (84, 800, 1838, 926), fill=(17, 24, 38, 235), outline=BORDER, radius=22)
    metrics = [("7", "ролей доступа"), ("14", "таблиц в Neon"), ("3", "клиента: Python, Web, Android"), ("SSE", "синхронизация данных")]
    mx = 118
    for val, lab in metrics:
        d.text((mx, 824), val, font=font(40, "black"), fill=ACCENT)
        d.text((mx + d.textlength(val, font=font(40, "black")) + 14, 842), lab, font=font(21), fill=MUTED)
        if val == "7":
            mx = 398
        elif val == "14":
            mx = 682
        elif val == "3":
            mx = 1132
        else:
            mx += 360
    add_footer(slide)
    return slide


def slide6() -> Image.Image:
    slide = start_slide(6, "ИСКУССТВЕННЫЙ ИНТЕЛЛЕКТ", "ИИ-помощник на реальных данных ЖК", "Контекст из Neon → Groq Qwen 3.8 27B → ответ пользователю")
    d = ImageDraw.Draw(slide)
    steps = [
        ("1", "Вопрос пользователя", "на русском или казахском языке"),
        ("2", "Сбор контекста", "заявки, счета, парковка, уборка, объявления, показания"),
        ("3", "Запрос к модели", "Groq API · Qwen 3.8 27B · таймаут 20 секунд"),
        ("4", "Ответ и источник", "«Ответ нейросети · Groq» или локальный ассистент"),
    ]
    yy = 284
    for num, title_t, desc in steps:
        card(d, (84, yy, 830, yy + 112), fill=(20, 29, 48, 238), outline=(58, 76, 108), radius=20)
        d.ellipse((106, yy + 26, 160, yy + 80), fill=(35, 55, 36), outline=ACCENT, width=2)
        tw = d.textlength(num, font=font(30, "bold"))
        d.text((133 - tw / 2, yy + 32), num, font=font(30, "bold"), fill=ACCENT)
        d.text((184, yy + 18), title_t, font=font(28, "bold"), fill=INK)
        draw_text(d, (184, yy + 58), desc, font(20), MUTED, max_width=610, line_gap=4)
        if num != "4":
            d.line([(133, yy + 112), (133, yy + 134)], fill=(96, 126, 72), width=3)
        yy += 136
    panel(FIG / "python_resident_ai.png", (886, 284, 1838, 880), border=(74, 100, 62))
    d.rounded_rectangle((886, 900, 1838, 962), radius=18, fill=(21, 36, 23), outline=(78, 110, 58), width=2)
    d.text((910, 918), "Пример ответа: «У вас 1 активная (открытая) заявка»", font=font(23, "semi"), fill=ACCENT)
    add_footer(slide)
    return slide


def slide7() -> Image.Image:
    slide = start_slide(7, "КРОССПЛАТФОРМЕННОСТЬ И ТЕСТЫ", "Три платформы и проверенное качество", "Сайт · Android APK · Windows (Python + PySide6)")
    d = ImageDraw.Draw(slide)
    # left light screenshot, right web download screenshot
    panel(FIG / "python_resident_light_dashboard.png", (84, 282, 956, 808), border=(96, 112, 92))
    panel(FIG / "web_download_modal.jpg", (1000, 282, 1838, 808), border=(86, 104, 148))
    # bottom metric cards
    stats = [
        ("7 ролей", "вход и разграничение доступа"),
        ("3 платформы", "сайт, Android, Windows"),
        ("8 сценариев", "тестирование с некорректными данными"),
        ("~49 МБ", "Windows ZIP · Python + PySide6"),
    ]
    x = 84
    for val, lab in stats:
        card(d, (x, 842, x + 415, 958), fill=(20, 28, 44, 238), outline=BORDER, radius=20)
        d.text((x + 24, 858), val, font=font(34, "bold"), fill=ACCENT)
        draw_text(d, (x + 24, 906), lab, font(19), MUTED, max_width=370, line_gap=2)
        x += 440
    add_footer(slide)
    return slide


def slide8() -> Image.Image:
    slide = start_slide(8, "РЕЗУЛЬТАТЫ", "DomControl готов к защите", "Работающая платформа, исходный код и итоговые материалы")
    d = ImageDraw.Draw(slide)
    results = [
        ("Python 3 + PySide6", "основное приложение: QtWebView/WebView2, единый дизайн, загрузки"),
        ("Neon PostgreSQL", "14 таблиц, общая база, REST API, JWT, SSE-синхронизация"),
        ("Groq Qwen 3.8 27B", "ИИ-помощник по данным ЖК + локальный резерв"),
        ("Три платформы", "веб-версия, Android APK, Windows-приложение"),
        ("Итоговые материалы", "отчёт .docx, видео, GitHub-репозиторий"),
    ]
    yy = 282
    for title_t, desc in results:
        d.rounded_rectangle((84, yy + 8, 100, yy + 24), radius=4, fill=ACCENT)
        d.text((122, yy), title_t, font=font(29, "bold"), fill=INK)
        draw_text(d, (122, yy + 42), desc, font(21), MUTED, max_width=760, line_gap=4)
        yy += 108
    # authors card
    card(d, (1010, 280, 1838, 700), fill=(21, 36, 24, 242), outline=(96, 130, 72), radius=26, width=3)
    d.text((1044, 310), "АВТОРЫ ПРОЕКТА", font=font(22, "bold"), fill=ACCENT)
    d.text((1044, 352), "Усик Евгений", font=font(40, "bold"), fill=INK)
    d.text((1044, 404), "Backend / Python-разработчик", font=font(24), fill=ACCENT)
    d.text((1044, 444), "API, база данных, Python + PySide6, ИИ, сборка", font=font(20), fill=MUTED)
    d.line([(1044, 488), (1804, 488)], fill=(255, 255, 255, 30), width=1)
    d.text((1044, 508), "Сексембаев Адиль", font=font(40, "bold"), fill=INK)
    d.text((1044, 560), "Frontend-разработчик", font=font(24), fill=ACCENT)
    d.text((1044, 600), "Веб-интерфейс, прототип, визуальные решения", font=font(20), fill=MUTED)
    d.text((1044, 648), "Группа ИС-24Б · Международный университет Астана", font=font(20), fill=MUTED)
    # links card
    card(d, (1010, 730, 1838, 926), fill=(18, 26, 44, 240), outline=(70, 88, 126), radius=24)
    d.text((1044, 752), "GitHub", font=font(21, "bold"), fill=ACCENT)
    d.text((1044, 784), "github.com/byegan228-hash/domcontrol", font=font(27, "bold"), fill=INK)
    d.text((1044, 830), "Сайт", font=font(21, "bold"), fill=ACCENT)
    d.text((1044, 860), "domcontrol-chi.vercel.app", font=font(27, "bold"), fill=INK)
    d.text((1440, 852), "Спасибо за внимание!", font=font(34, "bold"), fill=INK)
    add_footer(slide)
    return slide


# ─────────────────────────────────────────────────────────────────────
#  Текст озвучки
# ─────────────────────────────────────────────────────────────────────
VOICEOVERS = [
    "Привет! Это DomControl — платформа для управляющих компаний и жителей. Основное приложение написано на Python и PySide6. Данные хранятся в общей базе Neon, а ИИ-помощник работает через Groq. Проект сделали Усик Евгений и Сексембаев Адиль, группа ИС-24Б.",
    "В управляющих компаниях заявки, платежи, показания и объявления часто живут в разных таблицах и чатах. DomControl собирает всё в одном месте: семь ролей, общая база и синхронизация между сайтом, Android-приложением и настольным клиентом.",
    "Основное приложение — на Python и PySide6. Оно открывает единый интерфейс DomControl в системном WebView2, поэтому выглядит так же, как сайт и прежняя версия. Python отвечает за окно, настройки, сессию, скачивание квитанций и сборку. Внутри — вход для семи ролей, дашборды и переключение тёмной и светлой темы.",
    "Житель создаёт заявки, передаёт показания и оплачивает счета. Диспетчер распределяет обращения, техник отмечает статусы, бухгалтер ведёт начисления, а управляющий следит за парковкой, уборкой и объявлениями. Права ролей настраиваются в матрице и сохраняются в базе данных.",
    "Все клиенты работают через один API на Neon Functions. Данные лежат в четырнадцати таблицах Neon PostgreSQL. Веб-интерфейс получает обновления через Server-Sent Events, поэтому изменения сразу видны на сайте, в Android-приложении и в настольном клиенте на Python.",
    "ИИ-помощник отвечает по реальным данным: заявкам, счетам, парковке, уборке и объявлениям. Сервер собирает контекст из базы, отправляет его модели Qwen через Groq и возвращает ответ. Если сервис недоступен, подключается локальный ассистент. Например, на вопрос об открытых заявках помощник отвечает: у вас одна активная заявка.",
    "Проект собран для трёх платформ: сайт с русским и казахским языками, Android-приложение и Windows-клиент на Python и PySide6. Установочные файлы можно скачать прямо с сайта. Тесты подтвердили вход всех ролей, разграничение доступа, работу заявок, платежей, прав и ИИ-помощника.",
    "Что в итоге? Работающая платформа, открытый код на GitHub, отчёт и это видео. Мой вклад — серверная логика, база данных, интеграция ИИ, основное приложение на Python и PySide6, сборка и тестирование. Спасибо за внимание!",
]


def split_sentences(text: str, limit: int = 220) -> list[str]:
    """Разбивает текст сцены на смысловые фрагменты до ~220 символов (стабильная работа Edge TTS)."""
    sentences = [part.strip() for part in re.split(r"(?<=[.!?])\s+", text.strip()) if part.strip()]
    chunks: list[str] = []
    current = ""
    for sentence in sentences:
        if current and len(current) + 1 + len(sentence) > limit:
            chunks.append(current)
            current = sentence
        else:
            current = (current + " " + sentence).strip()
    if current:
        chunks.append(current)
    return chunks


def synth(text: str, out_wav: Path) -> None:
    """Естественная нейросетевая озвучка Edge TTS (ru-RU-SvetlanaNeural), фрагментами с повторами."""
    chunks_dir = out_wav.parent / (out_wav.stem + "_chunks")
    chunks_dir.mkdir(parents=True, exist_ok=True)
    chunks = split_sentences(text, limit=220)
    wav_parts: list[Path] = []
    for ci, chunk in enumerate(chunks):
        text_file = chunks_dir / f"part{ci}.txt"
        mp3 = chunks_dir / f"part{ci}.mp3"
        part_wav = chunks_dir / f"part{ci}.wav"
        text_file.write_text(chunk, encoding="utf-8")
        if not part_wav.exists() or part_wav.stat().st_size < 2000:
            ok = False
            result = None
            if mp3.exists() and mp3.stat().st_size > 2000:
                ok = True
            else:
                for attempt in range(1, 26):
                    if mp3.exists():
                        try:
                            mp3.unlink()
                        except OSError:
                            pass
                    result = subprocess.run(
                        [sys.executable, "-m", "edge_tts", "-f", str(text_file), "-v", VOICE, f"--rate={RATE}", "--write-media", str(mp3)],
                        capture_output=True,
                        text=True,
                        encoding="utf-8",
                        errors="replace",
                        timeout=90,
                    )
                    if result.returncode == 0 and mp3.exists() and mp3.stat().st_size > 2000:
                        ok = True
                        break
                    print(f"    chunk {ci + 1}/{len(chunks)} attempt {attempt} failed, retry...", flush=True)
                    time.sleep(2 if attempt % 3 else 5)
            if not ok:
                raise RuntimeError(f"TTS failed for chunk {ci}: {(result.stderr if result else '')[-300:]}")
            run([FFMPEG, "-y", "-i", str(mp3), "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", str(part_wav)])
        wav_parts.append(part_wav)
    # Склейка фрагментов с короткими паузами 0.24 с
    with wave.open(str(wav_parts[0]), "rb") as first:
        params = first.getparams()
    pause_frames = int(params.framerate * 0.24)
    silence = b"\x00" * (pause_frames * params.sampwidth * params.nchannels)
    with wave.open(str(out_wav), "wb") as out:
        out.setparams(params)
        for idx, part in enumerate(wav_parts):
            with wave.open(str(part), "rb") as src:
                out.writeframes(src.readframes(src.getnframes()))
            if idx < len(wav_parts) - 1:
                out.writeframes(silence)


def run(cmd: list[str]) -> None:
    res = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if res.returncode != 0:
        print("CMD FAILED:", " ".join(cmd)[:300])
        print(res.stderr[-1500:])
        raise SystemExit(1)


def wav_duration(path: Path) -> float:
    with wave.open(str(path), "rb") as w:
        return w.getnframes() / w.getframerate()


def main() -> None:
    WORK.mkdir(parents=True, exist_ok=True)
    slides_dir = WORK / "slides"
    audio_dir = WORK / "audio"
    seg_dir = WORK / "segments"
    for d in (slides_dir, audio_dir, seg_dir):
        d.mkdir(parents=True, exist_ok=True)
    slide_funcs = [slide1, slide2, slide3, slide4, slide5, slide6, slide7, slide8]
    slides = []
    for i, fn in enumerate(slide_funcs, start=1):
        img = fn()
        out = slides_dir / f"slide{i}.png"
        img.convert("RGB").save(out)
        slides.append(out)
    print("slides done:", len(slides))
    script_lines = [""]
    total = 0.0
    concat_lines = []
    for i, text in enumerate(VOICEOVERS, start=1):
        wav = audio_dir / f"voice{i}.wav"
        if not wav.exists() or wav.stat().st_size < 10000:
            print(f"TTS scene {i}...", flush=True)
            synth(text, wav)
        raw_dur = wav_duration(wav)
        dur = raw_dur / TEMPO
        seg_dur = dur + 0.7
        total += seg_dur
        seg = seg_dir / f"scene{i}.mp4"
        fade_out = max(0.4, seg_dur - 0.5)
        run([
            FFMPEG, "-y", "-loop", "1", "-i", str(slides[i - 1]), "-i", str(wav),
            "-t", f"{seg_dur:.3f}",
            "-vf", f"scale=1920:1080,format=yuv420p,fade=t=in:st=0:d=0.35,fade=t=out:st={fade_out:.3f}:d=0.45",
            "-af", f"atempo={TEMPO},adelay=300|300,apad=pad_dur=0.7",
            "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-r", "25",
            "-c:a", "aac", "-b:a", "160k", "-shortest", str(seg),
        ])
        concat_lines.append(f"file '{seg.as_posix()}'")
        script_lines.append(f"## Сцена {i} ({seg_dur:.1f} с)\n\n**Текст:** {text}\n")
        print(f"scene {i}: voice {dur:.1f}s -> {seg_dur:.1f}s")
    concat_file = WORK / "concat.txt"
    concat_file.write_text("\n".join(concat_lines), encoding="utf-8")
    silent = WORK / "video_silent.mp4"
    run([FFMPEG, "-y", "-f", "concat", "-safe", "0", "-i", str(concat_file), "-c", "copy", str(silent)])
    # optional music bed
    music = PROJECT / "docs" / "video" / "music_bed.wav"
    final_tmp = WORK / "final.mp4"
    if music.exists():
        run([
            FFMPEG, "-y", "-i", str(silent), "-stream_loop", "-1", "-i", str(music),
            "-filter_complex", "[1:a]volume=0.07,atrim=0:%.3f[m];[0:a][m]amix=inputs=2:duration=first:dropout_transition=2[a]" % total,
            "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k",
            "-movflags", "+faststart", str(final_tmp),
        ])
    else:
        shutil.copy(silent, final_tmp)
    out = OUT_DIR / "DomControl_IT_project_video.mp4"
    shutil.copy(final_tmp, out)
    script_lines.insert(0, f"# Сценарий итогового видеоролика DomControl\n\nПродолжительность: ~{int(total // 60)}:{int(total % 60):02d}\n")
    (OUT_DIR / "video_script.md").write_text("\n".join(script_lines), encoding="utf-8")
    print("FINAL:", out, round(out.stat().st_size / 1024 / 1024, 2), "MB", "duration", round(total, 1), "s")


if __name__ == "__main__":
    main()
