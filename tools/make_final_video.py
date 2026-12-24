"""Итоговый видеоролик DomControl (полностью новая версия: светлый дизайн, нейроозвучка Edge TTS)."""
from __future__ import annotations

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
WORK = Path(r"C:\Users\byega\AppData\Local\Temp\opencode\dc_video_final_v2")
OUT_DIR = PROJECT / "docs"
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
VOICE = "ru-RU-DmitryNeural"
RATE = "-4%"
PITCH = "-2Hz"

W, H = 1920, 1080
BG_TOP = (247, 250, 243)
BG_BOTTOM = (233, 241, 226)
BG_SOLID = (244, 247, 239)
INK = (20, 35, 24)
MUTED = (88, 104, 92)
LIGHT_MUTED = (112, 128, 116)
ACCENT = (104, 144, 66)
ACCENT_BRIGHT = (168, 201, 127)
ACCENT_SOFT = (227, 238, 216)
DARK = (20, 38, 27)
DARK_2 = (27, 49, 35)
BORDER = (212, 224, 203)
WHITE = (255, 255, 255)
ORANGE = (193, 122, 31)
RED = (184, 68, 68)
BLUE = (66, 97, 181)

FONT_REG = r"C:\Windows\Fonts\segoeui.ttf"
FONT_BOLD = r"C:\Windows\Fonts\segoeuib.ttf"
FONT_SEMI = r"C:\Windows\Fonts\seguisb.ttf"
FONT_BLACK = r"C:\Windows\Fonts\seguibl.ttf"


def font(size: int, weight: str = "reg") -> ImageFont.FreeTypeFont:
    path = {"reg": FONT_REG, "bold": FONT_BOLD, "semi": FONT_SEMI, "black": FONT_BLACK}[weight]
    return ImageFont.truetype(path, size)


def wrap(draw: ImageDraw.ImageDraw, text: str, fnt, max_width: int) -> list[str]:
    lines: list[str] = []
    for paragraph in text.split("\n"):
        words = paragraph.split()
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


def draw_text(draw, xy, text, fnt, fill, max_width=None, line_gap=8, align="left") -> int:
    x, y = xy
    lines = wrap(draw, text, fnt, max_width) if max_width else text.split("\n")
    for line in lines:
        tw = draw.textlength(line, font=fnt)
        tx = x if align == "left" else (x - tw / 2 if align == "center" else x - tw)
        draw.text((tx, y), line, font=fnt, fill=fill)
        y += fnt.size + line_gap
    return y


def background() -> Image.Image:
    base = Image.new("RGBA", (W, H), BG_SOLID + (255,))
    px = base.load()
    for y in range(H):
        t = y / (H - 1)
        color = tuple(int(BG_TOP[i] * (1 - t) + BG_BOTTOM[i] * t) for i in range(3)) + (255,)
        for x in range(W):
            px[x, y] = color
    # мягкие цветовые пятна
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((1250, -320, 2150, 470), fill=(168, 201, 127, 95))
    gd.ellipse((-350, 680, 520, 1500), fill=(102, 132, 198, 55))
    gd.ellipse((700, 640, 1450, 1250), fill=(210, 228, 190, 85))
    glow = glow.filter(ImageFilter.GaussianBlur(150))
    base = Image.alpha_composite(base, glow)
    # тонкая сетка
    grid = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gdr = ImageDraw.Draw(grid)
    for x in range(0, W, 96):
        gdr.line([(x, 0), (x, H)], fill=(20, 45, 25, 7), width=1)
    for y in range(0, H, 96):
        gdr.line([(0, y), (W, y)], fill=(20, 45, 25, 7), width=1)
    return Image.alpha_composite(base, grid)


def shadow(slide: Image.Image, box, radius=28, blur=34, offset=(12, 18), alpha=72) -> None:
    x0, y0, x1, y1 = box
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.rounded_rectangle((x0 + offset[0], y0 + offset[1], x1 + offset[0], y1 + offset[1]), radius=radius, fill=(22, 42, 28, alpha))
    layer = layer.filter(ImageFilter.GaussianBlur(blur))
    slide.alpha_composite(layer)


def rounded_image(path, width: int, height: int, radius: int = 20) -> Image.Image:
    src = Image.open(path).convert("RGB")
    scale = min(width / src.width, height / src.height)
    nw, nh = int(src.width * scale), int(src.height * scale)
    src = src.resize((nw, nh), Image.LANCZOS)
    canvas = Image.new("RGBA", (width, height), (238, 243, 233, 255))
    off = ((width - nw) // 2, (height - nh) // 2)
    canvas.paste(src, off)
    mask = Image.new("L", (width, height), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, width - 1, height - 1), radius=radius, fill=255)
    canvas.putalpha(mask)
    return canvas


def card(draw, box, fill=WHITE, outline=BORDER, radius=24, width=2) -> None:
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def brand_mark(draw, x: int, y: int, size: int = 44) -> None:
    draw.rounded_rectangle((x, y, x + size, y + size), radius=int(size * 0.28), fill=ACCENT_BRIGHT, outline=ACCENT, width=2)
    f = font(int(size * 0.55), "black")
    tw = draw.textlength("D", font=f)
    draw.text((x + (size - tw) / 2, y - size * 0.05), "D", font=f, fill=(20, 33, 10))


def brand_header(draw, slide: Image.Image, index: int, section: str, dark: bool = False) -> None:
    brand_mark(draw, 84, 46, 40)
    draw.text((138, 50), "DomControl", font=font(29, "bold"), fill=INK if not dark else WHITE)
    draw.text((138, 86), section, font=font(16, "bold"), fill=ACCENT if not dark else ACCENT_BRIGHT)
    tag = f"{index:02d} / 08"
    f = font(22, "semi")
    draw.text((W - 84 - draw.textlength(tag, font=f), 58), tag, font=f, fill=LIGHT_MUTED)


def footer(draw, dark: bool = False) -> None:
    line = (255, 255, 255, 36) if dark else (20, 45, 25, 30)
    draw.line([(84, H - 62), (W - 84, H - 62)], fill=line, width=2)
    f = font(17, "semi")
    draw.text((84, H - 46), "DomControl · итоговый IT-проект · 2026", font=f, fill=(170, 184, 172) if dark else LIGHT_MUTED)
    tag = "Усик Евгений · Сексембаев Адиль · ИС-24Б"
    draw.text((W - 84 - draw.textlength(tag, font=f), H - 46), tag, font=f, fill=(170, 184, 172) if dark else LIGHT_MUTED)


def slide_shell(index: int, section: str, title_text: str, subtitle: str | None = None) -> tuple[Image.Image, ImageDraw.ImageDraw]:
    slide = background()
    d = ImageDraw.Draw(slide)
    brand_header(d, slide, index, section)
    d.text((84, 140), title_text, font=font(58, "bold"), fill=INK)
    if subtitle:
        d.text((86, 214), subtitle, font=font(24), fill=MUTED)
    footer(d)
    return slide, d


def browser_frame(slide: Image.Image, path, box, url_text: str = "domcontrol-chi.vercel.app", radius=26) -> None:
    x0, y0, x1, y1 = box
    shadow(slide, box, radius=radius, blur=30, offset=(10, 16), alpha=65)
    d = ImageDraw.Draw(slide)
    card(d, box, fill=WHITE, outline=BORDER, radius=radius, width=2)
    top_h = 42
    # верхняя панель браузера
    d.rounded_rectangle((x0 + 2, y0 + 2, x1 - 2, y0 + top_h + radius), radius=radius - 2, fill=(246, 249, 243))
    d.rectangle((x0 + 2, y0 + top_h, x1 - 2, y0 + top_h + radius), fill=WHITE)
    d.line([(x0 + 2, y0 + top_h), (x1 - 2, y0 + top_h)], fill=BORDER, width=1)
    for i, color in enumerate([(238, 106, 94), (244, 191, 79), (98, 197, 84)]):
        cx = x0 + 26 + i * 22
        d.ellipse((cx - 6, y0 + 15, cx + 6, y0 + 27), fill=color)
    pill_x0, pill_x1 = x0 + 104, min(x1 - 26, x0 + 560)
    d.rounded_rectangle((pill_x0, y0 + 10, pill_x1, y0 + 32), radius=11, fill=(234, 240, 228), outline=(218, 228, 208), width=1)
    d.text((pill_x0 + 16, y0 + 12), "https://" + url_text, font=font(15, "semi"), fill=MUTED)
    # скриншот
    pad = 10
    inner_box = (x0 + pad, y0 + top_h + pad, x1 - pad, y1 - pad)
    iw, ih = inner_box[2] - inner_box[0], inner_box[3] - inner_box[1]
    img = rounded_image(path, iw, ih, radius=14)
    slide.alpha_composite(img, (inner_box[0], inner_box[1]))
    d.rounded_rectangle(inner_box, radius=14, outline=(193, 207, 182), width=1)


def phone_frame(slide: Image.Image, path, box, radius=46) -> None:
    x0, y0, x1, y1 = box
    shadow(slide, box, radius=radius, blur=26, offset=(8, 14), alpha=80)
    d = ImageDraw.Draw(slide)
    d.rounded_rectangle(box, radius=radius, fill=(19, 28, 22), outline=(44, 58, 46), width=3)
    pad = 10
    inner = (x0 + pad, y0 + pad, x1 - pad, y1 - pad)
    iw, ih = inner[2] - inner[0], inner[3] - inner[1]
    img = rounded_image(path, iw, ih, radius=radius - 10)
    slide.alpha_composite(img, (inner[0], inner[1]))
    # верхняя «чёлка»
    d.rounded_rectangle(((x0 + x1) / 2 - 34, y0 + 14, (x0 + x1) / 2 + 34, y0 + 26), radius=6, fill=(19, 28, 22))


def pill(draw, x, y, text, fg=ACCENT, bg=ACCENT_SOFT, size=21, border=None) -> int:
    f = font(size, "semi")
    tw = draw.textlength(text, font=f)
    w = int(tw + 34)
    h = size + 22
    draw.rounded_rectangle((x, y, x + w, y + h), radius=h // 2, fill=bg, outline=border or bg, width=2)
    draw.text((x + 17, y + 10), text, font=f, fill=fg)
    return x + w


# ─────────────────────────────────────────────────────────────────────
#  Слайды
# ─────────────────────────────────────────────────────────────────────
def slide1() -> Image.Image:
    slide = background()
    d = ImageDraw.Draw(slide)
    # шапка
    f = font(18, "bold")
    d.text((84, 58), "ИТОГОВЫЙ IT-ПРОЕКТ · 2026", font=f, fill=ACCENT)
    tag = "01 / 08"
    d.text((W - 84 - d.textlength(tag, font=f), 58), tag, font=f, fill=LIGHT_MUTED)
    # левая часть
    brand_mark(d, 84, 194, 58)
    d.text((160, 196), "DomControl", font=font(42, "bold"), fill=INK)
    d.text((162, 246), "платформа для управления жилыми комплексами", font=font(19), fill=MUTED)
    d.text((82, 340), "DomControl", font=font(122, "black"), fill=INK)
    d.text((88, 500), "Управление жилым комплексом —", font=font(42, "semi"), fill=INK)
    d.text((88, 556), "в одном окне", font=font(42, "semi"), fill=ACCENT)
    draw_text(d, (88, 640), "Заявки, платежи, показания, объявления, чат и ИИ-помощник — для управляющей компании и жителей.", font(25), MUTED, max_width=720, line_gap=9)
    x = 88
    for text, fg, bg in [("Python + PySide6", (33, 68, 36), (224, 238, 212)), ("Neon PostgreSQL", (38, 68, 128), (228, 236, 250)), ("Groq AI", (32, 84, 58), (222, 240, 230))]:
        x = pill(d, x, 770, text, fg=fg, bg=bg, size=21) + 14
    d.text((88, 876), "Авторы: Усик Евгений · Сексембаев Адиль", font=font(27, "bold"), fill=INK)
    d.text((88, 918), "Группа ИС-24Б · Международный университет Астана", font=font(21), fill=MUTED)
    # правая часть: браузер + телефон
    browser_frame(slide, FIG / "python_manager_dashboard.png", (906, 170, 1838, 752), radius=28)
    phone_frame(slide, FIG / "mobile_resident_light.png", (772, 486, 1004, 962), radius=42)
    # маленькая подпись под браузером
    d.rounded_rectangle((1130, 782, 1838, 862), radius=20, fill=WHITE, outline=BORDER, width=2)
    d.text((1160, 800), "Единый интерфейс на компьютере и смартфоне", font=font(24, "bold"), fill=INK)
    d.text((1160, 834), "7 ролей · тёмная и светлая темы · русский и казахский языки", font=font(18), fill=MUTED)
    footer(d)
    return slide


def slide2() -> Image.Image:
    slide, d = slide_shell(2, "ПРОБЛЕМА И РЕШЕНИЕ", "Одна система вместо разрозненных таблиц", "Почему управляющей компании нужен единый цифровой контур")
    problems = [
        ("01", "Заявки теряются в чатах и звонках", "Сроки, статусы и история обращений не фиксируются"),
        ("02", "Начисления и показания — в разных таблицах", "Ошибки в счетах, долгах и квитанциях"),
        ("03", "Житель не видит картину целиком", "Приходится звонить, чтобы узнать статус и сумму"),
    ]
    y = 292
    for num, title_t, desc in problems:
        shadow(slide, (84, y, 764, y + 158), radius=22, blur=22, offset=(6, 10), alpha=42)
        card(d, (84, y, 764, y + 158), fill=WHITE, outline=BORDER, radius=22)
        d.rounded_rectangle((110, y + 28, 174, y + 92), radius=18, fill=(252, 235, 230))
        fnum = font(26, "bold")
        d.text((142 - d.textlength(num, font=fnum) / 2, y + 44), num, font=fnum, fill=RED)
        d.text((198, y + 32), title_t, font=font(27, "bold"), fill=INK)
        draw_text(d, (198, y + 82), desc, font(20), MUTED, max_width=530, line_gap=5)
        y += 190
    # стрелка
    ax = 816
    d.line([(ax, 570), (ax + 66, 570)], fill=ACCENT, width=8)
    d.polygon([(ax + 86, 570), (ax + 58, 548), (ax + 58, 592)], fill=ACCENT)
    # правая панель решения
    shadow(slide, (912, 286, 1836, 902), radius=30, blur=34, offset=(10, 16), alpha=70)
    card(d, (912, 286, 1836, 902), fill=DARK, outline=(42, 66, 50), radius=30, width=2)
    d.text((962, 326), "РЕШЕНИЕ", font=font(19, "bold"), fill=ACCENT_BRIGHT)
    d.text((958, 358), "DomControl", font=font(66, "black"), fill=WHITE)
    items = [
        ("Единое окно для семи ролей", "Житель, техник, диспетчер, бухгалтер, управляющий, руководитель, администратор"),
        ("Общая база Neon PostgreSQL", "Заявки, счета, показания и сообщения хранятся в одном месте"),
        ("Сайт, Android и Windows", "Изменения синхронизируются между устройствами через SSE"),
        ("ИИ-помощник по данным ЖК", "Отвечает на вопросы по актуальным заявкам и финансам"),
    ]
    yy = 486
    for title_t, desc in items:
        d.ellipse((966, yy + 5, 992, yy + 31), fill=ACCENT_BRIGHT)
        d.line([(972, yy + 18), (979, yy + 25)], fill=(20, 40, 25), width=3)
        d.line([(979, yy + 25), (988, yy + 12)], fill=(20, 40, 25), width=3)
        d.text((1016, yy), title_t, font=font(27, "bold"), fill=WHITE)
        draw_text(d, (1016, yy + 40), desc, font(19), (178, 196, 181), max_width=740, line_gap=5)
        yy += 98
    return slide


def slide3() -> Image.Image:
    slide, d = slide_shell(3, "ИНТЕРФЕЙС", "Один интерфейс для всей команды", "После входа каждая роль видит свои задачи и актуальные показатели комплекса")
    browser_frame(slide, FIG / "python_manager_dashboard.png", (84, 272, 1276, 958), radius=26)
    callouts = [
        ("01", "Показатели комплекса", "Квартиры, жители, открытые заявки и просрочки — на одном экране"),
        ("02", "Очередь заявок", "Новые, в работе и ожидающие материалов с понятными статусами"),
        ("03", "Инфраструктура", "Загрузка сотрудников, сроки выполнения и состояние оборудования"),
    ]
    y = 286
    for num, title_t, desc in callouts:
        shadow(slide, (1320, y, 1836, y + 188), radius=22, blur=20, offset=(6, 10), alpha=40)
        card(d, (1320, y, 1836, y + 188), fill=WHITE, outline=BORDER, radius=22)
        d.rounded_rectangle((1344, y + 24, 1410, y + 78), radius=14, fill=ACCENT_SOFT)
        fnum = font(22, "bold")
        d.text((1377 - d.textlength(num, font=fnum) / 2, y + 38), num, font=fnum, fill=ACCENT)
        d.text((1430, y + 26), title_t, font=font(24, "bold"), fill=INK)
        draw_text(d, (1430, y + 66), desc, font(18), MUTED, max_width=370, line_gap=4)
        y += 212
    return slide


def slide4() -> Image.Image:
    slide, d = slide_shell(4, "РОЛИ И ДОСТУП", "Семь ролей. Понятные права.", "Матрица доступа настраивается в интерфейсе и сохраняется в PostgreSQL")
    roles = [
        ("Житель", "заявки, счета, показания, чат", (222, 240, 230), (32, 94, 66)),
        ("Техник", "задания, статусы, материалы", (233, 241, 220), (84, 118, 44)),
        ("Диспетчер", "все заявки, срочные, в работе", (228, 235, 250), (52, 82, 160)),
        ("Бухгалтер", "начисления, оплаты, долги", (236, 236, 248), (86, 70, 150)),
        ("Управляющий ЖК", "инфраструктура, жители, KPI", (231, 242, 228), (40, 102, 66)),
        ("Руководитель УК", "обзор, сотрудники, отчёты", (247, 238, 220), (154, 96, 24)),
        ("Суперадмин", "пользователи, права, аудит", (237, 239, 242), (62, 76, 86)),
    ]
    positions = [(84, 284), (84, 434), (84, 584), (84, 734), (424, 284), (424, 434), (424, 584)]
    sizes = [(318, 128), (318, 128), (318, 128), (318, 128), (330, 128), (330, 128), (330, 128)]
    for (name, desc, bg, fg), (x, y), (w, h) in zip(roles, positions, sizes):
        shadow(slide, (x, y, x + w, y + h), radius=20, blur=18, offset=(5, 8), alpha=35)
        card(d, (x, y, x + w, y + h), fill=WHITE, outline=BORDER, radius=20)
        d.rounded_rectangle((x + 18, y + 18, x + 56, y + 56), radius=12, fill=bg)
        d.ellipse((x + 30, y + 30, x + 44, y + 44), fill=fg)
        d.text((x + 70, y + 20), name, font=font(22, "bold"), fill=INK)
        draw_text(d, (x + 18, y + 72), desc, font(16), MUTED, max_width=w - 36, line_gap=3)
    # примечание
    card(d, (424, 734, 754, 862), fill=DARK, outline=DARK, radius=20, width=2)
    d.text((446, 756), "Права ролей", font=font(21, "bold"), fill=WHITE)
    draw_text(d, (446, 790), "Меняются в матрице доступа без перезапуска приложения", font(16), (182, 200, 184), max_width=284, line_gap=4)
    browser_frame(slide, FIG / "python_permissions.png", (790, 276, 1836, 926), radius=26)
    return slide


def slide5() -> Image.Image:
    slide, d = slide_shell(5, "ВОЗМОЖНОСТИ", "Всё необходимое — внутри", "Модули связаны общей базой и дополняют друг друга")
    modules = [
        ("01", "Заявки", "Создание обращений, приоритеты, исполнители, статусы и полная история действий", ACCENT),
        ("02", "Финансы", "Начисления по услугам, оплата, задолженности, собираемость и квитанции", BLUE),
        ("03", "Показания", "Холодная и горячая вода, электроэнергия: расход и стоимость по тарифам", (37, 128, 108)),
        ("04", "Инфраструктура", "Схема парковки, задания уборки, объявления и контроль их выполнения", ORANGE),
        ("05", "Коммуникации", "Общий чат, личные диалоги и уведомления о важных событиях", (132, 86, 152)),
        ("06", "Отчёты", "KPI по заявкам и финансам, экспорт данных и журнал выполненных работ", (66, 108, 170)),
    ]
    x0, y0 = 84, 284
    cw, ch, gx, gy = 560, 260, 40, 36
    for i, (num, title_t, desc, col) in enumerate(modules):
        col_i, row_i = i % 3, i // 3
        x = x0 + col_i * (cw + gx)
        y = y0 + row_i * (ch + gy)
        shadow(slide, (x, y, x + cw, y + ch), radius=26, blur=24, offset=(7, 12), alpha=45)
        card(d, (x, y, x + cw, y + ch), fill=WHITE, outline=BORDER, radius=26)
        d.rounded_rectangle((x + 28, y + 28, x + 104, y + 104), radius=22, fill=(238, 245, 231))
        fnum = font(28, "bold")
        d.text((x + 66 - d.textlength(num, font=fnum) / 2, y + 48), num, font=fnum, fill=col)
        d.text((x + 126, y + 36), title_t, font=font(30, "bold"), fill=INK)
        d.rounded_rectangle((x + 28, y + 132, x + 76, y + 138), radius=3, fill=col)
        draw_text(d, (x + 28, y + 158), desc, font(21), MUTED, max_width=cw - 56, line_gap=7)
    # нижняя плашка
    d.rounded_rectangle((84, 900, 1836, 966), radius=18, fill=(228, 238, 218), outline=(205, 220, 193), width=2)
    items = ["Общая база Neon PostgreSQL", "Синхронизация через SSE", "7 ролей доступа", "Русский и казахский языки"]
    x = 118
    for item in items:
        d.ellipse((x, 926, x + 12, 938), fill=ACCENT)
        d.text((x + 24, 918), item, font=font(20, "semi"), fill=INK)
        x += 470 if item == "Общая база Neon PostgreSQL" else 410
    return slide


def slide6() -> Image.Image:
    slide, d = slide_shell(6, "ИСКУССТВЕННЫЙ ИНТЕЛЛЕКТ", "ИИ-помощник отвечает по данным вашего ЖК", "Вопросы обычным языком — ответы на основе актуальных заявок, счетов и инфраструктуры")
    browser_frame(slide, FIG / "python_resident_ai.png", (84, 282, 1136, 930), radius=26)
    steps = [
        ("1", "Вопрос пользователя", "На русском или казахском языке"),
        ("2", "Контекст из Neon", "Заявки, счета, парковка, уборка, объявления"),
        ("3", "Модель Qwen через Groq", "Ответ формируется только по данным комплекса"),
        ("4", "Ответ с источником", "Нейросеть или локальный резервный ассистент"),
    ]
    y = 286
    for num, title_t, desc in steps:
        shadow(slide, (1190, y, 1836, y + 116), radius=20, blur=18, offset=(5, 8), alpha=35)
        card(d, (1190, y, 1836, y + 116), fill=WHITE, outline=BORDER, radius=20)
        d.ellipse((1212, y + 30, 1264, y + 82), fill=ACCENT_SOFT, outline=ACCENT, width=2)
        fnum = font(26, "bold")
        d.text((1238 - d.textlength(num, font=fnum) / 2, y + 38), num, font=fnum, fill=ACCENT)
        d.text((1284, y + 20), title_t, font=font(23, "bold"), fill=INK)
        draw_text(d, (1284, y + 56), desc, font(17), MUTED, max_width=520, line_gap=3)
        y += 138
    # цитата-ответ
    d.rounded_rectangle((1190, 842, 1836, 930), radius=20, fill=DARK, outline=DARK, width=2)
    d.text((1218, 858), "«У вас 1 активная (открытая) заявка»", font=font(23, "bold"), fill=WHITE)
    d.text((1218, 894), "Ответ нейросети на вопрос жителя", font=font(17), fill=(174, 194, 177))
    return slide


def slide7() -> Image.Image:
    slide, d = slide_shell(7, "АРХИТЕКТУРА И ПЛАТФОРМЫ", "Python + PySide6 и общая база Neon", "Три клиента работают с одним API и одной базой данных")
    # блок-схема слева
    def arch_box(x0, y0, x1, y1, title_t, lines, fill=WHITE, outline=BORDER, title_color=INK, title_size=25, body_color=MUTED, body_size=18):
        shadow(slide, (x0, y0, x1, y1), radius=20, blur=18, offset=(5, 8), alpha=35)
        card(d, (x0, y0, x1, y1), fill=fill, outline=outline, radius=20)
        f = font(title_size, "bold")
        tw = d.textlength(title_t, font=f)
        d.text((x0 + (x1 - x0 - tw) / 2, y0 + 18), title_t, font=f, fill=title_color)
        yy = y0 + 18 + title_size + 16
        for line in lines:
            ff = font(body_size, "semi")
            lw = d.textlength(line, font=ff)
            d.text((x0 + (x1 - x0 - lw) / 2, yy), line, font=ff, fill=body_color)
            yy += body_size + 9

    def arrow_h(x1, x2, y, color=ACCENT):
        d.line([(x1, y), (x2 - 16, y)], fill=color, width=5)
        d.polygon([(x2, y), (x2 - 20, y - 12), (x2 - 20, y + 12)], fill=color)

    arch_box(84, 300, 380, 430, "Сайт", ["React + PWA"], fill=(236, 242, 252), outline=(174, 191, 230), title_color=(42, 70, 140))
    arch_box(84, 462, 380, 592, "Android", ["Java + WebView"], fill=(240, 246, 232), outline=(184, 207, 164), title_color=(62, 100, 38))
    arch_box(84, 624, 380, 754, "Windows", ["Python + PySide6"], fill=(232, 243, 230), outline=(138, 177, 116), title_color=(26, 74, 38))
    arch_box(470, 344, 850, 742, "REST API", ["Neon Functions", "JWT + права ролей", "SSE-синхронизация", "ИИ-эндпоинт"], fill=DARK, outline=DARK, title_color=WHITE, body_color=(190, 207, 192), title_size=31, body_size=20)
    arch_box(950, 300, 1260, 450, "Neon PostgreSQL", ["14 таблиц", "JSONB · SQL"], fill=(235, 241, 251), outline=(170, 190, 230), title_color=(40, 68, 140), title_size=24, body_size=18)
    arch_box(950, 540, 1260, 700, "Groq API", ["Qwen 3.8 27B", "локальный резерв"], fill=(233, 243, 230), outline=(148, 183, 124), title_color=(30, 80, 42), title_size=24, body_size=18)
    for yy in (365, 527, 689):
        arrow_h(380, 470, yy)
    arrow_h(850, 950, 375, color=(86, 112, 178))
    arrow_h(850, 950, 620, color=ACCENT)
    # подписи под стрелками
    d.text((392, 334), "HTTPS / JSON", font=font(15, "semi"), fill=MUTED)
    # правая колонка: платформы
    platforms = [
        ("Сайт и PWA", "Онлайн-версия с мобильным интерфейсом жителя", (228, 236, 250), (48, 78, 156)),
        ("Android", "Установочный APK, WebView и сохранение квитанций", (232, 243, 230), (40, 94, 54)),
        ("Windows", "Основное приложение на Python + PySide6", (231, 242, 230), (30, 78, 40)),
    ]
    y = 300
    for title_t, desc, bg, fg in platforms:
        shadow(slide, (1320, y, 1836, y + 150), radius=22, blur=20, offset=(6, 10), alpha=40)
        card(d, (1320, y, 1836, y + 150), fill=bg, outline=bg, radius=22)
        d.rounded_rectangle((1344, y + 24, 1384, y + 64), radius=12, fill=WHITE)
        d.ellipse((1356, y + 36, 1372, y + 52), fill=fg)
        d.text((1404, y + 24), title_t, font=font(26, "bold"), fill=INK)
        draw_text(d, (1404, y + 66), desc, font(18), MUTED, max_width=400, line_gap=4)
        y += 182
    d.rounded_rectangle((1320, 858, 1836, 930), radius=20, fill=(228, 238, 218), outline=(203, 219, 190), width=2)
    d.text((1346, 876), "Один API · одна база · три платформы", font=font(22, "bold"), fill=(42, 82, 42))
    return slide


def slide8() -> Image.Image:
    slide = background()
    d = ImageDraw.Draw(slide)
    brand_header(d, slide, 8, "РЕЗУЛЬТАТЫ")
    d.text((84, 140), "DomControl готов к запуску", font=font(64, "bold"), fill=INK)
    d.text((86, 222), "Работающая платформа, исходный код и итоговые материалы", font=font(24), fill=MUTED)
    results = [
        "Сайт, Android APK и Windows-приложение",
        "Общая база Neon PostgreSQL",
        "ИИ-помощник на Groq и локальный резерв",
        "Семь ролей и настраиваемые права доступа",
        "Отчёт, видеоролик и открытый код на GitHub",
    ]
    y = 300
    for item in results:
        d.ellipse((88, y + 4, 126, y + 42), fill=ACCENT_SOFT, outline=ACCENT, width=2)
        d.line([(98, y + 23), (106, y + 31)], fill=ACCENT, width=4)
        d.line([(106, y + 31), (118, y + 15)], fill=ACCENT, width=4)
        d.text((148, y), item, font=font(28, "semi"), fill=INK)
        y += 74
    # карточка авторов
    shadow(slide, (950, 286, 1836, 668), radius=28, blur=30, offset=(10, 16), alpha=60)
    card(d, (950, 286, 1836, 668), fill=DARK, outline=DARK, radius=28, width=2)
    d.text((992, 318), "АВТОРЫ ПРОЕКТА", font=font(19, "bold"), fill=ACCENT_BRIGHT)
    d.text((990, 356), "Усик Евгений", font=font(42, "bold"), fill=WHITE)
    d.text((990, 410), "Backend / Python-разработчик", font=font(23, "bold"), fill=ACCENT_BRIGHT)
    d.text((990, 446), "API, база данных, Python + PySide6, ИИ, сборка", font=font(19), fill=(182, 200, 186))
    d.line([(992, 494), (1794, 494)], fill=(255, 255, 255, 34), width=1)
    d.text((990, 516), "Сексембаев Адиль", font=font(42, "bold"), fill=WHITE)
    d.text((990, 570), "Frontend-разработчик", font=font(23, "bold"), fill=ACCENT_BRIGHT)
    d.text((990, 606), "Веб-интерфейс, прототип, визуальные решения", font=font(19), fill=(182, 200, 186))
    # ссылки
    shadow(slide, (950, 704, 1836, 930), radius=26, blur=26, offset=(8, 14), alpha=50)
    card(d, (950, 704, 1836, 930), fill=WHITE, outline=BORDER, radius=26)
    d.text((990, 730), "GitHub", font=font(19, "bold"), fill=ACCENT)
    d.text((990, 760), "github.com/byegan228-hash/domcontrol", font=font(28, "bold"), fill=INK)
    d.text((990, 822), "Сайт", font=font(19, "bold"), fill=ACCENT)
    d.text((990, 852), "domcontrol-chi.vercel.app", font=font(28, "bold"), fill=INK)
    d.text((1500, 816), "Спасибо", font=font(44, "black"), fill=ACCENT)
    d.text((1500, 868), "за внимание!", font=font(34, "semi"), fill=INK)
    footer(d)
    return slide


# ─────────────────────────────────────────────────────────────────────
#  Текст озвучки (новый сценарий)
# ─────────────────────────────────────────────────────────────────────
VOICEOVERS = [
    "DomControl — это единая платформа для управления жилым комплексом. Заявки, платежи, показания, объявления, чат и ИИ-помощник — всё в одном окне. Проект подготовили Евгений Усик и Адиль Сексембаев, группа ИС-24Б.",
    "Обычно данные управляющей компании разбросаны. Жители пишут в чаты, бухгалтер считает в таблицах, диспетчер теряет заявки. DomControl собирает всё в одном пространстве, где у каждой роли свои задачи и общие данные.",
    "После входа открывается личный кабинет. У управляющего — показатели комплекса и очередь заявок. У жителя — оплата, показания и обращения. Интерфейс одинаково удобно работает на компьютере и на смартфоне.",
    "В системе семь ролей: житель, техник, диспетчер, бухгалтер, управляющий, руководитель и администратор. Права настраиваются в матрице доступа и сразу сохраняются в базе данных.",
    "Внутри — заявки с историей и статусами, счета и оплата, показания счётчиков, парковка, уборка, объявления и общий чат. Все данные хранятся в PostgreSQL и доступны с сайта, телефона и компьютера.",
    "ИИ-помощник понимает вопросы обычным языком. Он получает актуальные данные комплекса, передаёт их модели Qwen через Groq и отвечает, например: «У вас одна активная заявка». Если сервис недоступен, включается локальный ассистент.",
    "Основное приложение написано на Python и PySide6. Оно открывает тот же интерфейс и работает с общей базой Neon, что сайт и Android-версия. Windows-версия скачивается одним exe-файлом, APK — для Android, а онлайн-версия доступна с одного сайта.",
    "Проект готов: работающий сайт, приложения для Windows и Android, база данных, ИИ-помощник, отчёт и открытый код на GitHub. Личный вклад — серверная часть, база данных, интеграция ИИ, Python-приложение, сборка и тестирование. Спасибо за внимание!",
]


def split_sentences(text: str, limit: int = 220) -> list[str]:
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


def run(cmd: list[str]) -> None:
    res = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if res.returncode != 0:
        print("CMD FAILED:", " ".join(cmd)[:300])
        print(res.stderr[-1500:])
        raise SystemExit(1)


def wav_duration(path: Path) -> float:
    with wave.open(str(path), "rb") as w:
        return w.getnframes() / w.getframerate()


def synth(text: str, out_wav: Path) -> None:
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
            ok = mp3.exists() and mp3.stat().st_size > 2000
            result = None
            if not ok:
                for attempt in range(1, 26):
                    if mp3.exists():
                        try:
                            mp3.unlink()
                        except OSError:
                            pass
                    result = subprocess.run(
                        [sys.executable, "-m", "edge_tts", "-f", str(text_file), "-v", VOICE, f"--rate={RATE}", f"--pitch={PITCH}", "--write-media", str(mp3)],
                        capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=90,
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
    with wave.open(str(wav_parts[0]), "rb") as first:
        params = first.getparams()
    silence = b"\x00" * (int(params.framerate * 0.14) * params.sampwidth * params.nchannels)
    with wave.open(str(out_wav), "wb") as out:
        out.setparams(params)
        for idx, part in enumerate(wav_parts):
            with wave.open(str(part), "rb") as src:
                out.writeframes(src.readframes(src.getnframes()))
            if idx < len(wav_parts) - 1:
                out.writeframes(silence)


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
        dur = wav_duration(wav)
        seg_dur = dur + 0.8
        total += seg_dur
        seg = seg_dir / f"scene{i}.mp4"
        fade_out = max(0.4, seg_dur - 0.4)
        run([
            FFMPEG, "-y", "-loop", "1", "-i", str(slides[i - 1]), "-i", str(wav),
            "-t", f"{seg_dur:.3f}",
            "-vf", f"scale=1920:1080,fade=t=in:st=0:d=0.3:color=0xF4F7EF,fade=t=out:st={fade_out:.3f}:d=0.35:color=0xF4F7EF,format=yuv420p",
            "-pix_fmt", "yuv420p",
            "-af", "highpass=f=70,loudnorm=I=-16:LRA=7:TP=-1.5,adelay=250|250,apad=pad_dur=0.8",
            "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-r", "25",
            "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-ac", "2", "-shortest", str(seg),
        ])
        concat_lines.append(f"file '{seg.as_posix()}'")
        script_lines.append(f"## Сцена {i} ({seg_dur:.1f} с)\n\n**Текст:** {text}\n")
        print(f"scene {i}: {dur:.1f}s -> {seg_dur:.1f}s")
    concat_file = WORK / "concat.txt"
    concat_file.write_text("\n".join(concat_lines), encoding="utf-8")
    out = OUT_DIR / "DomControl_IT_project_video.mp4"
    run([FFMPEG, "-y", "-f", "concat", "-safe", "0", "-i", str(concat_file), "-c", "copy", "-movflags", "+faststart", str(out)])
    script_lines.insert(0, f"# Сценарий итогового видеоролика DomControl\n\nПродолжительность: ~{int(total // 60)}:{int(total % 60):02d}\n")
    (OUT_DIR / "video_script.md").write_text("\n".join(script_lines), encoding="utf-8")
    print("FINAL:", out, round(out.stat().st_size / 1024 / 1024, 2), "MB", "duration", round(total, 1), "s")


if __name__ == "__main__":
    main()
