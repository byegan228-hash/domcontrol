"""Сборка итогового индивидуального отчёта DomControl (.docx).

Оформление соответствует требованиям: A4, поля 3/1,5/2/2 см, Times New Roman 14 пт,
интервал 1,5, абзацный отступ 1,25 см, титульный лист без номера, нумерация страниц,
автоматическое содержание Word, таблицы/рисунки/листинги с нумерацией по главам.
"""
from __future__ import annotations

import re
from pathlib import Path
from typing import Iterable

from docx import Document
from docx.enum.section import WD_ORIENT
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK, WD_LINE_SPACING
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

PROJECT = Path(r"C:\Users\byega\Downloads\Telegram Desktop\DomControl-PWA\DomControl")
ASSETS = PROJECT / "docs" / "final-report-assets" / "figures"
OUT_DIRS = [PROJECT / "docs" / "report", Path(r"C:\Users\byega\Downloads\Telegram Desktop")]
REPORT_NAME = "Усик_Евгений_ИС-24Б_Backend_Отчет.docx"
GITHUB_URL = "https://github.com/byegan228-hash/domcontrol"
SITE_URL = "https://domcontrol-chi.vercel.app"
API_URL = "https://br-plain-wildflower-bg4wvdcz-api.compute.c-9.eu-central-1.aws.neon.tech"

SOURCES: dict[str, str] = {
    "digital_kz": "Об утверждении Государственной программы «Цифровой Казахстан»: Постановление Правительства Республики Казахстан от 12 декабря 2017 года № 827. — URL: https://adilet.zan.kz/rus/docs/P1700000827 (дата обращения: 21.12.2026).",
    "python": "Python Software Foundation. Python 3 Documentation. — URL: https://docs.python.org/3/ (дата обращения: 21.12.2026).",
    "qt": "Qt Group. Qt for Python (PySide6) Documentation. — URL: https://doc.qt.io/qtforpython-6/ (дата обращения: 21.12.2026).",
    "summerfield": "Summerfield M. Rapid GUI Programming with Python and Qt. — Upper Saddle River: Prentice Hall, 2007. — 648 p.",
    "react": "Meta Open Source. React Documentation. — URL: https://react.dev/learn (дата обращения: 21.12.2026).",
    "ts": "Microsoft. TypeScript Handbook. — URL: https://www.typescriptlang.org/docs/handbook/intro.html (дата обращения: 21.12.2026).",
    "hono": "Hono. Hono Documentation. — URL: https://hono.dev/docs (дата обращения: 21.12.2026).",
    "vercel": "Vercel. Vercel Documentation. — URL: https://vercel.com/docs (дата обращения: 21.12.2026).",
    "postgres": "PostgreSQL Global Development Group. PostgreSQL Documentation. — URL: https://www.postgresql.org/docs/ (дата обращения: 21.12.2026).",
    "neon": "Neon. Neon Documentation: Serverless Postgres. — URL: https://neon.com/docs (дата обращения: 21.12.2026).",
    "codd": "Codd E. F. A Relational Model of Data for Large Shared Data Banks // Communications of the ACM. — 1970. — Vol. 13, No. 6. — P. 377–387.",
    "fielding": "Fielding R. T. Architectural Styles and the Design of Network-based Software Architectures: dissertation ... Ph.D. — Irvine: University of California, 2000. — 162 p.",
    "jwt": "Jones M., Bradley J., Sakimura N. JSON Web Token (JWT). — RFC 7519. — IETF, 2015. — URL: https://www.rfc-editor.org/rfc/rfc7519 (дата обращения: 21.12.2026).",
    "scrypt": "Percival C., Josefsson S. The scrypt Password-Based Key Derivation Function. — RFC 7914. — IETF, 2016. — URL: https://www.rfc-editor.org/rfc/rfc7914 (дата обращения: 21.12.2026).",
    "owasp": "OWASP Foundation. OWASP Top 10:2021 – The Ten Most Critical Web Application Security Risks. — 2021. — URL: https://owasp.org/Top10/ (дата обращения: 21.12.2026).",
    "sse": "MDN Web Docs. Using Server-Sent Events. — URL: https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events (дата обращения: 21.12.2026).",
    "android": "Android Developers. WebView: Building Web Apps in WebView. — URL: https://developer.android.com/develop/ui/views/layout/webapps/webview (дата обращения: 21.12.2026).",
    "pyinstaller": "PyInstaller. PyInstaller Manual. — URL: https://pyinstaller.org/en/stable/ (дата обращения: 21.12.2026).",
    "groq": "Groq. Groq API Documentation. — URL: https://console.groq.com/docs (дата обращения: 21.12.2026).",
    "qwen3": "Qwen Team. Qwen3 Technical Report. — 2025. — arXiv:2505.09388. — URL: https://arxiv.org/abs/2505.09388 (дата обращения: 21.12.2026).",
    "llm_survey": "Zhao W. X., Zhou K., Li J. [et al.]. A Survey of Large Language Models. — 2023. — arXiv:2303.18223. — URL: https://arxiv.org/abs/2303.18223 (дата обращения: 21.12.2026).",
    "dpr": "Karpukhin V., Oğuz B., Min S. [et al.]. Dense Passage Retrieval for Open-Domain Question Answering // Proceedings of EMNLP 2020. — 2020. — P. 6769–6781.",
}

DOC = Document()
CITED: list[str] = []


# ─────────────────────────────────────────────────────────────────────
#  Вспомогательные функции оформления
# ─────────────────────────────────────────────────────────────────────
def set_run_font(run, name: str = "Times New Roman", size: int = 14, bold: bool | None = None, italic: bool = False) -> None:
    run.font.name = name
    run.font.size = Pt(size)
    run.font.color.rgb = RGBColor(0, 0, 0)
    run.font.italic = italic
    if bold is not None:
        run.font.bold = bold
    rpr = run._element.get_or_add_rPr()
    rfonts = rpr.find(qn("w:rFonts"))
    if rfonts is None:
        rfonts = OxmlElement("w:rFonts")
        rpr.append(rfonts)
    for attr in ("w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"):
        rfonts.set(qn(attr), name)


def resolve_citations(text: str) -> str:
    def repl(match: re.Match) -> str:
        keys = [k.strip() for k in match.group(1).split(",") if k.strip()]
        numbers: list[int] = []
        for key in keys:
            if key not in SOURCES:
                raise KeyError(f"Unknown source key: {key}")
            if key not in CITED:
                CITED.append(key)
            numbers.append(CITED.index(key) + 1)
        return "[" + ", ".join(str(n) for n in numbers) + "]"

    return re.sub(r"\[\[([^\]]+)\]\]", repl, text)


def add_rich_runs(paragraph, text: str, size: int = 14, base_bold: bool = False) -> None:
    text = resolve_citations(text)
    parts = re.split(r"(\*\*.*?\*\*|`[^`]*`)", text)
    for part in parts:
        if not part:
            continue
        if part.startswith("**") and part.endswith("**"):
            run = paragraph.add_run(part[2:-2])
            set_run_font(run, "Times New Roman", size, bold=True)
        elif part.startswith("`") and part.endswith("`"):
            run = paragraph.add_run(part[1:-1])
            set_run_font(run, "Consolas", max(10, size - 2), bold=base_bold)
        else:
            run = paragraph.add_run(part)
            set_run_font(run, "Times New Roman", size, bold=base_bold)


def configure_styles() -> None:
    normal = DOC.styles["Normal"]
    normal.font.name = "Times New Roman"
    normal.font.size = Pt(14)
    normal.font.color.rgb = RGBColor(0, 0, 0)
    rpr = normal.element.get_or_add_rPr()
    rfonts = rpr.find(qn("w:rFonts"))
    if rfonts is None:
        rfonts = OxmlElement("w:rFonts")
        rpr.append(rfonts)
    for attr in ("w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"):
        rfonts.set(qn(attr), "Times New Roman")
    pf = normal.paragraph_format
    pf.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    pf.first_line_indent = Cm(1.25)
    pf.left_indent = Cm(0)
    pf.right_indent = Cm(0)
    pf.line_spacing = 1.5
    pf.space_before = Pt(0)
    pf.space_after = Pt(0)
    pf.widow_control = True

    for name, before, after, align in (
        ("Heading 1", 0, 12, WD_ALIGN_PARAGRAPH.CENTER),
        ("Heading 2", 12, 6, WD_ALIGN_PARAGRAPH.LEFT),
    ):
        style = DOC.styles[name]
        style.font.name = "Times New Roman"
        style.font.size = Pt(14)
        style.font.bold = True
        style.font.italic = False
        style.font.color.rgb = RGBColor(0, 0, 0)
        srpr = style.element.get_or_add_rPr()
        sf = srpr.find(qn("w:rFonts"))
        if sf is None:
            sf = OxmlElement("w:rFonts")
            srpr.append(sf)
        for attr in ("w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"):
            sf.set(qn(attr), "Times New Roman")
        spf = style.paragraph_format
        spf.alignment = align
        spf.first_line_indent = Cm(0)
        spf.left_indent = Cm(0)
        spf.right_indent = Cm(0)
        spf.line_spacing = 1.5
        spf.space_before = Pt(before)
        spf.space_after = Pt(after)
        spf.keep_with_next = True
        spf.keep_together = True


def add_field(paragraph, instruction: str, placeholder: str, font_name: str, size: int, dirty: bool = False) -> None:
    """Вставляет поле Word (PAGE, TOC) отдельными run'ами: begin, instrText, separate, результат, end."""
    begin_run = paragraph.add_run()
    set_run_font(begin_run, font_name, size)
    fld_begin = OxmlElement("w:fldChar")
    fld_begin.set(qn("w:fldCharType"), "begin")
    if dirty:
        fld_begin.set(qn("w:dirty"), "true")
    begin_run._r.append(fld_begin)

    instr_run = paragraph.add_run()
    set_run_font(instr_run, font_name, size)
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = instruction
    instr_run._r.append(instr)

    sep_run = paragraph.add_run()
    set_run_font(sep_run, font_name, size)
    fld_sep = OxmlElement("w:fldChar")
    fld_sep.set(qn("w:fldCharType"), "separate")
    sep_run._r.append(fld_sep)

    result_run = paragraph.add_run(placeholder)
    set_run_font(result_run, font_name, size)

    end_run = paragraph.add_run()
    set_run_font(end_run, font_name, size)
    fld_end = OxmlElement("w:fldChar")
    fld_end.set(qn("w:fldCharType"), "end")
    end_run._r.append(fld_end)


def setup_document() -> None:
    section = DOC.sections[0]
    section.orientation = WD_ORIENT.PORTRAIT
    section.page_width = Cm(21.0)
    section.page_height = Cm(29.7)
    section.left_margin = Cm(3.0)
    section.right_margin = Cm(1.5)
    section.top_margin = Cm(2.0)
    section.bottom_margin = Cm(2.0)
    section.header_distance = Cm(1.0)
    section.footer_distance = Cm(1.0)
    section.different_first_page_header_footer = True

    footer_p = section.footer.paragraphs[0]
    footer_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    footer_p.paragraph_format.first_line_indent = Cm(0)
    footer_p.paragraph_format.space_before = Pt(0)
    footer_p.paragraph_format.space_after = Pt(0)
    footer_p.paragraph_format.line_spacing = 1.0

    add_field(footer_p, " PAGE ", "2", "Times New Roman", 12)

    # первая страница (титульный лист) — без номера
    first_footer = section.first_page_footer.paragraphs[0]
    first_footer.text = ""

    settings = DOC.settings.element
    update = OxmlElement("w:updateFields")
    update.set(qn("w:val"), "true")
    settings.append(update)


def para(text: str = "", indent: bool = True, align=WD_ALIGN_PARAGRAPH.JUSTIFY, size: int = 14,
         bold: bool = False, space_before: int = 0, space_after: int = 0, line_spacing: float = 1.5,
         keep_with_next: bool = False, left_indent: float | None = None) -> "Paragraph":
    p = DOC.add_paragraph()
    pf = p.paragraph_format
    pf.alignment = align
    pf.first_line_indent = Cm(1.25) if indent else Cm(0)
    if left_indent is not None:
        pf.left_indent = Cm(left_indent)
    pf.line_spacing = line_spacing
    pf.space_before = Pt(space_before)
    pf.space_after = Pt(space_after)
    pf.keep_with_next = keep_with_next
    if text:
        add_rich_runs(p, text, size=size, base_bold=bold)
    return p


def bullet(text: str) -> None:
    para("– " + text, indent=True)


def heading1(text: str, page_break: bool = True) -> None:
    p = DOC.add_paragraph(style="Heading 1")
    p.paragraph_format.page_break_before = page_break
    run = p.add_run(text.upper())
    set_run_font(run, "Times New Roman", 14, bold=True)


def heading2(text: str) -> None:
    p = DOC.add_paragraph(style="Heading 2")
    run = p.add_run(text)
    set_run_font(run, "Times New Roman", 14, bold=True)


def add_table(caption: str, headers: list[str], rows: list[list[str]], widths: list[float], font_size: int = 12) -> None:
    cap = DOC.add_paragraph()
    cap.paragraph_format.first_line_indent = Cm(0)
    cap.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT
    cap.paragraph_format.line_spacing = 1.0
    cap.paragraph_format.space_before = Pt(6)
    cap.paragraph_format.space_after = Pt(3)
    cap.paragraph_format.keep_with_next = True
    run = cap.add_run(resolve_citations(caption))
    set_run_font(run, "Times New Roman", 12, bold=False)

    table = DOC.add_table(rows=1, cols=len(headers))
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    tbl_pr = table._tbl.tblPr
    layout = OxmlElement("w:tblLayout")
    layout.set(qn("w:type"), "fixed")
    tbl_pr.append(layout)

    # ширины столбцов
    for i, width in enumerate(widths):
        table.columns[i].width = Cm(width)

    def style_cell(cell, text: str, bold: bool = False, align=WD_ALIGN_PARAGRAPH.LEFT) -> None:
        cell.width = Cm(widths[table._cells.index(cell) % len(widths)]) if False else cell.width
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        p = cell.paragraphs[0]
        p.paragraph_format.first_line_indent = Cm(0)
        p.paragraph_format.left_indent = Cm(0)
        p.paragraph_format.right_indent = Cm(0)
        p.paragraph_format.line_spacing = 1.0
        p.paragraph_format.space_before = Pt(1)
        p.paragraph_format.space_after = Pt(1)
        p.alignment = align
        add_rich_runs(p, text, size=font_size, base_bold=bold)

    header_row = table.rows[0]
    tr_pr = header_row._tr.get_or_add_trPr()
    tbl_header = OxmlElement("w:tblHeader")
    tbl_header.set(qn("w:val"), "true")
    tr_pr.append(tbl_header)
    for i, header in enumerate(headers):
        cell = header_row.cells[i]
        cell.width = Cm(widths[i])
        style_cell(cell, header, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER)
        shading = OxmlElement("w:shd")
        shading.set(qn("w:val"), "clear")
        shading.set(qn("w:color"), "auto")
        shading.set(qn("w:fill"), "E7F1DD")
        cell._tc.get_or_add_tcPr().append(shading)

    for row in rows:
        cells = table.add_row().cells
        for i, value in enumerate(row):
            cells[i].width = Cm(widths[i])
            style_cell(cells[i], str(value))
    after = DOC.add_paragraph()
    after.paragraph_format.space_before = Pt(0)
    after.paragraph_format.space_after = Pt(0)
    after.paragraph_format.line_spacing = 1.0
    after.paragraph_format.first_line_indent = Cm(0)


def add_figure(filename: str, caption: str, width_cm: float = 16.0) -> None:
    p = DOC.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.first_line_indent = Cm(0)
    p.paragraph_format.line_spacing = 1.0
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.keep_with_next = True
    run = p.add_run()
    run.add_picture(str(ASSETS / filename), width=Cm(width_cm))
    cap = DOC.add_paragraph()
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cap.paragraph_format.first_line_indent = Cm(0)
    cap.paragraph_format.line_spacing = 1.0
    cap.paragraph_format.space_before = Pt(0)
    cap.paragraph_format.space_after = Pt(10)
    run = cap.add_run(caption)
    set_run_font(run, "Times New Roman", 12, bold=False)


def add_listing(caption: str, code: str) -> None:
    cap = DOC.add_paragraph()
    cap.paragraph_format.first_line_indent = Cm(0)
    cap.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT
    cap.paragraph_format.line_spacing = 1.0
    cap.paragraph_format.space_before = Pt(6)
    cap.paragraph_format.space_after = Pt(2)
    cap.paragraph_format.keep_with_next = True
    run = cap.add_run(caption)
    set_run_font(run, "Times New Roman", 12, bold=False)

    p = DOC.add_paragraph()
    pf = p.paragraph_format
    pf.first_line_indent = Cm(0)
    pf.left_indent = Cm(0.3)
    pf.right_indent = Cm(0)
    pf.line_spacing = 1.0
    pf.space_before = Pt(0)
    pf.space_after = Pt(8)
    pf.keep_together = True
    lines = code.strip("\n").splitlines()
    for idx, line in enumerate(lines):
        run = p.add_run(line if line else " ")
        set_run_font(run, "Consolas", 10)
        if idx < len(lines) - 1:
            run.add_break()


# ─────────────────────────────────────────────────────────────────────
#  Титульный лист, содержание
# ─────────────────────────────────────────────────────────────────────
def build_title_page() -> None:
    def line(text: str, size: int = 14, bold: bool = False, before: int = 0, after: int = 0, spacing: float = 1.15) -> None:
        p = DOC.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.first_line_indent = Cm(0)
        p.paragraph_format.line_spacing = spacing
        p.paragraph_format.space_before = Pt(before)
        p.paragraph_format.space_after = Pt(after)
        run = p.add_run(text)
        set_run_font(run, "Times New Roman", size, bold=bold)

    line("МИНИСТЕРСТВО НАУКИ И ВЫСШЕГО ОБРАЗОВАНИЯ РЕСПУБЛИКИ КАЗАХСТАН", 12, True)
    line("МЕЖДУНАРОДНЫЙ УНИВЕРСИТЕТ АСТАНА", 14, True, before=6)
    line("Высшая школа информационных технологий и инженерии", 13, False, before=2)
    line("Образовательная программа «6В06102 – Информационные системы и технологии»", 12, False, before=2)
    for _ in range(5):
        line("", 12)
    line("ИТОГОВЫЙ ИНДИВИДУАЛЬНЫЙ ОТЧЁТ", 16, True)
    line("по дисциплине «IT-проект»", 14, False, before=2)
    line("на тему:", 14, False, before=10)
    line("«DomControl — цифровая платформа управления жилыми комплексами на Python + PySide6 с ИИ-помощником»", 16, True, before=4)
    for _ in range(4):
        line("", 12)

    p = DOC.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.left_indent = Cm(8.2)
    p.paragraph_format.first_line_indent = Cm(0)
    p.paragraph_format.line_spacing = 1.15
    p.paragraph_format.space_after = Pt(0)
    for text, bold in [
        ("Выполнил:", True),
        ("студент группы ИС-24Б", False),
        ("Усик Евгений", True),
        ("Роль: Backend / Python-разработчик", False),
        ("", False),
        ("Проверил(а):", True),
        ("старший преподаватель", False),
        ("Мусабеков А.К.", False),
    ]:
        run = p.add_run(text + "\n")
        set_run_font(run, "Times New Roman", 13, bold=bold)

    for _ in range(3):
        line("", 12)
    line("Астана, 2026", 14, False)

    # содержание
    p = DOC.add_paragraph()
    p.paragraph_format.page_break_before = True
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.first_line_indent = Cm(0)
    p.paragraph_format.line_spacing = 1.5
    p.paragraph_format.space_after = Pt(12)
    run = p.add_run("СОДЕРЖАНИЕ")
    set_run_font(run, "Times New Roman", 14, bold=True)

    toc_p = DOC.add_paragraph()
    toc_p.paragraph_format.first_line_indent = Cm(0)
    toc_p.paragraph_format.line_spacing = 1.15
    toc_p.paragraph_format.space_before = Pt(0)
    toc_p.paragraph_format.space_after = Pt(0)
    add_field(
        toc_p,
        ' TOC \\o "1-2" \\h \\z \\u ',
        "Содержание обновляется в Word: выделите поле и нажмите F9 (или Ctrl+A, затем F9).",
        "Times New Roman",
        12,
        dirty=True,
    )


# ─────────────────────────────────────────────────────────────────────
#  ВВЕДЕНИЕ
# ─────────────────────────────────────────────────────────────────────
def build_intro() -> None:
    heading1("ВВЕДЕНИЕ")
    para("Цифровизация жилищно-коммунальной сферы является устойчивым направлением развития современных городов. Государственная программа «Цифровой Казахстан» и концепция Smart City ориентируют управляющие компании на переход от разрозненного учёта к единым цифровым платформам с прозрачными начислениями и удобными каналами взаимодействия с жителями [[digital_kz]]. Значительная часть управляющих организаций до сих пор использует электронные таблицы и мессенджеры, что приводит к задержкам и потере информации.")
    para("Актуальность темы обусловлена необходимостью объединить заявки, финансы, показания счётчиков, парковку, уборку, объявления и коммуникации в одном продукте, доступном с компьютера и мобильного устройства. Основное настольное приложение должно быть разработано на Python с использованием PySide6 [[python, qt]]. Дополнительный фактор актуальности — применение языковых моделей, способных отвечать на вопросы пользователя по актуальному контексту базы данных жилого комплекса.")
    para("Существующая проблема заключается в том, что данные распределены между разными каналами, не синхронизируются между устройствами и не используются для интеллектуальной помощи. Государственные порталы и коммерческие учётные системы решают отдельные задачи, но не предоставляют единого ролевого пространства с Python-клиентом и ИИ-помощником, опирающимся на реальные показатели жилого комплекса.")
    para("Цель работы — спроектировать и реализовать цифровую платформу DomControl, основным приложением которой является настольный клиент на Python + PySide6, работающий с общей базой Neon PostgreSQL и ИИ-помощником. Общие задачи: проанализировать предметную область и аналоги; сформулировать требования; обосновать технологии и архитектуру; спроектировать базу данных и API; реализовать веб-версию, Android-приложение и Python-клиент; интегрировать ИИ; выполнить тестирование и развёртывание.")
    para("Индивидуальные задачи автора: спроектировать модель данных и серверную логику REST API; реализовать аутентификацию, права и синхронизацию; разработать основное приложение на Python + PySide6 для семи ролей; подключить ИИ-помощника через Groq API с локальным резервом; собрать Windows-приложение и Android-пакет, развернуть сайт и API, провести тестирование и документирование.")
    para("Объект исследования — процесс управления жилым комплексом и цифрового взаимодействия управляющей компании с жителями. Предмет — методы и программные средства создания кроссплатформенной платформы: Python и PySide6, облачный API, PostgreSQL и контекстная интеграция языковых моделей.")
    para("Методы исследования: анализ предметной области, сравнительный анализ аналогов, системное и объектно-ориентированное моделирование, проектирование реляционной базы данных, клиент-серверная разработка, функциональное тестирование. Практическая значимость состоит в создании готового продукта с HTTPS-сайтом, сборками для Windows и Android, общей базой данных и ИИ-помощником.")
    para("Ожидаемые результаты: работающая платформа для семи ролей, основное приложение на Python + PySide6, синхронизированное с сайтом и Android через Neon, ИИ-помощник по данным ЖК, результаты тестирования и документация. Отчёт включает введение, две главы, выводы, заключение, список источников и четыре приложения.")


# ─────────────────────────────────────────────────────────────────────
#  ГЛАВА 1
# ─────────────────────────────────────────────────────────────────────
def build_chapter1() -> None:
    heading1("ГЛАВА 1. ТЕОРЕТИЧЕСКИЕ ОСНОВЫ РАЗРАБОТКИ ПРОГРАММНОГО ПРОДУКТА")
    heading2("1.1 Анализ предметной области и актуальность проекта")
    para("Жилой комплекс — территориально обособленная группа многоквартирных домов и объектов инфраструктуры, управление которыми осуществляет управляющая компания. К основным процессам относятся обработка обращений жителей, начисление и сбор платежей, учёт показаний приборов, обслуживание парковки и мест общего пользования, публикация объявлений и коммуникация с собственниками. Участниками процессов выступают жители, диспетчеры, технические сотрудники, бухгалтеры, управляющие, руководители и администраторы платформы.")
    para("Современное состояние предметной области характеризуется переходом от локальных учётных систем к облачным сервисам и мобильным кабинетам. Жители ожидают возможности передать показания, оплатить счёт и создать заявку без посещения офиса, а сотрудники нуждаются в единой очереди обращений, истории изменений и разграничении доступа. Возможности автоматизации связаны с облачной базой данных, ролевой моделью, синхронизацией, отчётами и интеллектуальными ассистентами; перспективное направление — аналитика и прогнозирование задолженности.")
    para("Разрозненные каналы порождают повторные обращения, затягивание сроков и ошибки в начислениях. Разработка собственного продукта обоснована необходимостью получить единое ядро данных, независимое от закрытых экосистем, обеспечить требование к основному приложению на Python + PySide6 [[python, qt]] и создать основу для ИИ-функций. DomControl объединяет операционный учёт и интеллектуальную помощь в воспроизводимой архитектуре.")

    heading2("1.2 Анализ существующих решений и аналогов")
    para("Исследованы три класса решений: государственный портал, коммерческая учётная система и экосистемный сервис для собственников недвижимости.")
    para("**ГИС ЖКХ** (dom.gosuslugi.ru) — государственная система раскрытия информации, приёма показаний, платежей и обращений. Аудитория — жители, управляющие организации и органы власти. Преимущества: законодательная значимость и широкий охват. Ограничения: перегруженный интерфейс, отсутствие управления внутренними процессами УК (распределение заявок, парковка, уборка) и ИИ-помощника по данным конкретного ЖК.")
    para("**1С:Расчет квартплаты и бухгалтерия ЖКХ** — учётное решение для начислений, лицевых счетов и отчётности. Аудитория — бухгалтеры и расчётные центры. Преимущество — глубокая проработка финансового контура. Ограничения: привязка к платформе 1С, отсутствие кроссплатформенного клиента на Python, ограниченный мобильный кабинет жителя и отсутствие встроенного ИИ.")
    para("**DomClick** (domclick.ru) — экосистемный сервис для платежей, заявок и коммуникации собственников с УК. Преимущества: современный интерфейс и мобильные приложения. Ограничения: привязка к экосистеме банка, закрытость процессов УК, отсутствие настраиваемой матрицы прав и настольного приложения на Python + PySide6.")
    para("Сравнительный анализ решений и собственного продукта приведён в таблице 1.1.")
    add_table(
        "Таблица 1.1 – Сравнительный анализ существующих решений и DomControl",
        ["Критерий", "ГИС ЖКХ", "1С:РКБ ЖКХ", "DomClick", "DomControl"],
        [
            ["Назначение", "Раскрытие информации, платежи, обращения", "Начисления и бухгалтерский учёт ЖКХ", "Сервисы для собственников недвижимости", "Единая платформа управления ЖК"],
            ["Аудитория", "Жители, УК, органы власти", "Расчётные центры, бухгалтеры", "Собственники, покупатели жилья", "7 ролей: от жителя до суперадмина"],
            ["Общая база и синхронизация", "Государственная база", "Локальная база 1С", "Облачная экосистема", "Neon PostgreSQL для сайта, Android и Python"],
            ["Основное приложение", "Веб-портал", "Толстый клиент 1С", "Веб и мобильные приложения", "Python 3 + PySide6, а также сайт и Android"],
            ["ИИ-помощник по данным ЖК", "Не предусмотрен", "Не предусмотрен", "Ограниченный чат", "Groq Qwen 3.8 27B + локальный fallback"],
            ["Гибкая матрица прав", "Ограничена ролями портала", "Настраивается в 1С", "Закрыта", "Редактируется в интерфейсе и хранится в БД"],
            ["Языки интерфейса", "Русский, казахский", "Русский", "Русский", "Русский и казахский (веб/Android), ИИ на двух языках"],
        ],
        [3.1, 3.0, 3.0, 3.0, 4.4],
        font_size=12,
    )
    para("Анализ таблицы 1.1 показывает, что аналоги закрывают отдельные группы задач, но не объединяют операционный учёт, Python-клиент, общую базу и контекстного ИИ-помощника. Отличительные особенности DomControl: единая облачная модель данных; основное приложение на Python + PySide6; семь ролей с редактируемой матрицей прав; ИИ-помощник по актуальным данным ЖК; открытая архитектура для развёртывания и развития.")

    heading2("1.3 Постановка задачи и требования к системе")
    para("Назначение системы DomControl — автоматизация управления жилым комплексом и информационное обеспечение всех участников процесса. Категории пользователей и их основные сценарии представлены в таблице 1.2.")
    add_table(
        "Таблица 1.2 – Роли пользователей и основные сценарии",
        ["Роль", "Основные сценарии", "Область данных"],
        [
            ["Житель", "Создание заявок, оплата счетов, квитанция, показания, объявления, чат, ИИ-помощник", "Собственные заявки, счета, показания и общие объявления"],
            ["Технический сотрудник", "Просмотр назначенных заданий, смена статуса, ожидание материалов, завершение работ", "Заявки своего ЖК и назначенные на него"],
            ["Диспетчер", "Приём обращений, назначение исполнителей, контроль новых и срочных заявок", "Заявки своего ЖК, чат, уведомления"],
            ["Бухгалтер", "Начисления, оплаты, задолженности, тарифы и отчёты", "Финансовые данные своего ЖК"],
            ["Управляющий ЖК", "Заявки, жители и сотрудники, парковка, уборка, объявления, отчёты, ИИ-помощник", "Все данные своего жилого комплекса"],
            ["Руководитель УК", "Обзор компании, показатели ЖК, отчёты, сотрудники и жители", "Данные всех жилых комплексов компании"],
            ["Суперадминистратор", "Пользователи, роли и права, отчёты, журнал работ, настройки платформы", "Все данные платформы"],
        ],
        [3.4, 7.6, 5.5],
        font_size=12,
    )
    para("Входные данные: учётные данные, заявки, начисления и платежи, показания счётчиков, статусы парковки и уборки, объявления, сообщения, изменения прав и запросы к ИИ. Выходные данные: дашборды и KPI, списки и карточки заявок, финансовые отчёты, квитанции, уведомления, ответы чата и ИИ, экспортируемые CSV-файлы. Процессы обработки включают аутентификацию, выборку по роли и ЖК, изменение состояния с записью истории, пересчёт KPI, версионирование и обработку запроса к модели. Ограничения: демонстрационные платежи, необходимость интернета, лимиты бесплатного тарифа Groq; ИИ-помощник только консультирует.")
    para("Функциональные требования:")
    bullet("ФТ-01 — аутентификация, регистрация жителя и хранение паролей в виде scrypt-хешей.")
    bullet("ФТ-02 — семь ролей и редактируемая матрица прав, сохраняемая в базе данных.")
    bullet("ФТ-03 — единая база Neon PostgreSQL для сайта, Android и основного Python-приложения.")
    bullet("ФТ-04 — синхронизация: SSE для веб-версии и веб-интерфейса в основном приложении, обновление данных без перезагрузки.")
    bullet("ФТ-05 — заявки: создание, назначение исполнителя, смена статуса, история действий.")
    bullet("ФТ-06 — финансы: начисления, демо-оплата, задолженности, квитанция, отчёты.")
    bullet("ФТ-07 — показания счётчиков с расчётом расхода и стоимости по тарифам.")
    bullet("ФТ-08 — парковка и уборка: схемы, статусы, назначение исполнителей.")
    bullet("ФТ-09 — объявления, уведомления, общий чат и личные диалоги с отправителем.")
    bullet("ФТ-10 — пользователи: добавление жителей, смена ролей, профиль и пароль.")
    bullet("ФТ-11 — ИИ-помощник по данным Neon на русском и казахском языках с локальным резервом.")
    bullet("ФТ-12 — сборки: веб-сайт, Android APK и Windows-приложение на Python + PySide6.")
    para("Нефункциональные характеристики: надёжность обеспечивается транзакционной СУБД, пулом соединений, обработкой ошибок и каскадом ИИ-провайдеров; безопасность — scrypt, подписанными JWT, серверной проверкой ролей и хранением ключей в переменных окружения [[owasp]]; производительность — таймаутом ИИ 20 с, выборкой bootstrap по роли и автообновлением 15 с; удобство — двумя темами, быстрым демо-входом и адаптацией к небольшим экранам; масштабируемость — serverless-функциями, управляемым PostgreSQL и единым API.")

    heading2("1.4 Теоретические основы методов и технологий")
    para("Клиент-серверное взаимодействие организовано по стилю REST: ресурсы представлены URI, операции выполняются методами HTTP, обмен идёт в JSON, а состояние не хранится на сервере между запросами [[fielding]]. Это позволяет независимо развивать веб-версию, Android-клиент и основное приложение на Python + PySide6 [[python, qt]].")
    para("Оболочка настольного приложения построена на событийно-ориентированной модели Qt: сигналы и слоты связывают загрузку страницы, заголовок окна, горячие клавиши и обработку скачиваний [[summerfield]]. Основное окно PySide6 использует QtWebView с системным Microsoft Edge WebView2 и отображает единый веб-интерфейс DomControl, поэтому дизайн совпадает с сайтом и прежней настольной версией, а тяжёлый браузерный движок Chromium в сборку не включается.")
    para("Данные хранятся в PostgreSQL, поддерживающем транзакции ACID, целостность, JSONB и SQL-агрегацию [[postgres]]. Реляционная модель основана на отношении, кортеже и атрибуте [[codd]]; выделены сущности пользователей, заявок, счетов, платежей, показаний, уведомлений, парковки, уборки, объявлений, диалогов и сообщений. Гибкие структуры (услуги счёта, история заявки, комментарии, фотографии) хранятся в JSONB.")
    para("Безопасность основана на трёх механизмах: scrypt с индивидуальной солью для паролей [[scrypt]]; JWT с подписью HMAC-SHA-256 и проверкой за постоянное время [[jwt]]; серверная проверка роли и жилого комплекса, а также хранение ключей внешних сервисов только на сервере в соответствии с OWASP [[owasp]].")
    para("Синхронизация веб-версии и веб-интерфейса внутри основного приложения построена на Server-Sent Events [[sse]]: сервер вычисляет версию состояния как MD5-хеш агрегированных строк ключевых таблиц, и при её изменении клиент перезагружает bootstrap-данные. Python-оболочка при этом управляет окном, сессией WebView2, горячими клавишами и обработкой скачиваний.")
    para("Основу ИИ-подсистемы составляют большие языковые модели, выполняющие инструкции в формате диалога [[llm_survey]]. Используется Qwen 3.8 27B через Groq API [[qwen3, groq]]. Поскольку модель не имеет доступа к базе, применяется контекстное дополнение: из bootstrap-выборки формируется описание заявок, счетов, парковки, уборки, объявлений и показаний, добавляемое к системной инструкции. Приём близок к генерации с дополнением из внешнего источника знаний [[dpr]]. Температура равна 0,3, ответ ограничен 600 токенами, история — восемью репликами.")
    para("Перечисленные методы соотносятся со всеми 17 индивидуальными требованиями: аутентификация и права опираются на scrypt, JWT и RBAC; общая база и синхронизация — на PostgreSQL, SSE и версионирование; функциональные модули — на REST и транзакции; кроссплатформенность — на единый API, Python/PySide6, React и WebView; ИИ — на контекстное дополнение и каскад провайдеров. Реализация требований рассмотрена в подразделе 2.3.")

    heading2("1.5 Сравнительный анализ и выбор технологий")
    para("Выбор библиотеки графического интерфейса для основного приложения является ключевым решением. Сравнение PySide6, PyQt6, Tkinter и Kivy приведено в таблице 1.3.")
    add_table(
        "Таблица 1.3 – Сравнение библиотек графического интерфейса",
        ["Критерий", "PySide6", "PyQt6", "Tkinter", "Kivy"],
        [
            ["Лицензия", "LGPL, официальная поддержка Qt", "GPL / коммерческая", "PSF", "MIT"],
            ["Внешний вид и QSS", "Современные виджеты, таблицы, стили", "Современные виджеты, стили", "Базовые виджеты, ограниченные стили", "Собственный язык разметки"],
            ["Веб-интерфейс", "QtWebView + системный WebView2, сигналы и слоты", "QtWebEngine или QThread", "Нет встроенного браузера", "WebView через сторонние модули"],
            ["Порог входа", "Средний, официальная документация [[qt]]", "Средний", "Низкий", "Средний"],
            ["Выбор", "Выбрано для основного приложения", "Лицензионные ограничения", "Недостаточная выразительность", "Ориентация на мобильные интерфейсы"],
        ],
        [3.0, 3.8, 3.2, 3.3, 3.2],
        font_size=12,
    )
    para("PySide6 — официальная привязка Qt для Python с лицензией LGPL, предоставляющая виджеты, окна, QtWebView и сигналы [[qt]]. Компонент QtWebView использует системный Microsoft Edge WebView2, что позволило сохранить единый веб-дизайн в нативном окне Python и не включать в сборку тяжёлый Chromium; резервный полностью нативный режим (`--native`) также сохранён. Tkinter проще, но не имеет встроенного браузера, Kivy ориентирован на мобильные приложения, а лицензия PyQt6 менее удобна для учебного проекта.")
    para("Выбор СУБД определялся необходимостью совместной работы нескольких клиентов и облачного развёртывания. В таблице 1.4 сопоставлены SQLite, MySQL и PostgreSQL (Neon).")
    add_table(
        "Таблица 1.4 – Сравнение вариантов хранения данных",
        ["Критерий", "SQLite", "MySQL", "PostgreSQL (Neon)"],
        [
            ["Модель развёртывания", "Локальный файл", "Собственный сервер", "Управляемый serverless-сервис [[neon]]"],
            ["Совместная работа", "Затруднена", "Возможна", "Встроена, общая база для всех клиентов"],
            ["JSONB и сложные запросы", "Ограниченно", "Поддерживается частично", "Полноценные JSONB, CTE, агрегаты"],
            ["Резервирование и ветвление", "Копирование файла", "Настройка вручную", "Ветки и мгновенное восстановление Neon"],
            ["Выбор", "Не подходит для мультиклиентности", "Требует администрирования", "Выбрано для DomControl"],
        ],
        [3.4, 3.3, 3.6, 6.2],
        font_size=12,
    )
    para("Neon PostgreSQL обеспечивает общую базу для всех клиентов, пул соединений и автоматическое масштабирование функций [[neon, postgres]]. Облачный API реализован на TypeScript и Hono [[ts, hono]], что даёт интеграцию с базой и единый язык с веб-интерфейсом; основное пользовательское приложение при этом остаётся на Python + PySide6. Веб-версия создана на React 19 [[react]] и размещена на Vercel [[vercel]], Android-клиент использует Java и WebView [[android]], Windows-сборка формируется PyInstaller [[pyinstaller]].")
    para("Для ИИ-подсистемы рассмотрены пять вариантов (таблица 1.5).")
    add_table(
        "Таблица 1.5 – Сравнение вариантов ИИ-интеграции",
        ["Вариант", "Преимущества", "Ограничения", "Решение в проекте"],
        [
            ["Neon AI Gateway", "Единый шлюз, ключи управляются Neon", "Требуются AI-кредиты", "Первый в каскаде, gpt-5-mini"],
            ["Groq API", "Высокая скорость, бесплатный лимит", "Ограничения бесплатного тарифа", "Основной провайдер, Qwen 3.8 27B [[groq]]"],
            ["OpenRouter", "Доступ к бесплатным моделям :free", "Очереди и изменчивость каталога", "Третий в каскаде"],
            ["Google Gemini", "Бесплатный тариф, стабильное качество", "Требуется отдельный ключ", "Четвёртый в каскаде"],
            ["Локальный ассистент", "Работает без сети и ключей", "Отвечает по правилам, а не моделью", "Резервный режим, source = local"],
        ],
        [3.1, 4.2, 3.6, 5.5],
        font_size=12,
    )
    para("Выбран каскадный подход: сервер последовательно пробует Neon AI Gateway, Groq, OpenRouter и Gemini, а при неудаче формирует ответ локальным ассистентом по данным bootstrap. Это обеспечивает отказоустойчивость и разные режимы интеграции LLM. В текущей конфигурации используется Groq с моделью `qwen/qwen3.8-27b` [[qwen3]]; ключ хранится только в переменных окружения функции.")

    heading2("1.6 Теоретические основы архитектуры системы")
    para("Архитектура DomControl относится к многоклиентским клиент-серверным системам с облачным API и управляемой реляционной базой. В отличие от монолита, такое разделение позволяет использовать единый серверный контур для веб-версии, Android-приложения и основного приложения на Python + PySide6. Обобщённая схема взаимодействия представлена на рисунке 1.1.")
    add_figure("fig_1_1_concept.png", "Рисунок 1.1 – Обобщённая схема клиент-серверного взаимодействия платформы DomControl", 15.4)
    para("Клиентский уровень образуют три приложения: Python + PySide6 (окно QtWebView/WebView2 с единым веб-интерфейсом, настройки, загрузки), веб-версия React (браузер, мобильный интерфейс жителя, PWA) и Android на Java (WebView и мост сохранения квитанций). Все клиенты обращаются к API по HTTPS с JWT в заголовке Authorization.")
    para("Серверный уровень на Neon Functions (Hono, TypeScript) включает аутентификацию, bootstrap, маршруты заявок, счетов, платежей, показаний, парковки, уборки, объявлений, сообщений, пользователей и прав, ИИ-эндпоинт и SSE. Данные хранятся в Neon PostgreSQL (14 таблиц, JSONB). Внешний Groq вызывается только сервером, что исключает компрометацию ключа. Синхронизация веб-клиента использует SSE, настольного — фоновый bootstrap и ручное обновление. Безопасность обеспечивается проверкой прав, параметризованными SQL-запросами, scrypt и разделением секретов; масштабируемость — serverless-функциями, ветвлением базы и независимым развёртыванием клиентов.")

    heading2("1.7 Теоретическое обоснование применения ИИ")
    para("ИИ-помощник предназначен для ответов на естественно-языковые вопросы пользователей о состоянии жилого комплекса: количестве активных заявок, задолженности, парковочных местах, заданиях уборки, объявлениях и показаниях. В отличие от универсального чат-бота, помощник получает персонализированный контекст, сформированный из базы данных с учётом роли и жилого комплекса пользователя. Схема обработки запроса приведена на рисунке 1.2.")
    add_figure("fig_1_2_ai_flow.png", "Рисунок 1.2 – Схема обработки запроса ИИ-помощника", 15.4)
    para("Входные данные — сообщение, история последних восьми реплик и язык ответа. Сервер выполняет bootstrap, формирует описание данных и системную инструкцию, запрещающую выдумывать факты. Запрос передаётся каскаду провайдеров (Neon AI Gateway, Groq, OpenRouter, Gemini). При успехе возвращаются текст, источник `gateway` и имя модели; при неудаче локальный ассистент по ключевым словам формирует ответ по тем же данным с источником `local`.")
    para("Ограничения: модель может ошибаться, бесплатный тариф Groq имеет лимиты, качество зависит от полноты контекста. Для снижения рисков применяются низкая температура, ограничение объёма, передача только необходимых агрегированных данных, проверка непустоты ответа и детерминированный резерв. Ключи хранятся на сервере, пароли и хеши в контекст не передаются. ИИ-помощник только консультирует и не изменяет данные — решения выполняют пользователи. Практическая ценность заключается в сокращении времени поиска информации и поддержке диспетчера и управляющего.")


def build_chapter1_conclusion() -> None:
    heading1("ВЫВОДЫ ПО ПЕРВОЙ ГЛАВЕ")
    para("В первой главе рассмотрены предметная область управления жилыми комплексами, актуальность цифровизации и необходимость единой платформы. Проведён сравнительный анализ ГИС ЖКХ, 1С:РКБ ЖКХ и DomClick, обоснованы отличительные особенности DomControl. Сформулированы назначение, роли, входные и выходные данные, функциональные и нефункциональные требования. Обоснован выбор Python + PySide6 для основного приложения, PostgreSQL Neon для общей базы данных, React и Android для дополнительных клиентов, а также каскадной ИИ-интеграции с Groq и локальным резервным ассистентом. Теоретические положения создают основу для проектирования и практической реализации, представленных во второй главе.")


# ─────────────────────────────────────────────────────────────────────
#  ГЛАВА 2
# ─────────────────────────────────────────────────────────────────────
def build_chapter2() -> None:
    heading1("ГЛАВА 2. ПРОЕКТИРОВАНИЕ И ПРАКТИЧЕСКАЯ РЕАЛИЗАЦИЯ ПРОГРАММНОГО ПРОДУКТА")
    heading2("2.1 Проектирование архитектуры")
    para("Архитектура DomControl объединяет три клиента, облачный API, общую базу данных и ИИ-подсистему (рисунок 2.1). Основное приложение — настольный клиент на Python 3 и PySide6; сайт и Android-версия используют тот же API и ту же базу.")
    add_figure("fig_2_1_architecture.png", "Рисунок 2.1 – Архитектура программного продукта DomControl", 13.4)
    para("Основное приложение построено по модульному принципу: `main.py` создаёт окно PySide6 с QtWebView/WebView2, загружает единый веб-интерфейс DomControl, сохраняет геометрию окна, обрабатывает горячие клавиши, перехватывает скачивания квитанций и CSV и открывает сохранённые файлы; модули `native_main.py`, `pages.py`, `api.py`, `theme.py`, `widgets.py` образуют резервный полностью нативный режим (`--native`). Состав модулей приведён в таблице 2.1.")
    add_table(
        "Таблица 2.1 – Состав и назначение модулей программного продукта",
        ["Модуль", "Назначение", "Технологии"],
        [
            ["python_app/main.py", "Окно PySide6 + QtWebView/WebView2, настройки, загрузки, горячие клавиши", "Python 3.15, PySide6 6.12, QtWebView"],
            ["python_app/native_main.py, pages.py", "Резервный нативный режим (--native): 15 экранов, QThread, темы", "PySide6 widgets, QSS"],
            ["python_app/api.py, theme.py, widgets.py", "HTTP-клиент и общие компоненты резервного нативного режима", "urllib.request, json, QSS"],
            ["functions/api/index.ts", "Облачный API: auth, bootstrap, CRUD, синхронизация, ИИ", "TypeScript, Hono, Neon Functions"],
            ["src/ (веб-версия)", "Веб-кабинет, мобильный интерфейс жителя, PWA, RU/KZ", "React 19, TypeScript, Vite"],
            ["android/", "Android-клиент WebView и сохранение квитанций", "Java, Gradle, WebView"],
            ["Neon PostgreSQL", "Общая база данных из 14 таблиц", "PostgreSQL, JSONB, SQL"],
        ],
        [4.4, 7.2, 4.8],
        font_size=12,
    )
    para("Навигация строится по ролям: суперадминистратор видит пользователей, права, отчёты и журнал; руководитель УК — заявки, сотрудников, финансы, сообщения и отчёты; управляющий ЖК — заявки, пользователей, финансы, объявления, парковку, уборку, тарифы и отчёты; диспетчер — очереди заявок по статусам, сообщения и уведомления; бухгалтер — начисления, оплаты, задолженности и отчёты; техник — задания по статусам и историю; житель — главную, ИИ-помощника, заявки, показания, платежи, объявления, парковку и чат.")
    para("Диаграмма вариантов использования (рисунок 2.2) связывает акторов с ключевыми сценариями: житель создаёт заявки, оплачивает счета, передаёт показания, общается в чате и задаёт вопросы ИИ; техник и диспетчер обрабатывают задачи; бухгалтер ведёт начисления и отчёты; управляющий управляет инфраструктурой; руководитель и суперадминистратор контролируют показатели, пользователей и права.")
    add_figure("fig_2_2_usecase.png", "Рисунок 2.2 – Диаграмма вариантов использования (Use Case)", 13.4)
    para("Логическая модель базы данных включает 14 таблиц (рисунок 2.3). Центральная сущность `users` связана с заявками, счетами, платежами, показаниями, уведомлениями, обратной связью и диалогами; диалоги связаны с сообщениями. Инфраструктурные сущности (`parking_spaces`, `cleaning_tasks`, `announcements`) и справочники (`role_permissions`, `app_meta`) дополняют модель. Первичные ключи имеют текстовый тип, внешние ключи обеспечивают ссылочную целостность, JSONB используется для услуг счетов, истории заявок, комментариев и фотографий. Полный перечень полей приведён в приложении А.")
    add_figure("fig_2_3_er.png", "Рисунок 2.3 – ER-модель базы данных DomControl", 13.6)
    para("Диаграмма последовательности (рисунок 2.4) показывает обработку вопроса к ИИ: веб-интерфейс в окне QtWebView добавляет сообщение в историю и отправляет POST-запрос к `/api/ai/chat`; сервер получает bootstrap-данные, формирует контекст, обращается к Groq и возвращает ответ, а при ошибке вызывает локальный ассистент. Полученный ответ отрисовывается в чате.")
    add_figure("fig_2_4_sequence_ai.png", "Рисунок 2.4 – Диаграмма последовательности запроса к ИИ-помощнику", 13.4)
    para("Жизненный цикл заявки формализован в виде блок-схемы (рисунок 2.5): после создания заявка отклоняется или принимается с назначением исполнителя; техник переводит её в работу, при необходимости — в ожидание материалов с возвратом в работу; завершённая заявка закрывается, а житель получает уведомление. Переходы фиксируются в истории и учитываются функцией версии состояния.")
    add_figure("fig_2_5_request_flow.png", "Рисунок 2.5 – Блок-схема жизненного цикла заявки", 13.0)

    heading2("2.2 Индивидуальная роль и обязанности")
    para("Проект выполнялся совместно с Сексембаевым Адилем. Индивидуальная роль автора отчёта — Backend / Python-разработчик: серверная логика, база данных, основное приложение на Python + PySide6, ИИ-интеграция, сборка и тестирование. Второй участник отвечал за веб-интерфейс и первоначальный прототип, участвовал в обсуждении сценариев и визуальных решений. Распределение обязанностей приведено в таблице 2.2.")
    add_table(
        "Таблица 2.2 – Распределение индивидуальных обязанностей",
        ["Участник", "Роль", "Компоненты и задачи"],
        [
            ["Усик Евгений", "Backend / Python-разработчик", "Модель данных и API, аутентификация и RBAC, синхронизация, ИИ-помощник, основное приложение Python + PySide6 (QtWebView/WebView2 и резервный нативный режим), сборка Windows/Android, развёртывание, тестирование, документация"],
            ["Сексембаев Адиль", "Frontend-разработчик", "Веб-интерфейс и первоначальный прототип, визуальные решения, обсуждение сценариев, участие в проверке интерфейса"],
        ],
        [3.2, 4.0, 9.2],
        font_size=12,
    )
    para("Последовательность работы автора: анализ требований; проектирование схемы данных и маршрутов API; реализация аутентификации, прав и bootstrap; перенос данных в Neon PostgreSQL; разработка веб-версии и Android-оболочки; создание основного приложения на Python + PySide6 с единым веб-интерфейсом в QtWebView/WebView2 и резервным нативным режимом; интеграция ИИ-помощника; сборка установочных файлов; тестирование и оформление отчёта. Взаимодействие со вторым участником осуществлялось через обсуждение сценариев, демонстрации промежуточных версий и совместную проверку интерфейса.")

    heading2("2.3 Практическая реализация 17 индивидуальных требований")
    para("Ниже по каждому из 17 индивидуальных требований указаны назначение, выполненная работа, применённые технологии, результат и статус. Все требования рассмотрены независимо от степени выполнения; по завершённым работам указан статус «Выполнено». Скриншоты интерфейса и дополнительные листинги приведены на рисунке 2.6 и в приложениях Б и Г.")

    def req(num: int, title: str, body: str, status: str = "Выполнено") -> None:
        para(f"**{num}. {title}.** {body} **Статус: {status}.**", space_before=4)

    req(1, "Аутентификация и разграничение доступа", "Реализованы вход и регистрация жителя, scrypt-хеширование паролей с индивидуальной солью и выдача JWT на 30 дней; подпись HMAC-SHA-256 проверяется сравнением за постоянное время [[jwt, scrypt]]. Маршруты проверяют роль и жилой комплекс. В основном приложении на Python + PySide6 веб-интерфейс открывается в QtWebView/WebView2: доступны вход, демо-вход по семи ролям, регистрация и обработка ошибок (рисунок Б.1). Фрагмент серверной реализации приведён в листинге Г.2.")

    req(2, "Общая база данных для сайта, Android и Windows", "Данные перенесены в управляемый PostgreSQL на Neon: 14 таблиц, пул соединений, транзакционная инициализация схемы и SQL-запросы для всех сущностей [[postgres, neon]]. Сайт, Android и Python-клиент работают с одним API, поэтому изменения сразу доступны остальным ролям. Реализованы bootstrap по роли и ЖК, ограничение справочника пользователей и параметризованные запросы.")
    req(3, "Синхронизация данных между устройствами", "Веб-версия и веб-интерфейс внутри основного приложения используют Server-Sent Events `/api/events`: MD5-хеш агрегированных строк ключевых таблиц сравнивается с предыдущим значением [[sse]]. Python-оболочка QtWebView/WebView2 отображает обновлённые данные, управляет окном и загрузками. Функция формирования версии приведена в листинге Г.1 (приложение Г).")
    req(4, "Личный кабинет жителя", "Житель получает дашборд с оплатой, активными заявками, свободными местами и последними показаниями; создаёт обращения, передаёт показания, оплачивает счета, скачивает квитанцию, читает объявления, смотрит парковку и общается в чате. В веб-версии есть отдельный мобильный интерфейс, в Android — WebView с мостом сохранения квитанций.")
    req(5, "Управление заявками и жизненным циклом", "Реализованы создание заявки, назначение исполнителя, смена статуса, история в JSONB и уведомления. Диспетчер и управляющий видят обращения своего ЖК, техник — назначенные и новые задания, житель — только свои. В интерфейсе сайта и приложения доступны представления «Все заявки», «Новые», «Срочные», «В работе», «Ожидают материалов», «Выполненные» и диалог редактирования.")
    req(6, "Ролевые панели управления", "Для семи ролей созданы дашборды с KPI по реальным данным: активные и выполненные заявки, свободные парковки, уборка, начислено, оплачено, собираемость и задолженность. Панель управляющего ЖК (рисунок Б.3) содержит KPI, последние заявки, объявления и быстрые действия; остальные панели учитывают область видимости роли.")
    req(7, "Финансы: начисления, оплаты и задолженности", "Реализованы счета с разбивкой по услугам, демо-оплата, запись платежа и уведомления, отдельные экраны начислений, оплат и задолженностей, создание начисления, собираемость и экспорт. Житель оплачивает счёт и сохраняет HTML-квитанцию; в Android квитанция сохраняется через `ReceiptBridge`.")
    req(8, "Показания счётчиков", "Житель передаёт показания холодной и горячей воды и электроэнергии; приложение рассчитывает расход и стоимость по тарифам, показывает историю и итог. Сотрудникам доступен справочник тарифов. Данные хранятся в `meters` и входят в версию состояния.")
    req(9, "Парковка", "Создана схема мест с цветовой кодировкой статусов (свободно, занято, резерв, недоступно). Управляющий добавляет места и меняет статус, указывая владельца, автомобиль и квартиру; житель просматривает схему. Изменения сохраняются в PostgreSQL и отражаются в SSE.")
    req(10, "Уборка", "Реализованы задания с зоной, работой, исполнителем, датой, временем и статусом. Управляющий создаёт задания и меняет статусы, техник и руководитель просматривают список, выполненные задания попадают в журнал. В интерфейсе сайта и приложения раздел объединяет вкладки «Парковка» и «Уборка».")
    req(11, "Объявления и уведомления", "Объявления содержат заголовок, текст, тип, признак публикации и дату; сотрудники публикуют и снимают их, жители видят только опубликованные объявления своего ЖК. Уведомления формируются при создании заявки, смене статуса, оплате и публикации; доступна отметка прочитанными.")
    req(12, "Общий чат и личные сообщения", "Реализованы общий чат для всех ролей и личные диалоги. В общем чате отображается имя отправителя; сообщения хранятся в `conversations` и `messages`. В интерфейсе сайта и приложения доступны отправка сообщения, обновление списка диалогов и создание нового диалога.")
    req(13, "Редактируемая матрица прав и управление пользователями", "Суперадминистратор изменяет права ролей через матрицу из 9 возможностей и 7 ролей; значения сохраняются в `role_permissions` (рисунок Б.2). Реализованы справочник пользователей, смена роли и добавление жителя сотрудником УК.")
    req(14, "Профиль и смена пароля", "Пользователь редактирует имя, фамилию, телефон, почту и квартиру; изменения сохраняются через `PATCH /api/me` и сразу отображаются в боковой панели. Смена пароля проверяет текущий пароль и пересчитывает scrypt-хеш с новой солью.")
    req(15, "Темы оформления, адаптивность и языки", "Веб-интерфейс, отображаемый в основном приложении, поддерживает тёмную и светлую темы: светлая использует мягкую шалфейную палитру, тёмная — контрастные поверхности. Интерфейс адаптируется к размеру окна, навигация и страницы прокручиваются. Сайт, приложение и Android поддерживают русский и казахский языки; ИИ-помощник отвечает на выбранном языке.")
    req(16, "ИИ-помощник на данных жилого комплекса", "Эндпоинт `/api/ai/chat` получает bootstrap-данные, формирует контекст и инструкцию, вызывает каскад провайдеров (Neon AI Gateway → Groq → OpenRouter → Gemini), а при неудаче — локальный ассистент. В веб-интерфейсе, открытом в основном приложении, создана страница чата с подсказками, историей, индикатором ожидания и подписью источника; запрос выполняет JavaScript в WebView2, а Python-оболочка обеспечивает окно, сессию и загрузки (рисунок 2.6, листинг 2.1; клиентский фрагмент — листинг Г.3).")
    add_listing("Листинг 2.1 – Эндпоинт ИИ-помощника с каскадным fallback (фрагмент)", """
app.post("/api/ai/chat", async (c) => {
  await ready;
  const user = await getUser(c);
  if (!user) return c.json({ error: "Требуется вход" }, 401);
  const body = await c.req.json().catch(() => ({}));
  const message = String(body.message ?? "").trim();
  if (!message) return c.json({ error: "Введите сообщение" }, 400);
  const data = await bootstrap(user);
  const context = buildAiContext(data);
  const language = body.language === "KZ"
    ? " Отвечай на казахском языке." : "";
  let reply = "", source = "local", model = "local";
  try {
    const result = await callAiProvider(
      AI_SYSTEM_PROMPT + language + "\\n\\nДанные:\\n" + context,
      body.history ?? [], message);
    reply = result.reply; model = result.model;
    if (reply) source = "gateway";
  } catch (error) {
    console.error("AI provider fallback:", error);
  }
  if (!reply) reply = localAiAssistant(message, data);
  return c.json({ reply, source, model });
});
""")
    add_figure("python_resident_ai.png", "Рисунок 2.6 – ИИ-помощник: запрос жителя и ответ нейросети Groq", 12.4)
    req(17, "Кроссплатформенные сборки и публикация", "Основное приложение на Python + PySide6 (QtWebView + системный WebView2, без тяжёлого Chromium) собрано PyInstaller (`DomControl.exe` и `_internal`) и упаковано в `DomControl-Windows.zip` (~49 МБ) [[pyinstaller]]. Android-версия собрана Gradle в `DomControl-Android.apk` (~3,5 МБ). Сайт и установочные файлы опубликованы на Vercel: " + SITE_URL + " [[vercel]]; API доступен по адресу " + API_URL + ". Ссылки встроены в интерфейс сайта и ведут на GitHub-репозиторий (приложение Г).")


def build_chapter2_rest() -> None:
    heading2("2.4 Интеграция компонентов")
    para("Интеграция клиентов и сервера построена на едином REST API. После входа клиент получает JWT и передаёт его в заголовке `Authorization: Bearer`; сервер извлекает пользователя, проверяет срок токена и формирует данные с учётом роли и ЖК. Основные эндпоинты приведены в таблице 2.3.")
    add_table(
        "Таблица 2.3 – Основные эндпоинты облачного API",
        ["Метод", "Путь", "Назначение", "Доступ"],
        [
            ["POST", "/api/auth/*, /api/residents", "Вход, регистрация и добавление жителя", "Публичный / сотрудники"],
            ["GET", "/api/bootstrap, /api/events", "Bootstrap-данные и SSE-версия состояния", "Авторизованный"],
            ["POST, PATCH", "/api/requests, /api/requests/:id, /api/bills/*", "Заявки, начисления, демо-оплата", "По роли"],
            ["POST, PATCH", "/api/parking, /api/cleaning, /api/announcements", "Инфраструктура и объявления", "Сотрудники УК"],
            ["PATCH, POST", "/api/messages, /api/me, /api/permissions, /api/ai/chat", "Чат, профиль, права, ИИ-помощник", "По роли"],
        ],
        [1.6, 6.8, 4.8, 3.2],
        font_size=12,
    )
    para("Данные передаются в JSON; ошибки возвращаются с кодами 400, 401, 403, 404, 409 и 500 и полем `error`, отображаемым в интерфейсе. В основном приложении Python-оболочка PySide6 загружает веб-интерфейс в QtWebView/WebView2, сохраняет геометрию окна, перехватывает скачивания квитанций и CSV и открывает сохранённые файлы; WebView2 обеспечивает SSE, localStorage и сохранение сессии. Подключение к базе выполняется на сервере через пул `@neondatabase/serverless`; строка подключения и секреты хранятся в переменных окружения Neon и не попадают в клиентские сборки. Интеграция ИИ включает выбор провайдера, таймаут 20 с, обработку исключений и локальный fallback. Ошибки внешних сервисов не нарушают основной функционал, а при холодном старте функции клиент повторяет запрос. Личное участие автора: проектирование контрактов, реализация клиента и сервера, настройка окружения и проверка всех ролей.")

    heading2("2.5 Тестирование")
    para("Тестирование охватило корректные и некорректные входные данные: вход всех ролей, разграничение доступа, заявки, финансы, показания, матрицу прав, ИИ-помощник и сборки. Результаты приведены в таблице 2.4.")
    add_table(
        "Таблица 2.4 – Результаты функционального тестирования",
        ["№", "Функция и входные данные", "Ожидаемый результат", "Фактический результат", "Статус"],
        [
            ["1", "Вход 7 демо-ролей; неверный пароль", "Успех для верных данных, отказ 401 для неверных", "7 ролей — HTTP 200; неверный пароль — 401", "Успешно"],
            ["2", "Регистрация с занятой почтой", "Отказ с кодом 409", "Код 409, «Почта уже занята»", "Успешно"],
            ["3", "Создание заявки без темы", "Валидация, заявка не создаётся", "Предупреждение «Укажите тему обращения»", "Успешно"],
            ["4", "Житель изменяет чужой счёт или права", "Доступ запрещён", "Сервер возвращает 403 / 401", "Успешно"],
            ["5", "Показания с текстом вместо числа", "Валидация, данные не сохраняются", "Предупреждение «Введите корректные числа»", "Успешно"],
            ["6", "Изменение права роли в матрице", "Сохранение в БД и обновление UI", "Значение сохраняется после перезагрузки", "Успешно"],
            ["7", "Вопрос ИИ: «Сколько открытых заявок?»", "Ответ по данным пользователя", "«У вас 1 активная заявка», source = gateway, model = qwen/qwen3.8-27b", "Успешно"],
            ["8", "Запуск DomControl.exe и скачивание сборок", "Окно входа; файлы доступны по HTTPS", "Процесс запущен; APK 3,5 МБ, ZIP 48,9 МБ, HTTP 200", "Успешно"],
        ],
        [0.8, 4.4, 3.6, 5.8, 1.7],
        font_size=12,
    )
    para("Дополнительно проверялись тёмная и светлая темы, адаптация к окну 1280×680, казахский язык на сайте, сохранение сообщений и синхронизация между ролями. Отрицательные сценарии подтвердили серверную валидацию и проверку прав. Вывод: основные модули работоспособны, критические дефекты отсутствуют. Дополнительные материалы представлены в приложении Б.")

    heading2("2.6 Проблемы и способы их решения")
    para("В ходе работы возникали технические проблемы, потребовавшие анализа причин и выбора решений. Основные из них систематизированы в таблице 2.5.")
    add_table(
        "Таблица 2.5 – Проблемы, причины и способы решения",
        ["Проблема", "Причина", "Решение", "Результат"],
        [
            ["Данные не синхронизировались между устройствами", "Локальное хранение данных в прототипе", "Перенос данных в Neon PostgreSQL и единый REST API", "Общая база для сайта, Android и Python-клиента"],
            ["Модели Neon AI Gateway недоступны", "Нет AI-кредитов на аккаунте", "Каскад провайдеров, локальный резерв, бесплатный Groq", "Ответы через Qwen 3.8 27B, при сбое — локально"],
            ["Модель llama-3.3-70b-versatile отсутствует", "Изменился каталог бесплатных моделей Groq", "Протестированы доступные модели, выбрана qwen/qwen3.8-27b", "Стабильные ответы на русском"],
            ["Дизайн нативного PySide6 отличался от сайта и прежней версии", "Две разные реализации интерфейса", "PySide6 + QtWebView/WebView2 с единым веб-интерфейсом; нативный режим оставлен как резервный (--native)", "Дизайн совпадает с сайтом и прежней версией, сборка ~49 МБ без Chromium"],
            ["Некорректные цвета в QSS", "8-значные hex-цвета и наследование локальных стилей", "Замена на rgba(), прозрачность через objectName", "Обе темы читаемы"],
            ["Пустой справочник у сотрудников; холодный старт 503", "Directory только для суперадмина; serverless-инстанс не запущен", "Фильтр по ЖК для сотрудников; повторные попытки на клиенте", "Управляющий видит 5 пользователей, запросы стабильны"],
        ],
        [3.8, 4.0, 4.8, 3.8],
        font_size=12,
    )
    para("Часть ограничений сохраняется осознанно: демонстрационные платежи, отсутствие push/SMS, лимиты бесплатного Groq, русскоязычный интерфейс основного приложения при поддержке казахского в веб-версии и ответах ИИ. Направления развития: реальный эквайринг, полная казахская локализация настольного клиента, мониторинг лимитов ИИ и подключение AI-кредитов Neon.")

    heading2("2.7 Результаты и индивидуальный вклад")
    para("Создана и опубликована платформа DomControl: основное приложение на Python + PySide6 для семи ролей; веб-версия с PWA и мобильным интерфейсом жителя; Android-приложение; облачный API на Neon Functions; база Neon PostgreSQL из 14 таблиц; ИИ-помощник на Groq с локальным резервом; тёмная и светлая темы; матрица прав, добавление жителей, отчёты, экспорт, готовые сборки и HTTPS-ссылки. Полный код и инструкции размещены в репозитории GitHub (приложение Г).")
    para("Автором разработаны: модель данных и API; аутентификация и RBAC; синхронизация и версия состояния; ИИ-интеграция; основное приложение на Python + PySide6 (окно QtWebView/WebView2 с единым веб-интерфейсом, настройки, обработка загрузок, резервный нативный режим); сборка Windows и Android; развёртывание, тестирование и документация. Второй участник отвечал за веб-интерфейс и первоначальный прототип.")
    para("Все общие и индивидуальные задачи выполнены. Приобретённые навыки: проектирование баз данных и REST API, разработка приложений на PySide6 с QtWebView/WebView2, интеграция языковых моделей, сборка и развёртывание кроссплатформенных решений, тестирование. Перспективы: реальный эквайринг, push-уведомления, аналитика и прогнозирование, полная казахская локализация настольного клиента и развитие мобильного приложения.")


def build_chapter2_conclusion() -> None:
    heading1("ВЫВОДЫ ПО ВТОРОЙ ГЛАВЕ")
    para("Во второй главе спроектирована и реализована архитектура DomControl, описаны модули, база данных, диаграммы вариантов использования, последовательности и жизненного цикла заявки. Разграничены обязанности участников, детально рассмотрены 17 индивидуальных требований с указанием выполненной работы, технологий, результатов и статусов. Представлены интеграция компонентов, результаты тестирования по восьми сценариям и способы решения возникших проблем. Подтверждено, что основное приложение на Python + PySide6, облачный API, общая база Neon и ИИ-помощник работают согласованно, а публичные сборки и сайт доступны пользователям.")


# ─────────────────────────────────────────────────────────────────────
#  Заключение, источники, приложения
# ─────────────────────────────────────────────────────────────────────
def build_conclusion() -> None:
    heading1("ЗАКЛЮЧЕНИЕ")
    para("Цель работы — спроектировать и реализовать цифровую платформу DomControl для управления жилыми комплексами с основным приложением на Python + PySide6, общей базой данных Neon PostgreSQL и ИИ-помощником — достигнута. В теоретической главе проанализированы предметная область, существующие решения и требования, обоснованы выбор технологий, клиент-серверная архитектура и каскадная интеграция языковых моделей. В практической главе реализованы база данных, облачный API, веб-версия, Android-приложение и основное настольное приложение для семи ролей, а также ИИ-помощник, отвечающий по актуальным данным жилого комплекса.")
    para("Практическая значимость работы заключается в создании готового к демонстрации продукта с публичным сайтом, загружаемыми сборками, общей синхронизированной базой данных, редактируемой матрицей прав и ИИ-помощником. Проведённое тестирование подтвердило работоспособность основных сценариев, корректную обработку некорректных данных и устойчивость к недоступности внешних ИИ-провайдеров. Индивидуальный вклад автора включает серверную логику, базу данных, основное приложение на Python + PySide6, ИИ-интеграцию, сборку, развёртывание, тестирование и документацию.")
    para("Перспективы развития связаны с подключением реального эквайринга и уведомлений, расширением аналитических и прогнозных функций, полной казахской локализацией настольного интерфейса, подключением AI-кредитов Neon и дальнейшим развитием мобильного приложения. Результаты работы могут использоваться как основа для внедрения в управляющих компаниях и как учебный пример кроссплатформенной информационной системы с искусственным интеллектом.")


def build_sources() -> None:
    heading1("СПИСОК ИСПОЛЬЗОВАННЫХ ИСТОЧНИКОВ")
    numbers = {key: idx + 1 for idx, key in enumerate(CITED)}
    for key in SOURCES:
        if key not in numbers:
            raise RuntimeError(f"Source not cited: {key}")
    for idx, key in enumerate(CITED, start=1):
        p = DOC.add_paragraph()
        pf = p.paragraph_format
        pf.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        pf.first_line_indent = Cm(-1.0)
        pf.left_indent = Cm(1.0)
        pf.line_spacing = 1.5
        pf.space_before = Pt(0)
        pf.space_after = Pt(0)
        run = p.add_run(f"{idx}. {SOURCES[key]}")
        set_run_font(run, "Times New Roman", 14)


def build_appendices() -> None:
    # Приложение А
    heading1("ПРИЛОЖЕНИЕ А – СТРУКТУРА БАЗЫ ДАННЫХ")
    para("Ниже приведён состав таблиц базы данных Neon PostgreSQL в компактной нотации: имя таблицы и перечень полей; знаком «*» отмечены первичные ключи, стрелкой — внешние ключи. Полная DDL-схема создаётся автоматически при инициализации API.", indent=True)
    schema_lines = [
        "users(*id, email UNIQUE, password_hash, salt, first_name, last_name, phone, role, complex_id, apartment, position, created_at)",
        "requests(*id, number, resident_id → users.id, resident_name, resident_phone, complex_id, apartment, address, category, title, description, priority, status, assignee_id, assignee_name, due_at, photos JSONB, comments JSONB, history JSONB, created_at, updated_at)",
        "bills(*id, user_id → users.id, apartment, resident, complex_id, period, period_key, amount, paid, paid_date, method, services JSONB)",
        "payments(*id, user_id → users.id, apartment, resident, complex_id, type, amount, date, status, period, created_at)",
        "meters(*id, user_id → users.id, period, cold, hot, power, created_at)",
        "notifications(*id, user_id → users.id, type, title, text, read, target, created_at)",
        "feedback(*id, user_id → users.id, text, created_at)",
        "parking_spaces(*id, complex_id, number, apartment, owner, car, status)",
        "cleaning_tasks(*id, complex_id, zone, employee, date, time, work, status, created_at)",
        "announcements(*id, complex_id, title, text, kind, published, author, created_at)",
        "conversations(*id, resident_id → users.id, complex_id, is_general, name, role, updated_at)",
        "messages(*id, conversation_id → conversations.id, sender_id, sender_name, text, created_at)",
        "role_permissions(*role, *permission, allowed)",
        "app_meta(*key, value)",
    ]
    p = DOC.add_paragraph()
    pf = p.paragraph_format
    pf.first_line_indent = Cm(0)
    pf.left_indent = Cm(0.2)
    pf.line_spacing = 1.0
    pf.space_before = Pt(4)
    pf.space_after = Pt(8)
    for idx, line in enumerate(schema_lines):
        run = p.add_run(line)
        set_run_font(run, "Consolas", 9.5)
        if idx < len(schema_lines) - 1:
            run.add_break()
    para("Связи «один ко многим» реализованы через внешние ключи `user_id` и `resident_id`; инфраструктурные таблицы связаны с жилым комплексом логически по полю `complex_id`. Поля JSONB используются для услуг счёта, истории и комментариев заявки, фотографий, а также для хранения служебных метаданных.")

    # Приложение Б
    heading1("ПРИЛОЖЕНИЕ Б – ДОПОЛНИТЕЛЬНЫЕ СКРИНШОТЫ")
    para("На рисунке Б.1 показан экран входа веб-интерфейса, открываемого в основном приложении DomControl на Python + PySide6, на рисунке Б.2 — матрица прав ролей. Рисунок Б.3 представляет панель управляющего ЖК с KPI, последними заявками и инфраструктурой, рисунок Б.4 — светлую шалфейную тему, рисунок Б.5 — окно загрузки версий на сайте DomControl.")
    add_figure("python_login.png", "Рисунок Б.1 – Окно входа DomControl в основном приложении на Python + PySide6", 13.6)
    add_figure("python_permissions.png", "Рисунок Б.2 – Матрица прав ролей в веб-интерфейсе приложения", 13.8)
    add_figure("python_manager_dashboard.png", "Рисунок Б.3 – Панель управляющего ЖК в основном приложении (тёмная тема)", 13.8)
    add_figure("python_resident_light_dashboard.png", "Рисунок Б.4 – Светлая тема основного приложения (панель жителя)", 13.8)
    add_figure("web_download_modal.jpg", "Рисунок Б.5 – Окно загрузки версий для Android и Windows на сайте DomControl", 13.4)

    # Приложение В
    heading1("ПРИЛОЖЕНИЕ В – ИНСТРУКЦИЯ ПОЛЬЗОВАТЕЛЯ")
    para("**Запуск основного приложения.** Распаковать архив `DomControl-Windows.zip` целиком в любую папку (рядом с `DomControl.exe` должна находиться папка `_internal`) и запустить `DomControl.exe`. Приложение на Python + PySide6 открывает единый веб-интерфейс DomControl в QtWebView/WebView2; требуется системный компонент Microsoft Edge WebView2 Runtime (в Windows 11 установлен по умолчанию). Для запуска из исходного кода требуется Python 3.10+: выполнить `pip install -r python_app\\requirements.txt`, затем `python python_app\\main.py`. Резервный полностью нативный режим: `python python_app\\main.py --native`. Для сборки EXE используется `python_app\\build_exe.bat`.")
    para("**Веб-версия и Android.** Сайт доступен по адресу " + SITE_URL + ". Кнопка «Скачать приложение» открывает выбор Android APK или Windows ZIP. APK устанавливается на Android 7.0+ с разрешением установки из неизвестных источников.")
    para("**Демо-аккаунты.** На экране входа основного приложения и на сайте предусмотрен быстрый вход по ролям:")
    add_table(
        "Таблица В.1 – Демо-аккаунты DomControl",
        ["Роль", "Электронная почта", "Пароль"],
        [
            ["Суперадминистратор", "admin@domcontrol.kz", "admin1234"],
            ["Руководитель УК", "director@domcontrol.kz", "demo1234"],
            ["Управляющий ЖК", "manager@domcontrol.kz", "demo1234"],
            ["Диспетчер", "dispatcher@domcontrol.kz", "demo1234"],
            ["Бухгалтер", "accountant@domcontrol.kz", "demo1234"],
            ["Технический сотрудник", "technician@domcontrol.kz", "demo1234"],
            ["Житель", "resident@domcontrol.kz", "demo1234"],
        ],
        [4.8, 6.4, 5.2],
        font_size=12,
    )
    para("**Типовые операции.** Житель: «Создать обращение» → выбрать категорию, заполнить тему, описание и адрес → отправить; «Коммунальные услуги» → «Передать показания» → указать месяц и значения → сохранить; «История платежей» → выбрать счёт → оплатить (демо) или скачать чек. Диспетчер: «Заявки» → открыть обращение → назначить исполнителя и статус. Техник: «Заявки» → выбрать задание → изменить статус. Управляющий: «Парковка» → выбрать место; «Уборка» → добавить задание; «Жители» → «Добавить». Суперадминистратор: «Роли и права» → нажать на ячейку для изменения права; «Пользователи» → просмотр справочника. ИИ-помощник: открыть раздел «ИИ-помощник», ввести вопрос или выбрать подсказку, нажать «Отправить»; язык ответа выбирается в настройках (русский или казахский).")
    para("**Обновление и загрузки.** Веб-интерфейс в основном приложении получает обновления через SSE; для повтора загрузки используйте клавишу F5, полноэкранный режим — F11. При скачивании квитанции или CSV файл сохраняется в папку «Загрузки», после чего Python-оболочка автоматически открывает его. В случае ошибки сети приложение предлагает повторить подключение.")

    # Приложение Г
    heading1("ПРИЛОЖЕНИЕ Г – ССЫЛКА НА GITHUB И СОСТАВ ПРОЕКТА")
    para(f"**Репозиторий GitHub:** {GITHUB_URL}")
    para(f"**Публичный сайт:** {SITE_URL}")
    para(f"**Облачный API:** {API_URL}")
    para("**Состав репозитория и итогового архива:**")
    bullet("`python_app/` — основное приложение на Python + PySide6 (`main.py` — окно QtWebView/WebView2, настройки и загрузки; `native_main.py`, `pages.py`, `api.py`, `theme.py`, `widgets.py` — резервный нативный режим; `assets/`, `requirements.txt`, `README.md`, `build_exe.py`, `build_exe.bat`).")
    bullet("`functions/api/index.ts` — облачный API на Neon Functions (TypeScript, Hono): схема БД, seed, аутентификация, CRUD, синхронизация, ИИ-эндпоинт и каскад провайдеров.")
    bullet("`src/` — веб-версия на React + TypeScript + Vite (7 ролей, мобильный интерфейс жителя, RU/KZ, тёмная и светлая темы, Service Worker).")
    bullet("`android/` — Android-приложение (Java, WebView, `ReceiptBridge`).")
    bullet("`public/` и `release/` — установочные файлы `DomControl-Android.apk`, `DomControl-Windows.zip`, `DomControl.html`.")
    bullet("`docs/` — диаграммы и материалы отчёта (`docs/final-report-assets/`, `docs/report/`), итоговый видеоролик `docs/DomControl_IT_project_video.mp4` и сценарий `docs/video_script.md`.")
    bullet("`database/` — SQL-экспорт рабочей базы Neon: `domcontrol_schema.sql`, `domcontrol_data.sql`, `domcontrol_full.sql`.")
    bullet("`python_app/README.md` и корневой `README.md` — инструкции по запуску, сборке и развёртыванию; `run_python.bat` — запуск основного приложения из исходников.")
    add_listing("Листинг Г.1 – Формирование версии состояния для SSE (сокращённо)", """
async function version() {
  const result = await pool.query(`
    SELECT
      (SELECT md5(COALESCE(string_agg(id || '|' || status || '|' ||
        COALESCE(assignee_id, ''), ',' ORDER BY id), ''))
       FROM requests) || ':' ||
      (SELECT md5(COALESCE(string_agg(id || '|' || published::text,
        ',' ORDER BY id), '')) FROM announcements) || ':' ||
      (SELECT COUNT(*)::text FROM messages) AS v`);
  return String(result.rows[0].v);
}
""")
    add_listing("Листинг Г.2 – Хеширование пароля и проверка JWT (фрагмент)", """
const hash = (password: string, salt: string) =>
  crypto.scryptSync(password, salt, 64).toString("hex");

const tokenFor = (user: { id: string }) => {
  const body = Buffer.from(JSON.stringify({
    id: user.id, exp: Date.now() + 30 * 24 * 60 * 60 * 1000,
  })).toString("base64url");
  const sig = crypto.createHmac("sha256", SECRET)
    .update(body).digest("base64url");
  return `${body}.${sig}`;
};

const verifyToken = (token?: string | null) => {
  const [body, sig] = token?.split(".") ?? [];
  const expected = crypto.createHmac("sha256", SECRET)
    .update(body ?? "").digest("base64url");
  if (!sig || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected)))
    return null;
  const payload = JSON.parse(Buffer.from(body ?? "", "base64url").toString());
  return payload.exp > Date.now() ? String(payload.id) : null;
};
""")
    add_listing("Листинг Г.3 – Оболочка Python + PySide6: QtWebView и перехват скачиваний (сокращённо)", """
import os
os.environ.setdefault("QT_WEBVIEW_PLUGIN", "webview2")
from PySide6.QtWebView import QWebView, QWebViewSettings

class DomControlWebView(QWebView):
    def keyPressEvent(self, event):
        if event.key() == Qt.Key.Key_F5:
            self.reload()
            return
        super().keyPressEvent(event)

# Окно PySide6: системный WebView2 + единый веб-интерфейс DomControl
self.webview = DomControlWebView(self)
self.webview.settings().setAttribute(
    QWebViewSettings.WebAttribute.LocalStorageEnabled, True)
self.webview.setUrl(QUrl("https://domcontrol-chi.vercel.app/?native=windows"))

# Перехват скачиваний: Python открывает сохранённый файл квитанции
js = \"\"\"(() => {
  if (!window.__dcDownloadHook) {
    window.__dcDownloadHook = true;
    document.addEventListener('click', (e) => {
      const a = e.target?.closest?.('a[download]');
      if (a) window.__dcDownload = JSON.stringify({
        name: a.getAttribute('download') || '', ts: Date.now() });
    }, true);
  }
  return window.__dcDownload || '';
})()\"\"\"
self.webview.runJavaScript(js, self._on_download_event)
""")
    para("**Быстрый запуск из исходников:** `pip install -r python_app\\requirements.txt`, затем `python python_app\\main.py` или `run_python.bat`. Сборка EXE: `cd python_app && build_exe.bat`. Для развёртывания API используется `neon deploy --env .env.local`, для сайта — `vercel --prod`.")
    para("**Примечание о составе отчёта.** Все рисунки 1.1–1.2, 2.1–2.6, Б.1–Б.5 и таблицы подготовлены автором по результатам собственной разработки; скриншоты сделаны в основном приложении DomControl на Python + PySide6 и в веб-версии проекта. Полный исходный код доступен в репозитории GitHub.")


def main() -> None:
    cp = DOC.core_properties
    cp.author = "Усик Евгений"
    cp.title = "DomControl — цифровая платформа управления жилыми комплексами на Python + PySide6 с ИИ-помощником"
    cp.subject = "Итоговый индивидуальный отчёт по дисциплине «IT-проект»"
    cp.keywords = "DomControl, Python, PySide6, PostgreSQL, Neon, ИИ-помощник, Groq"
    cp.comments = "International University Astana, группа ИС-24Б, 2026"
    configure_styles()
    setup_document()
    build_title_page()
    build_intro()
    build_chapter1()
    build_chapter1_conclusion()
    build_chapter2()
    build_chapter2_rest()
    build_chapter2_conclusion()
    build_conclusion()
    build_sources()
    build_appendices()

    # финальная проверка недопустимых местоимений
    all_text = "\n".join(p.text for p in DOC.paragraphs)
    for table in DOC.tables:
        for row in table.rows:
            for cell in row.cells:
                all_text += "\n" + cell.text
    forbidden = re.findall(r"(?<![\wа-яё])(я|мы|мой|моя|моё|мое|мои|наш|наша|наше|наши|мне|меня|мной|нами|нас)(?![\wа-яё])", all_text, re.I)
    if forbidden:
        print("WARNING forbidden first-person words:", sorted(set(forbidden)))
    else:
        print("First-person check: OK")

    words = len(re.findall(r"\w+", "\n".join(p.text for p in DOC.paragraphs)))
    print("Paragraphs:", len(DOC.paragraphs), "Tables:", len(DOC.tables), "Main text words (incl. captions):", words)
    print("Citations order:", [(i + 1, k) for i, k in enumerate(CITED)])
    unused = [k for k in SOURCES if k not in CITED]
    print("Unused sources:", unused)

    for directory in OUT_DIRS:
        directory.mkdir(parents=True, exist_ok=True)
        out = directory / REPORT_NAME
        DOC.save(out)
        print("Saved:", out, out.stat().st_size)


if __name__ == "__main__":
    main()
