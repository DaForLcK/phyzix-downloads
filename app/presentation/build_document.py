from pathlib import Path
import sys

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.shared import Pt, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

SOURCE = Path(r"C:\Users\Семён\OneDrive\Документы\ChatGPT\ФИЗИКС\PHYZIX_исправленный_текст_проекта.docx")
OUT = Path(__file__).resolve().parent / "PHYZIX-текст-проекта.docx"

doc = Document(SOURCE)
body = doc.element.body
annotation = next(p for p in doc.paragraphs if p.text.strip() == "Аннотация")
annotation_el = annotation._element
seen_annotation = False

# Remove the old cover and any draft heading placed before the abstract.
for paragraph in list(doc.paragraphs):
    if paragraph._element is annotation_el:
        seen_annotation = True
        break
    body.remove(paragraph._element)
if not seen_annotation:
    raise RuntimeError("Abstract heading was not found in the document")

# Fix two obvious typos in the body without touching its structure.
for paragraph in doc.paragraphs:
    for run in paragraph.runs:
        run.text = run.text.replace("заключаеттся", "заключается").replace("4.Поддержать", "4. Поддержать")

TNR = "Times New Roman"


def cover_paragraph(value="", size=14, bold=False, color=None, align=WD_ALIGN_PARAGRAPH.CENTER,
                    space_before=0, space_after=0, line_spacing=1.15):
    paragraph = annotation.insert_paragraph_before()
    paragraph.alignment = align
    fmt = paragraph.paragraph_format
    fmt.space_before = Pt(space_before)
    fmt.space_after = Pt(space_after)
    fmt.line_spacing = line_spacing
    fmt.first_line_indent = Pt(0)
    if value:
        run = paragraph.add_run(value)
        run.font.name = TNR
        run._element.get_or_add_rPr().rFonts.set(qn("w:eastAsia"), TNR)
        run.font.size = Pt(size)
        run.font.bold = bold
        if color is not None:
            run.font.color.rgb = color
    return paragraph


cover_paragraph("Государственное бюджетное общеобразовательное учреждение", size=13, bold=True)
cover_paragraph("города Москвы «Воробьевы горы»", size=13, bold=True)
cover_paragraph("(Лицей «Воробьевы горы»)", size=13, space_after=6)
cover_paragraph("Конференция: ______________________________", size=11, space_before=6, space_after=2)
cover_paragraph("Секция: ______________________________", size=11, space_after=18)
cover_paragraph("ПРОЕКТНАЯ РАБОТА ПО ФИЗИКЕ", size=16, bold=True, space_after=18)
cover_paragraph("PHYZIX", size=28, bold=True, color=RGBColor(0x00, 0x4F, 0x8A), space_after=6)
cover_paragraph("Интерактивный практикум по физике", size=16, space_after=2)
cover_paragraph("для 7–11 классов", size=16, space_after=34)
cover_paragraph("Выполнил:", size=14, bold=True, align=WD_ALIGN_PARAGRAPH.RIGHT, space_after=0)
cover_paragraph("обучающийся 10 «И» класса", size=14, align=WD_ALIGN_PARAGRAPH.RIGHT, space_after=0)
cover_paragraph("Гончаров Семён Павлович", size=14, bold=True, align=WD_ALIGN_PARAGRAPH.RIGHT, space_after=22)
cover_paragraph("Научный руководитель:", size=14, bold=True, align=WD_ALIGN_PARAGRAPH.RIGHT, space_after=0)
cover_paragraph("________________________________", size=14, align=WD_ALIGN_PARAGRAPH.RIGHT, space_after=42)
cover_paragraph("Москва", size=14, space_after=0)
cover_paragraph("2026", size=14, space_after=0)

# Page break before the abstract.
break_paragraph = annotation.insert_paragraph_before()
run = break_paragraph.add_run()
run.add_break(WD_BREAK.PAGE)

# Remove any accidental draft-line paragraphs anywhere in the body.
draft = "PHYZIX — исправленный текст проекта с источниками"
for paragraph in list(doc.paragraphs):
    if paragraph.text.strip() == draft or "исправленный текст проекта с источниками" in paragraph.text:
        body.remove(paragraph._element)

props = doc.core_properties
props.title = "PHYZIX — интерактивный практикум по физике для 7–11 классов"
props.subject = "Проектная работа по физике"
props.author = "Гончаров Семён Павлович"
props.last_modified_by = "Гончаров Семён Павлович"
props.comments = ""
props.keywords = ""

doc.save(OUT)
print(f"Saved: {OUT}")
