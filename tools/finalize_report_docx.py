# -*- coding: utf-8 -*-
"""Нормализация стилей итогового DOCX после обновления оглавления в LibreOffice.

LibreOffice при экспорте DOCX возвращает заголовкам/стилям тематические шрифты
Calibri/Cambria, хотя все текстовые run'ы остаются Times New Roman. Скрипт
явно закрепляет Times New Roman 14 пт и чёрный цвет для стилей заголовков,
чтобы оформление полностью соответствовало требованиям.
"""
from __future__ import annotations

import re
import shutil
import sys
import zipfile
from pathlib import Path

W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"


def fix_styles(xml: str) -> str:
    # 1. docDefaults: Times New Roman без тематических ссылок
    xml = xml.replace(
        '<w:rFonts w:ascii="Cambria" w:hAnsi="Cambria" w:eastAsia="ＭＳ 明朝" w:cs="" '
        'w:asciiTheme="minorHAnsi" w:cstheme="minorBidi" w:eastAsiaTheme="minorEastAsia" '
        'w:hAnsiTheme="minorHAnsi"/>',
        '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" '
        'w:eastAsia="Times New Roman" w:cs="Times New Roman"/>',
    )

    # 2. Стили заголовков и связанные character-стили
    heading_ids = {"Heading1", "Heading2", "Heading1Char", "Heading2Char"}

    def fix_style(match: re.Match) -> str:
        block = match.group(0)
        sid_match = re.search(r'w:styleId="([^"]+)"', block)
        if not sid_match or sid_match.group(1) not in heading_ids:
            return block
        # rFonts: только Times New Roman, без theme-атрибутов
        block = re.sub(
            r"<w:rFonts\b[^>]*/>",
            '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" '
            'w:eastAsia="Times New Roman" w:cs="Times New Roman"/>',
            block,
            count=1,
        )
        # Цвет только чёрный, без тематических оттенков
        block = re.sub(r"<w:color\b[^>]*/>", '<w:color w:val="000000"/>', block)
        # Размер 14 пт (28 half-points)
        block = re.sub(r'<w:sz w:val="\d+"/>', '<w:sz w:val="28"/>', block)
        block = re.sub(r'<w:szCs w:val="\d+"/>', '<w:szCs w:val="28"/>', block)
        return block

    xml = re.sub(r"<w:style\b[^>]*>.*?</w:style>", fix_style, xml, flags=re.S)
    return xml


def process(path: Path) -> None:
    tmp = path.with_suffix(".tmp.docx")
    with zipfile.ZipFile(path, "r") as zin, zipfile.ZipFile(
        tmp, "w", compression=zipfile.ZIP_DEFLATED
    ) as zout:
        for item in zin.infolist():
            data = zin.read(item.filename)
            if item.filename == "word/styles.xml":
                text = data.decode("utf-8")
                text = fix_styles(text)
                data = text.encode("utf-8")
            zout.writestr(item, data)
    shutil.move(str(tmp), str(path))
    print("Normalized styles:", path)


if __name__ == "__main__":
    for arg in sys.argv[1:]:
        process(Path(arg))
