"""Генерация схем и диаграмм для итогового отчёта DomControl (PIL)."""
from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

OUT = Path(r"C:\Users\byega\Downloads\Telegram Desktop\DomControl-PWA\DomControl\docs\final-report-assets\figures")
OUT.mkdir(parents=True, exist_ok=True)

FONT_REG = r"C:\Windows\Fonts\segoeui.ttf"
FONT_BOLD = r"C:\Windows\Fonts\segoeuib.ttf"
FONT_SEMI = r"C:\Windows\Fonts\seguisb.ttf"

INK = (22, 28, 38)
MUTED = (85, 96, 112)
ACCENT = (147, 181, 106)
ACCENT_DARK = (78, 112, 48)
ACCENT_SOFT = (231, 241, 221)
BLUE = (66, 99, 199)
BLUE_SOFT = (232, 238, 252)
ORANGE = (183, 116, 27)
ORANGE_SOFT = (253, 242, 224)
RED = (185, 28, 28)
RED_SOFT = (253, 232, 232)
GREEN = (20, 134, 98)
GREEN_SOFT = (225, 245, 236)
GRAY_SOFT = (244, 246, 249)
BORDER = (190, 199, 210)
WHITE = (255, 255, 255)


def font(size: int, bold: bool = False, semi: bool = False) -> ImageFont.FreeTypeFont:
    if bold:
        path = FONT_BOLD
    elif semi:
        path = FONT_SEMI
    else:
        path = FONT_REG
    return ImageFont.truetype(path, size)


def wrap_text(draw: ImageDraw.ImageDraw, text: str, fnt: ImageFont.FreeTypeFont, max_width: int) -> list[str]:
    lines: list[str] = []
    for raw in text.split("\n"):
        words = raw.split()
        if not words:
            lines.append("")
            continue
        current = words[0]
        for word in words[1:]:
            trial = current + " " + word
            if draw.textlength(trial, font=fnt) <= max_width:
                current = trial
            else:
                lines.append(current)
                current = word
        lines.append(current)
    return lines


def draw_text_block(
    draw: ImageDraw.ImageDraw,
    box: tuple[int, int, int, int],
    text: str,
    fnt: ImageFont.FreeTypeFont,
    fill=INK,
    align: str = "center",
    valign: str = "middle",
    padding: int = 14,
    line_gap: int = 4,
) -> tuple[int, int]:
    x0, y0, x1, y1 = box
    max_w = max(10, x1 - x0 - padding * 2)
    lines = wrap_text(draw, text, fnt, max_w)
    heights = []
    for ln in lines:
        bbox = draw.textbbox((0, 0), ln or "Ag", font=fnt)
        heights.append(bbox[3] - bbox[1])
    total_h = sum(heights) + max(0, len(lines) - 1) * line_gap
    if valign == "middle":
        y = y0 + (y1 - y0 - total_h) / 2
    elif valign == "top":
        y = y0 + padding
    else:
        y = y1 - padding - total_h
    for ln, h in zip(lines, heights):
        w = draw.textlength(ln, font=fnt)
        if align == "center":
            x = x0 + (x1 - x0 - w) / 2
        elif align == "left":
            x = x0 + padding
        else:
            x = x1 - padding - w
        if ln:
            draw.text((x, y), ln, font=fnt, fill=fill)
        y += h + line_gap
    return int(total_h), len(lines)


def box(
    draw: ImageDraw.ImageDraw,
    rect: tuple[int, int, int, int],
    title: str | None = None,
    lines: list[str] | str | None = None,
    fill=WHITE,
    outline=BORDER,
    title_fill=INK,
    body_fill=MUTED,
    title_size: int = 28,
    body_size: int = 23,
    radius: int = 20,
    width: int = 3,
    title_bg: tuple[int, int, int] | None = None,
    header_h: int = 56,
    body_align: str = "center",
    shadow: bool = False,
) -> None:
    if shadow:
        draw.rounded_rectangle((rect[0] + 5, rect[1] + 7, rect[2] + 5, rect[3] + 7), radius=radius, fill=(232, 236, 241))
    draw.rounded_rectangle(rect, radius=radius, fill=fill, outline=outline, width=width)
    if title:
        if title_bg:
            draw.rounded_rectangle((rect[0] + 2, rect[1] + 2, rect[2] - 2, rect[1] + header_h), radius=radius - 2, fill=title_bg)
            draw.rectangle((rect[0] + 2, rect[1] + header_h - radius, rect[2] - 2, rect[1] + header_h), fill=title_bg)
        draw_text_block(draw, (rect[0], rect[1] + 2, rect[2], rect[1] + header_h), title, font(title_size, bold=True), title_fill, padding=10)
    body_top = rect[1] + (header_h if title else 0)
    if lines:
        if isinstance(lines, str):
            lines = [lines]
        # auto body size by number of lines
        avail_h = rect[3] - body_top
        size = body_size
        while size > 17:
            f = font(size)
            total = 0
            for ln in lines:
                total += len(wrap_text(draw, ln, f, max(10, rect[2] - rect[0] - 28))) * (size + 5)
            if total <= avail_h - 16:
                break
            size -= 1
        body = "\n".join(lines)
        draw_text_block(
            draw,
            (rect[0], body_top, rect[2], rect[3]),
            body,
            font(size),
            body_fill,
            align=body_align,
            padding=12,
        )


def arrow(
    draw: ImageDraw.ImageDraw,
    start: tuple[int, int],
    end: tuple[int, int],
    color=INK,
    width: int = 4,
    head: int = 16,
    dashed: bool = False,
    label: str | None = None,
    label_font_size: int = 20,
    label_offset: tuple[int, int] = (0, 0),
    both: bool = False,
) -> None:
    x1, y1 = start
    x2, y2 = end
    if dashed:
        total = math.hypot(x2 - x1, y2 - y1)
        if total == 0:
            return
        dash, gap = 14, 10
        pos = 0.0
        while pos < total:
            t0 = pos / total
            t1 = min(1.0, (pos + dash) / total)
            draw.line(
                [(x1 + (x2 - x1) * t0, y1 + (y2 - y1) * t0), (x1 + (x2 - x1) * t1, y1 + (y2 - y1) * t1)],
                fill=color,
                width=width,
            )
            pos += dash + gap
    else:
        draw.line([start, end], fill=color, width=width)
    angle = math.atan2(y2 - y1, x2 - x1)
    def head_at(px, py, ang):
        p1 = (px - head * math.cos(ang - math.pi / 7), py - head * math.sin(ang - math.pi / 7))
        p2 = (px - head * math.cos(ang + math.pi / 7), py - head * math.sin(ang + math.pi / 7))
        draw.polygon([(px, py), p1, p2], fill=color)
    head_at(x2, y2, angle)
    if both:
        head_at(x1, y1, angle + math.pi)
    if label:
        lf = font(label_font_size, semi=True)
        tw = draw.textlength(label, font=lf)
        mx = (x1 + x2) / 2 + label_offset[0]
        my = (y1 + y2) / 2 + label_offset[1]
        pad = 5
        draw.rounded_rectangle((mx - tw / 2 - pad, my - 14, mx + tw / 2 + pad, my + 16), radius=7, fill=WHITE)
        draw.text((mx - tw / 2, my - 13), label, font=lf, fill=MUTED)


def title(draw: ImageDraw.ImageDraw, text: str, width: int, y: int = 24, size: int = 36) -> None:
    fnt = font(size, bold=True)
    tw = draw.textlength(text, font=fnt)
    draw.text(((width - tw) / 2, y), text, font=fnt, fill=INK)


def stick_actor(draw: ImageDraw.ImageDraw, x: int, y: int, name: str, color=INK, scale: float = 1.0) -> None:
    r = int(17 * scale)
    draw.ellipse((x - r, y - 65 * scale, x + r, y - 65 * scale + 2 * r), outline=color, width=4, fill=WHITE)
    body_top = y - 31 * scale
    draw.line([(x, body_top), (x, y + 10 * scale)], fill=color, width=4)
    draw.line([(x - 26 * scale, y - 12 * scale), (x + 26 * scale, y - 12 * scale)], fill=color, width=4)
    draw.line([(x, y + 10 * scale), (x - 20 * scale, y + 42 * scale)], fill=color, width=4)
    draw.line([(x, y + 10 * scale), (x + 20 * scale, y + 42 * scale)], fill=color, width=4)
    fnt = font(22, semi=True)
    lines = name.split("\n")
    ty = y + 52 * scale
    for ln in lines:
        w = draw.textlength(ln, font=fnt)
        draw.text((x - w / 2, ty), ln, font=fnt, fill=INK)
        ty += 27


# ─────────────────────────────────────────────────────────────────────
#  Figure 1.1 — Обобщённая клиент-серверная схема
# ─────────────────────────────────────────────────────────────────────
def fig_1_1() -> None:
    W, H = 1900, 1000
    im = Image.new("RGB", (W, H), WHITE)
    d = ImageDraw.Draw(im)
    title(d, "Клиент-серверное взаимодействие платформы DomControl", W, 24, 38)

    # column labels
    for cx, text in [(310, "КЛИЕНТСКИЙ УРОВЕНЬ"), (950, "СЕРВЕРНЫЙ УРОВЕНЬ"), (1585, "ДАННЫЕ И ИИ-СЕРВИСЫ")]:
        f = font(22, bold=True)
        w = d.textlength(text, font=f)
        d.text((cx - w / 2, 100), text, font=f, fill=ACCENT_DARK)

    box(d, (60, 160, 560, 330), "Python + PySide6\n(основное приложение)", "Окна, формы, навигация, темы, QThread", fill=ACCENT_SOFT, outline=ACCENT, title_fill=INK, header_h=90, title_size=27)
    box(d, (60, 390, 560, 550), "Веб-приложение React + PWA", "Браузер, мобильный интерфейс, Service Worker", fill=BLUE_SOFT, outline=BLUE, header_h=76, title_size=25)
    box(d, (60, 610, 560, 770), "Android-приложение (Java)", "WebView, ReceiptBridge, APK", fill=ORANGE_SOFT, outline=ORANGE, header_h=76, title_size=25)
    box(d, (60, 830, 560, 940), "Vercel CDN", "Сайт, APK и ZIP для скачивания", fill=GRAY_SOFT, header_h=44, title_size=21, body_size=20)
    arrow(d, (560, 275), (660, 360), ACCENT_DARK, 4, label="HTTPS · JWT", label_font_size=17, label_offset=(0, -42))
    arrow(d, (560, 470), (660, 450), BLUE, 4)
    arrow(d, (560, 690), (660, 540), ORANGE, 4)

    box(d, (660, 180, 1240, 800), fill=GRAY_SOFT, outline=INK, header_h=64, title_bg=(34, 43, 58), title_fill=WHITE, title="Облачный API DomControl\nNeon Functions · Hono · TypeScript", title_size=25)
    services = [
        ("Аутентификация\nJWT HMAC + scrypt", 690, 280, 1170, 365, ACCENT_SOFT, ACCENT),
        ("REST-эндпоинты\n/api/requests, /bills, /meters…", 690, 385, 925, 490, WHITE, BORDER),
        ("Права ролей\nrole_permissions", 940, 385, 1170, 490, WHITE, BORDER),
        ("SSE /api/events\nверсия состояния md5", 690, 510, 925, 615, WHITE, BORDER),
        ("ИИ-эндпоинт\nPOST /api/ai/chat", 940, 510, 1170, 615, ACCENT_SOFT, ACCENT),
        ("Bootstrap и синхронизация\nданных для 7 ролей", 690, 635, 1170, 770, WHITE, BORDER),
    ]
    for text, x0, y0, x1, y1, fill, outline in services:
        box(d, (x0, y0, x1, y1), lines=text, fill=fill, outline=outline, body_fill=INK, body_size=21, radius=14, width=2)

    arrow(d, (1240, 430), (1370, 360), INK, 4, label="SQL", label_font_size=18, label_offset=(-20, -40))
    box(d, (1370, 170, 1820, 500), "Neon PostgreSQL", ["14 таблиц: users, requests, bills, payments,", "meters, parking_spaces, cleaning_tasks,", "announcements, notifications, conversations,", "messages, feedback, role_permissions, app_meta"], fill=BLUE_SOFT, outline=BLUE, title_bg=BLUE, title_fill=WHITE, title_size=28, body_size=20, header_h=56)
    arrow(d, (1240, 650), (1370, 660), ACCENT_DARK, 4, label="HTTPS · Groq", label_font_size=17, label_offset=(0, -38))
    box(d, (1370, 570, 1820, 760), "Groq API · Qwen 3.8 27B", "Ключ хранится только на сервере. Ответ нейросети\nс контекстом данных ЖК; при ошибке — локальный ИИ-ассистент", fill=ACCENT_SOFT, outline=ACCENT, title_bg=ACCENT_DARK, title_fill=WHITE, title_size=26, body_size=19, header_h=56)
    box(d, (1370, 800, 1820, 940), "Резервный локальный ассистент", "Правила + данные bootstrap: заявки, счета,\nпарковка, уборка, объявления, показания", fill=GRAY_SOFT, outline=MUTED, title_size=23, body_size=19, header_h=46)

    f = font(20, semi=True)
    d.text((75, 962), "Единая база данных обеспечивает синхронизацию сайта, Android-версии и основного приложения на Python + PySide6", font=f, fill=MUTED)
    im.save(OUT / "fig_1_1_concept.png")


# ─────────────────────────────────────────────────────────────────────
#  Figure 1.2 — Поток обработки запроса ИИ
# ─────────────────────────────────────────────────────────────────────
def fig_1_2() -> None:
    W, H = 1900, 1030
    im = Image.new("RGB", (W, H), WHITE)
    d = ImageDraw.Draw(im)
    title(d, "Схема обработки запроса ИИ-помощника", W, 24, 38)
    steps = [
        ("Вопрос\nпользователя", "Текст на русском или казахском,\nистория диалога (до 8 реплик)", BLUE_SOFT, BLUE),
        ("Сбор контекста", "bootstrap(user): заявки, счета, парковка,\nуборка, объявления, показания, чат", ACCENT_SOFT, ACCENT),
        ("Формирование\nпромпта", "Системная роль + данные + история\n+ сообщение; temperature 0.3", ORANGE_SOFT, ORANGE),
        ("Каскад\nLLM-провайдеров", "Neon AI Gateway → Groq → OpenRouter →\nGemini; таймаут 20 с на провайдера", ACCENT_SOFT, ACCENT_DARK),
    ]
    xs = [(40, 400), (440, 800), (840, 1200), (1280, 1840)]
    for i, ((x0, x1), (head, body, fill, outline)) in enumerate(zip(xs, steps)):
        box(d, (x0, 150, x1, 390), head, body, fill=fill, outline=outline, title_bg=outline, title_fill=WHITE, title_size=25, body_size=20, header_h=78)
        if i < 3:
            arrow(d, (x1, 270), (xs[i + 1][0], 270), INK, 4)

    # providers list directly below cascade
    box(d, (1280, 450, 1840, 700), "Провайдеры (по приоритету)", [
        "1. Neon AI Gateway · gpt-5-mini",
        "2. Groq · qwen/qwen3.8-27b",
        "3. OpenRouter · :free",
        "4. Google Gemini · 2.5-flash",
    ], fill=GRAY_SOFT, outline=BORDER, title_size=23, body_size=21, header_h=50, body_align="left")
    arrow(d, (1560, 390), (1560, 450), ACCENT_DARK, 4)

    # success path -> check
    box(d, (790, 470, 1200, 650), "Проверка ответа", "непустой текст; source = gateway,\nmodel = имя модели", fill=GREEN_SOFT, outline=GREEN, title_bg=GREEN, title_fill=WHITE, title_size=25, body_size=21, header_h=52)
    arrow(d, (1280, 560), (1200, 560), GREEN, 4)
    d.text((1212, 520), "успех", font=font(17, semi=True), fill=GREEN)

    # failure -> local assistant
    box(d, (1280, 760, 1840, 930), "Локальный ИИ-ассистент", "если все провайдеры недоступны:\nправила + данные bootstrap, source = local", fill=GRAY_SOFT, outline=MUTED, title_size=24, body_size=20, header_h=52)
    arrow(d, (1560, 700), (1560, 760), MUTED, 4, dashed=True)
    d.text((1572, 710), "ошибка / нет ключей", font=font(16, semi=True), fill=MUTED)

    # answer
    box(d, (790, 760, 1200, 930), "Ответ пользователю", "Текст ответа, подпись источника\n(«Ответ нейросети · Groq» / «Локальный ассистент»)", fill=ACCENT_SOFT, outline=ACCENT, title_size=24, body_size=20, header_h=52)
    arrow(d, (995, 650), (995, 760), GREEN, 4)
    d.text((1006, 682), "ответ", font=font(17, semi=True), fill=GREEN)
    arrow(d, (1280, 845), (1200, 845), MUTED, 4)

    f = font(20, semi=True)
    d.text((55, 965), "Ключи провайдеров хранятся только в переменных окружения сервера и не передаются в клиентские приложения", font=f, fill=MUTED)
    im.save(OUT / "fig_1_2_ai_flow.png")


# ─────────────────────────────────────────────────────────────────────
#  Figure 2.1 — Архитектура программного продукта
# ─────────────────────────────────────────────────────────────────────
def fig_2_1() -> None:
    W, H = 2000, 1320
    im = Image.new("RGB", (W, H), WHITE)
    d = ImageDraw.Draw(im)
    title(d, "Архитектура программного продукта DomControl", W, 22, 38)

    # clients
    box(d, (40, 95, 740, 440), "Основное приложение · Python 3 + PySide6", [
        "main.py — вход, главное окно, 7 ролевых навигаций, темы, QThread",
        "pages.py — 15 экранов: дашборд, заявки, финансы, парковка, уборка,",
        "объявления, чат, пользователи, права, отчёты, ИИ-помощник",
        "api.py — HTTP-клиент (urllib); theme.py — QSS; widgets.py — UI-компоненты",
    ], fill=ACCENT_SOFT, outline=ACCENT, title_bg=ACCENT_DARK, title_fill=WHITE, title_size=25, body_size=19, header_h=50, body_align="left")
    box(d, (790, 95, 1260, 440), "Веб-версия · React 19 + TypeScript", [
        "Vite · PWA · Service Worker",
        "7 ролевых кабинетов, мобильный интерфейс жителя",
        "RU / KZ локализация, тёмная и светлая темы",
        "Деплой: Vercel (CDN, HTTPS)",
    ], fill=BLUE_SOFT, outline=BLUE, title_bg=BLUE, title_fill=WHITE, title_size=25, body_size=20, header_h=50, body_align="left")
    box(d, (1310, 95, 1960, 440), "Android · Java + WebView", [
        "MainActivity — WebView, отключённый кэш",
        "ReceiptBridge — сохранение квитанций",
        "Сборка Gradle: DomControl-Android.apk",
        "Дополнительный клиент к тому же API",
    ], fill=ORANGE_SOFT, outline=ORANGE, title_bg=ORANGE, title_fill=WHITE, title_size=25, body_size=20, header_h=50, body_align="left")

    arrow(d, (390, 440), (390, 540), ACCENT_DARK, 5, label="HTTPS · REST / JSON · JWT", label_font_size=21, label_offset=(0, -42))
    arrow(d, (1025, 440), (1025, 540), BLUE, 5, label="REST + SSE /api/events", label_font_size=21, label_offset=(0, -42))
    arrow(d, (1630, 440), (1630, 540), ORANGE, 5, label="REST · JWT", label_font_size=21, label_offset=(0, -42))

    # API layer
    box(d, (40, 545, 1960, 850), "Облачный API · Neon Functions (TypeScript, Hono)", fill=GRAY_SOFT, outline=INK, title_bg=(34, 43, 58), title_fill=WHITE, title_size=27, header_h=54)
    api_modules = [
        ("Авторизация\n/api/auth/*\nscrypt + JWT HMAC", 70, 620, 350, 825, ACCENT_SOFT, ACCENT),
        ("Bootstrap\n/api/bootstrap\nданные по роли и ЖК", 370, 620, 650, 825, WHITE, BORDER),
        ("Заявки\nPOST/PATCH\n/api/requests", 670, 620, 930, 825, WHITE, BORDER),
        ("Финансы и услуги\nbills, payments,\nmeters", 950, 620, 1230, 825, WHITE, BORDER),
        ("Инфраструктура\nparking, cleaning,\nannouncements", 1250, 620, 1560, 825, WHITE, BORDER),
        ("Коммуникации\nmessages, chat,\nnotifications", 1580, 620, 1930, 825, WHITE, BORDER),
    ]
    for text, x0, y0, x1, y1, fill, outline in api_modules:
        box(d, (x0, y0, x1, y1), lines=text, fill=fill, outline=outline, body_fill=INK, body_size=19, radius=12, width=2)
    # small AI strip as a text line above modules
    strip_text = "ИИ-эндпоинт /api/ai/chat · version() для SSE · permissions · users/:id/role · /api/residents"
    f_strip = font(19, semi=True)
    d.text(((2000 - d.textlength(strip_text, font=f_strip)) / 2, 597), strip_text, font=f_strip, fill=ACCENT_DARK)

    arrow(d, (650, 850), (650, 935), INK, 5, label="SQL (пул соединений)", label_font_size=21, label_offset=(0, 0))
    arrow(d, (1320, 850), (1320, 935), ACCENT_DARK, 5, label="HTTPS · Groq API", label_font_size=21, label_offset=(0, 0))

    box(d, (40, 940, 1010, 1260), "Neon PostgreSQL · общая база данных (14 таблиц)", [
        "Доступ: users, role_permissions | Обращения: requests",
        "Финансы: bills, payments | Учёт: meters, parking_spaces, cleaning_tasks",
        "Коммуникации: announcements, notifications, conversations, messages, feedback",
        "Служебные: app_meta | JSONB: услуги счетов, история заявок, комментарии, фото",
    ], fill=BLUE_SOFT, outline=BLUE, title_bg=BLUE, title_fill=WHITE, title_size=24, body_size=20, header_h=52, body_align="left")
    box(d, (1070, 940, 1960, 1260), "ИИ-подсистема", [
        "Провайдеры: Neon AI Gateway → Groq (qwen/qwen3.8-27b) →",
        "OpenRouter (:free) → Google Gemini → локальный ассистент",
        "Контекст: данные bootstrap пользователя; ключи только на сервере",
        "Ответ: { reply, source: gateway | local, model }",
    ], fill=ACCENT_SOFT, outline=ACCENT, title_bg=ACCENT_DARK, title_fill=WHITE, title_size=25, body_size=20, header_h=52, body_align="left")

    f = font(19, semi=True)
    d.text((50, 1280), "Синхронизация: SSE для веб-версии, автоматическое обновление дашборда и ручное обновление в Python-приложении, опрос сообщений", font=f, fill=MUTED)
    im.save(OUT / "fig_2_1_architecture.png")


# ─────────────────────────────────────────────────────────────────────
#  Figure 2.2 — Use Case
# ─────────────────────────────────────────────────────────────────────
def fig_2_2() -> None:
    W, H = 1900, 1200
    im = Image.new("RGB", (W, H), WHITE)
    d = ImageDraw.Draw(im)
    title(d, "Диаграмма вариантов использования (Use Case)", W, 22, 38)
    sys_rect = (500, 90, 1400, 1130)
    d.rounded_rectangle(sys_rect, radius=28, fill=(249, 251, 253), outline=INK, width=4)
    f_sys = font(26, bold=True)
    sw = d.textlength("DomControl", font=f_sys)
    d.text(((W - sw) / 2, 108), "DomControl", font=f_sys, fill=INK)

    # actors
    actors_left = [
        (150, 260, "Житель", (20, 134, 98)),
        (150, 570, "Техник", (183, 116, 27)),
        (150, 880, "Диспетчер", (66, 99, 199)),
    ]
    actors_right = [
        (1750, 190, "Бухгалтер", (66, 99, 199)),
        (1750, 440, "Управляющий\nЖК", (20, 134, 98)),
        (1750, 690, "Руководитель\nУК", (110, 80, 160)),
        (1750, 940, "Суперадмин", (34, 43, 58)),
    ]
    for ax, ay, name, col in actors_left + actors_right:
        stick_actor(d, ax, ay, name, col, 1.2)

    cases = [
        ("UC-01", "Войти в систему / зарегистрироваться", 170, (160, 48, 92)),
        ("UC-02", "Создать заявку и следить за статусом", 280, (20, 134, 98)),
        ("UC-03", "Обработать заявку: статус, исполнитель, история", 390, (66, 99, 199)),
        ("UC-04", "Оплатить счёт и скачать квитанцию", 500, (20, 134, 98)),
        ("UC-05", "Передать показания счётчиков", 610, (20, 134, 98)),
        ("UC-06", "Вести начисления, оплаты и задолженности", 720, (66, 99, 199)),
        ("UC-07", "Управлять парковкой и заданиями уборки", 830, (20, 134, 98)),
        ("UC-08", "Опубликовать объявление и уведомления", 940, (20, 134, 98)),
        ("UC-09", "Общаться в общем чате и личных диалогах", 1030, (160, 48, 92)),
    ]
    # add AI use case separately at bottom
    case_boxes: dict[str, tuple[int, int, int, int]] = {}
    for code, text, cy, col in cases:
        rect = (565, cy, 1335, cy + 74)
        case_boxes[code] = rect
        d.rounded_rectangle(rect, radius=37, fill=WHITE, outline=col, width=3)
        f = font(22, semi=True)
        label = f"{code}  {text}"
        tw = d.textlength(label, font=f)
        if tw > 720:
            f = font(20, semi=True); tw = d.textlength(label, font=f)
        d.text((565 + (770 - tw) / 2, cy + 25), label, font=f, fill=INK)
    # AI use case and admin use case squeezed as chips? place below system? extend system height to 1210
    d.rounded_rectangle(sys_rect, radius=28, outline=INK, width=4)
    extra = [
        ("UC-10", "Настроить роли, права и пользователей", 565, 1120, 1335, 1170, (34, 43, 58)),
        ("UC-11", "Задать вопрос ИИ-помощнику", 565, 1108, 1335, 1158, (78, 112, 48)),
    ]
    # We'll make two lines at bottom inside a taller system rectangle workaround: redraw bottom zone
    # Actually H=1200; use two boxes at 980-1045 and 1050-1115 shifting UC-09 up.
    # Simpler: redraw canvas area from 960 down by recreating? Instead define cases differently below.

    im.save(OUT / "_tmp_usecase.png")


# The usecase above got crowded; implement a cleaner two-column version.
def fig_2_2_clean() -> None:
    W, H = 1950, 1200
    im = Image.new("RGB", (W, H), WHITE)
    d = ImageDraw.Draw(im)
    title(d, "Диаграмма вариантов использования (Use Case)", W, 22, 38)
    sys_rect = (555, 85, 1395, 995)
    d.rounded_rectangle(sys_rect, radius=28, fill=(249, 251, 253), outline=INK, width=4)
    f_sys = font(27, bold=True)
    sw = d.textlength("DomControl", font=f_sys)
    d.text(((W - sw) / 2, 98), "DomControl", font=f_sys, fill=INK)

    # actors
    left_actors = {
        "resident": (150, 330, "Житель", (20, 134, 98)),
        "tech": (150, 760, "Техник", (183, 116, 27)),
        "dispatcher": (150, 970, "Диспетчер", (66, 99, 199)),
    }
    right_actors = {
        "accountant": (1800, 230, "Бухгалтер", (66, 99, 199)),
        "manager": (1800, 410, "Управляющий\nЖК", (20, 134, 98)),
        "director": (1800, 650, "Руководитель\nУК", (110, 80, 160)),
        "admin": (1800, 850, "Суперадмин", (34, 43, 58)),
    }
    for _key, (ax, ay, name, col) in {**left_actors, **right_actors}.items():
        stick_actor(d, ax, ay, name, col, 1.1)

    # Use cases: left column (resident / tech / dispatcher) and right column (staff)
    left_cases = [
        ("UC-01", "Войти в систему / зарегистрироваться", 140, (66, 99, 199)),
        ("UC-02", "Создать заявку", 235, (20, 134, 98)),
        ("UC-03", "Следить за статусом заявки", 330, (20, 134, 98)),
        ("UC-04", "Оплатить счёт и скачать квитанцию", 425, (20, 134, 98)),
        ("UC-05", "Передать показания счётчиков", 520, (20, 134, 98)),
        ("UC-06", "Общаться в общем чате и диалогах", 615, (160, 48, 92)),
        ("UC-07", "Получать уведомления", 710, (110, 80, 160)),
        ("UC-08", "Обработать задачу: статус, материалы", 805, (183, 116, 27)),
        ("UC-09", "Задать вопрос ИИ-помощнику", 895, (78, 112, 48)),
    ]
    right_cases = [
        ("UC-10", "Вести начисления, оплаты и долги", 140, (66, 99, 199)),
        ("UC-11", "Формировать отчёты", 235, (110, 80, 160)),
        ("UC-12", "Управлять парковкой и уборкой", 330, (20, 134, 98)),
        ("UC-13", "Опубликовать объявление", 425, (20, 134, 98)),
        ("UC-14", "Управлять сотрудниками и жителями", 520, (20, 134, 98)),
        ("UC-15", "Настроить роли и права", 615, (34, 43, 58)),
        ("UC-16", "Просматривать журнал работ", 710, (34, 43, 58)),
    ]
    boxes: dict[str, tuple[int, int, int, int]] = {}

    def draw_case(code, text, x0, x1, y, col, fill=WHITE):
        rect = (x0, y, x1, y + 68)
        boxes[code] = rect
        d.rounded_rectangle(rect, radius=34, fill=fill, outline=col, width=3)
        f = font(19, semi=True)
        label = f"{code}  {text}"
        lines = wrap_text(d, label, f, x1 - x0 - 46)
        if len(lines) > 2:
            f = font(16, semi=True); lines = wrap_text(d, label, f, x1 - x0 - 46)
        th = len(lines) * 22
        ty = y + (68 - th) / 2
        for ln in lines:
            tw = d.textlength(ln, font=f)
            d.text((x0 + (x1 - x0 - tw) / 2, ty), ln, font=f, fill=INK)
            ty += 22

    for code, text, y, col in left_cases:
        draw_case(code, text, 585, 955, y, col, fill=ACCENT_SOFT if code == "UC-09" else WHITE)
    for code, text, y, col in right_cases:
        draw_case(code, text, 990, 1365, y, col, fill=GRAY_SOFT if code in ("UC-15", "UC-16") else WHITE)

    def connect_left(actor_key, code):
        ax, ay, _name, col = left_actors[actor_key]
        x0, y0, x1, y1 = boxes[code]
        d.line([(ax + 46, ay - 10), (x0, (y0 + y1) / 2)], fill=col, width=3)

    def connect_right(actor_key, code):
        ax, ay, _name, col = right_actors[actor_key]
        x0, y0, x1, y1 = boxes[code]
        d.line([(ax - 46, ay - 10), (x1, (y0 + y1) / 2)], fill=col, width=3)

    # resident
    for code in ["UC-01", "UC-02", "UC-03", "UC-04", "UC-05", "UC-06", "UC-07", "UC-09"]:
        connect_left("resident", code)
    # technician & dispatcher
    connect_left("tech", "UC-08")
    connect_left("dispatcher", "UC-08")
    connect_left("dispatcher", "UC-07")
    # right actors
    connect_right("accountant", "UC-10")
    connect_right("accountant", "UC-11")
    for code in ["UC-11", "UC-12", "UC-13", "UC-14"]:
        connect_right("manager", code)
    for code in ["UC-11", "UC-14", "UC-16"]:
        connect_right("director", code)
    for code in ["UC-14", "UC-15", "UC-16"]:
        connect_right("admin", code)

    # external AI actor
    d.rounded_rectangle((720, 1040, 1080, 1130), radius=18, fill=ACCENT_SOFT, outline=ACCENT_DARK, width=3)
    draw_text_block(d, (720, 1040, 1080, 1130), "ИИ-сервис Groq / локальный fallback\n(внешний участник)", font(20, semi=True), INK)
    arrow(d, (770, 1040), (770, 963), ACCENT_DARK, 3, dashed=True)
    f = font(18, semi=True)
    note = "Примечание: доступ к вариантам UC-02–UC-16 предоставляется после аутентификации (UC-01); пунктир — обращение к внешнему LLM-сервису"
    d.text(((W - d.textlength(note, font=f)) / 2, 1160), note, font=f, fill=MUTED)
    im.save(OUT / "fig_2_2_usecase.png")


# ─────────────────────────────────────────────────────────────────────
#  Figure 2.3 — ER-модель
# ─────────────────────────────────────────────────────────────────────
def fig_2_3() -> None:
    W, H = 1950, 1380
    im = Image.new("RGB", (W, H), WHITE)
    d = ImageDraw.Draw(im)
    title(d, "ER-модель базы данных DomControl (Neon PostgreSQL)", W, 18, 38)

    def entity(x, y, w, name, fields, color=BLUE, header_fill=BLUE, h_header=40, line_h=26, font_size=19):
        h = h_header + len(fields) * line_h + 12
        rect = (x, y, x + w, y + h)
        d.rounded_rectangle(rect, radius=12, fill=WHITE, outline=color, width=3)
        d.rounded_rectangle((x, y, x + w, y + h_header), radius=12, fill=header_fill)
        d.rectangle((x, y + h_header - 12, x + w, y + h_header), fill=header_fill)
        fh = font(font_size + 3, bold=True)
        tw = d.textlength(name, font=fh)
        d.text((x + (w - tw) / 2, y + 8), name, font=fh, fill=WHITE)
        f = font(font_size - 2)
        for i, fld in enumerate(fields):
            key = fld.startswith("*")
            txt = fld[1:] if key else fld
            d.text((x + 12, y + h_header + 8 + i * line_h), ("● " if key else "• ") + txt, font=f, fill=INK if key else MUTED)
        return rect

    # Left column tables
    requests = entity(35, 120, 345, "requests", ["*id (PK)", "resident_id (FK → users)", "complex_id, apartment", "category, title, priority", "status, assignee_id", "history JSONB, photos JSONB"], color=ACCENT_DARK, header_fill=ACCENT_DARK)
    bills = entity(35, 390, 345, "bills", ["*id (PK)", "user_id (FK → users)", "period, period_key", "amount, paid, paid_date", "services JSONB"], color=ACCENT_DARK, header_fill=ACCENT_DARK)
    payments = entity(35, 645, 345, "payments", ["*id (PK)", "user_id (FK → users)", "apartment, resident", "type, amount, date", "status, period"], color=ACCENT_DARK, header_fill=ACCENT_DARK)
    meters = entity(35, 900, 345, "meters", ["*id (PK)", "user_id (FK → users)", "period", "cold, hot, power"], color=ACCENT_DARK, header_fill=ACCENT_DARK)

    # Center users
    users = entity(805, 400, 340, "users", ["*id (PK)", "email (UNIQUE)", "password_hash, salt", "first_name, last_name", "phone, role", "complex_id, apartment"], color=ACCENT_DARK, header_fill=ACCENT_DARK, font_size=20)

    # Right column tables
    conversations = entity(1565, 120, 345, "conversations", ["*id (PK)", "resident_id (FK → users)", "complex_id, is_general", "name, role", "updated_at"], color=BLUE, header_fill=BLUE)
    messages = entity(1565, 380, 345, "messages", ["*id (PK)", "conversation_id (FK)", "sender_id, sender_name", "text, created_at"], color=BLUE, header_fill=BLUE)
    notifications = entity(1565, 640, 345, "notifications", ["*id (PK)", "user_id (FK → users)", "type, title, text", "read, created_at"], color=BLUE, header_fill=BLUE)
    feedback = entity(1565, 900, 345, "feedback", ["*id (PK)", "user_id (FK → users)", "text, created_at"], color=BLUE, header_fill=BLUE)

    # Bottom row infrastructure / service tables
    entity(35, 1160, 320, "parking_spaces", ["*id (PK)", "complex_id, number", "apartment, owner, car", "status"], color=ORANGE, header_fill=ORANGE)
    entity(380, 1160, 320, "cleaning_tasks", ["*id (PK)", "complex_id, zone", "employee, work", "date, time, status"], color=ORANGE, header_fill=ORANGE)
    entity(725, 1160, 350, "announcements", ["*id (PK)", "complex_id, title", "text, kind", "published, created_at"], color=ORANGE, header_fill=ORANGE)
    entity(1100, 1160, 340, "role_permissions", ["*role + permission (PK)", "allowed"], color=(110, 80, 160), header_fill=(110, 80, 160))
    entity(1465, 1160, 290, "app_meta", ["*key (PK)", "value"], color=(92, 102, 117), header_fill=(92, 102, 117))

    # Helpers to find y on table edges
    def rel(user_point, child_edge_point, label):
        d.line([user_point, child_edge_point], fill=(92, 102, 117), width=3)
        ux, uy = user_point
        cx, cy = child_edge_point
        f = font(17, semi=True)
        tw = d.textlength(label, font=f)
        if cx < ux:  # child table on the left, labels outside to the right of table
            d.text((ux - 28, uy - 28), "1", font=font(22, bold=True), fill=INK)
            d.text((cx + 14, cy - 34), "N", font=font(22, bold=True), fill=INK)
            d.text((cx + 46, cy - 34), label, font=f, fill=(92, 102, 117))
        else:  # child table on the right, labels outside to the left of table
            d.text((ux + 8, uy - 28), "1", font=font(22, bold=True), fill=INK)
            d.text((cx - 30, cy - 34), "N", font=font(22, bold=True), fill=INK)
            d.text((cx - 58 - tw, cy - 34), label, font=f, fill=(92, 102, 117))

    # users left side fan-out
    rel((users[0], 455), (requests[2], 210), "resident_id")
    rel((users[0], 500), (bills[2], 470), "user_id")
    rel((users[0], 540), (payments[2], 730), "user_id")
    rel((users[0], 578), (meters[2], 975), "user_id")
    # users right side fan-out
    rel((users[2], 458), (conversations[0], 250), "resident_id")
    rel((users[2], 530), (notifications[0], 755), "user_id")
    rel((users[2], 575), (feedback[0], 975), "user_id")
    # conversations -> messages
    d.line([(1565 + 172, 120 + 182), (1565 + 172, 380)], fill=(92, 102, 117), width=3)
    d.text((1565 + 172 - 24, 302), "1", font=font(22, bold=True), fill=INK)
    d.text((1565 + 172 - 24, 360), "N", font=font(22, bold=True), fill=INK)

    f = font(18, semi=True)
    legend = "● — первичный ключ; FK — внешний ключ; parking_spaces, cleaning_tasks, announcements связаны с ЖК по complex_id; role_permissions и app_meta — служебные таблицы"
    d.text(((W - d.textlength(legend, font=f)) / 2, 1340), legend, font=f, fill=MUTED)
    im.save(OUT / "fig_2_3_er.png")


# ─────────────────────────────────────────────────────────────────────
#  Figure 2.4 — Sequence diagram ИИ-запроса
# ─────────────────────────────────────────────────────────────────────
def fig_2_4() -> None:
    W, H = 2100, 1280
    im = Image.new("RGB", (W, H), WHITE)
    d = ImageDraw.Draw(im)
    title(d, "Диаграмма последовательности запроса к ИИ-помощнику", W, 20, 38)
    parts = [
        ("Пользователь", 150, (34, 43, 58)),
        ("AiAssistantPage\n(PySide6)", 500, (78, 112, 48)),
        ("AiWorker\n(QThread)", 860, (147, 181, 106)),
        ("API /api/ai/chat\n(Neon Functions)", 1230, (66, 99, 199)),
        ("Neon\nPostgreSQL", 1610, (66, 99, 199)),
        ("Groq API\nQwen 3.8 27B", 1930, (183, 116, 27)),
    ]
    for name, x, col in parts:
        w = 270 if "\n" not in name else 250
        if x > 1900:
            w = 250
        rect = (x - w // 2, 100, x + w // 2, 185)
        box(d, rect, lines=name, fill=WHITE, outline=col, body_fill=INK, body_size=21, radius=12, width=3)
        d.line([(x, 185), (x, 1130)], fill=(160, 170, 184), width=3)
        for yy in range(185, 1130, 26):
            d.line([(x, yy), (x, yy + 12)], fill=(205, 212, 222), width=2)

    def msg(y, x1, x2, text, color=INK, dashed=False, num=None, offset=-32):
        arrow(d, (x1, y), (x2, y), color, 4, dashed=dashed)
        f = font(20, semi=True)
        tw = d.textlength(text, font=f)
        mx = (x1 + x2) / 2
        prefix = f"{num}. " if num else ""
        full = prefix + text
        tw = d.textlength(full, font=f)
        d.text((mx - tw / 2, y + offset), full, font=f, fill=color)

    msg(250, 150, 500, "Ввести вопрос и нажать «Отправить»", num=1)
    # self call on assistant page
    d.line([(500, 300), (620, 300), (620, 350), (500, 350)], fill=ACCENT_DARK, width=4)
    arrow(d, (620, 350), (500, 350), ACCENT_DARK, 4)
    d.text((640, 305), "2. Добавить сообщение пользователя,\n    отключить кнопку отправки", font=font(19, semi=True), fill=ACCENT_DARK)
    msg(425, 500, 860, "start(): message, history", color=ACCENT_DARK, num=3)
    msg(495, 860, 1230, "POST /api/ai/chat  (JWT, message, history, language)", color=BLUE, num=4)
    msg(565, 1230, 1610, "bootstrap(user) — выборка данных по роли и ЖК", color=BLUE, num=5)
    msg(635, 1610, 1230, "requests, bills, parking, cleaning, announcements, meters", color=BLUE, dashed=True, num=6, offset=18)
    msg(715, 1230, 1930, "chat/completions: system + context + history", color=ORANGE, num=7)
    msg(790, 1930, 1230, "reply (choices[0].message.content)", color=ORANGE, dashed=True, num=8, offset=18)
    msg(870, 1230, 860, "{ reply, source: \"gateway\", model }", color=GREEN, dashed=True, num=9, offset=-32)
    msg(955, 860, 500, "signal succeeded(result)", color=ACCENT_DARK, dashed=True, num=10)
    msg(1025, 500, 150, "on_reply(): пузырь ответа + подпись источника", color=ACCENT_DARK, num=11)

    # alt fragment
    d.rectangle((760, 1060, 2080, 1190), outline=RED, width=3)
    d.rectangle((760, 1060, 1010, 1098), fill=RED)
    d.text((775, 1067), "alt  ошибка LLM", font=font(20, bold=True), fill=WHITE)
    d.text((1025, 1070), "все провайдеры недоступны → localAiAssistant(message, data) → source = \"local\"", font=font(20, semi=True), fill=RED)
    d.text((1025, 1105), "ответ возвращается пользователю; ключи провайдеров не передаются в клиент", font=font(19), fill=MUTED)
    f = font(19, semi=True)
    d.text((55, 1225), "Таймаут на провайдера — 20 с; в историю передаются последние 8 реплик; temperature = 0.3; max_tokens = 600", font=f, fill=MUTED)
    im.save(OUT / "fig_2_4_sequence_ai.png")


# ─────────────────────────────────────────────────────────────────────
#  Figure 2.5 — Activity / блок-схема жизненного цикла заявки
# ─────────────────────────────────────────────────────────────────────
def fig_2_5() -> None:
    W, H = 1900, 1350
    im = Image.new("RGB", (W, H), WHITE)
    d = ImageDraw.Draw(im)
    title(d, "Блок-схема жизненного цикла заявки", W, 20, 38)

    def pill(cx, cy, w, h, text, fill, outline):
        d.rounded_rectangle((cx - w // 2, cy - h // 2, cx + w // 2, cy + h // 2), radius=h // 2, fill=fill, outline=outline, width=3)
        draw_text_block(d, (cx - w // 2, cy - h // 2, cx + w // 2, cy + h // 2), text, font(23, semi=True), INK)

    def rect(cx, cy, w, h, text, fill, outline):
        d.rounded_rectangle((cx - w // 2, cy - h // 2, cx + w // 2, cy + h // 2), radius=16, fill=fill, outline=outline, width=3)
        draw_text_block(d, (cx - w // 2, cy - h // 2, cx + w // 2, cy + h // 2), text, font(22, semi=True), INK)

    def diamond(cx, cy, w, h, text, fill, outline):
        d.polygon([(cx, cy - h // 2), (cx + w // 2, cy), (cx, cy + h // 2), (cx - w // 2, cy)], fill=fill, outline=outline)
        d.line([(cx, cy - h // 2), (cx + w // 2, cy), (cx, cy + h // 2), (cx - w // 2, cy), (cx, cy - h // 2)], fill=outline, width=3)
        draw_text_block(d, (cx - w // 2 + 35, cy - h // 2 + 8, cx + w // 2 - 35, cy + h // 2 - 8), text, font(21, semi=True), INK, padding=4)

    # central flow x=780; side branches right/left
    cx = 760
    pill(cx, 120, 360, 66, "Заявка создана (new)", ACCENT_SOFT, ACCENT_DARK)
    arrow(d, (cx, 153), (cx, 205), INK, 4)
    diamond(cx, 255, 470, 104, "Диспетчер принял\nобращение?", ORANGE_SOFT, ORANGE)
    # rejected branch right
    arrow(d, (cx + 235, 255), (1280, 255), RED, 4, label="нет", label_font_size=21, label_offset=(20, -30))
    pill(1470, 255, 340, 64, "Отклонена (rejected)", RED_SOFT, RED)
    arrow(d, (1280, 255), (1300, 255), RED, 4)
    # accepted down
    arrow(d, (cx, 307), (cx, 375), GREEN, 4, label="да", label_font_size=21, label_offset=(24, -4))
    rect(cx, 420, 500, 86, "Принята, назначен исполнитель\n(accepted / assigned)", GREEN_SOFT, GREEN)
    arrow(d, (cx, 463), (cx, 540), INK, 4)
    rect(cx, 582, 450, 82, "Техник взял в работу?\n(inProgress)", BLUE_SOFT, BLUE)
    diamond(cx, 720, 500, 110, "Материалы\nв наличии?", ORANGE_SOFT, ORANGE)
    # no -> waiting
    arrow(d, (cx + 250, 720), (1310, 720), ORANGE, 4, label="нет", label_font_size=21, label_offset=(20, -30))
    rect(1490, 720, 360, 86, "Ожидают материалов\n(waitingMaterials)", ORANGE_SOFT, ORANGE)
    # loop back
    d.line([(1310, 763), (1310, 830), (cx + 250, 830)], fill=ORANGE, width=4)
    arrow(d, (cx + 250, 830), (cx + 120, 790), ORANGE, 4)
    d.text((960, 792), "материалы поступили — возврат в работу", font=font(19, semi=True), fill=ORANGE)
    # yes down
    arrow(d, (cx, 775), (cx, 870), GREEN, 4, label="да", label_font_size=21, label_offset=(24, -8))
    rect(cx, 920, 390, 78, "Работа выполнена\n(completed)", GREEN_SOFT, GREEN)
    arrow(d, (cx, 959), (cx, 1030), INK, 4)
    rect(cx, 1075, 390, 78, "Заявка закрыта\n(closed)", GRAY_SOFT, INK)
    arrow(d, (cx, 1114), (cx, 1185), INK, 4)
    pill(cx, 1220, 300, 64, "Уведомление жителю", ACCENT_SOFT, ACCENT_DARK)
    # side note
    box(d, (1270, 950, 1830, 1250), "События и уведомления", [
        "• создание заявки — уведомление диспетчеру;",
        "• смена статуса — запись в history JSONB;",
        "• назначение исполнителя — уведомление технику;",
        "• завершение — уведомление жителю;",
        "• SSE / version() передаёт изменение веб-клиентам.",
    ], fill=GRAY_SOFT, outline=BORDER, title_size=23, body_size=19, header_h=48, body_align="left")
    f = font(19, semi=True)
    d.text((55, 1310), "Допустимые статусы: new → accepted → assigned → inProgress / waitingMaterials → completed → closed; rejected — альтернативное завершение", font=f, fill=MUTED)
    im.save(OUT / "fig_2_5_request_flow.png")


if __name__ == "__main__":
    fig_1_1()
    fig_1_2()
    fig_2_1()
    fig_2_2_clean()
    fig_2_3()
    fig_2_4()
    fig_2_5()
    tmp = OUT / "_tmp_usecase.png"
    if tmp.exists():
        tmp.unlink()
    print("figures done:", sorted(p.name for p in OUT.glob("*.png")))
