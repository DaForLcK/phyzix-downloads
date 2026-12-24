from pathlib import Path
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(__file__).resolve().parent / "PHYZIX-conference.pptx"
SHOTS = Path(__file__).resolve().parent / "screenshots"
LOGO = ROOT / "public" / "phyzix-512.png"

# Colors
BG = RGBColor(0x0B, 0x12, 0x20)
CARD = RGBColor(0x11, 0x1C, 0x2E)
CARD_2 = RGBColor(0x0E, 0x18, 0x29)
BORDER = RGBColor(0x1E, 0x2A, 0x3F)
SKY = RGBColor(0x38, 0xBD, 0xF8)
CYAN = RGBColor(0x22, 0xD3, 0xEE)
VIOLET = RGBColor(0xA7, 0x8B, 0xFA)
EMERALD = RGBColor(0x34, 0xD3, 0x99)
AMBER = RGBColor(0xFB, 0xBF, 0x24)
ROSE = RGBColor(0xFB, 0x71, 0x85)
TEXT = RGBColor(0xF8, 0xFA, 0xFC)
MUTED = RGBColor(0x94, 0xA3, 0xB8)
DIM = RGBColor(0x64, 0x74, 0x8B)
FONT = "Segoe UI"

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)


def set_bg(slide, color=BG):
    fill = slide.background.fill
    fill.solid()
    fill.fore_color.rgb = color


def text(slide, value, left, top, width, height, size=18, color=TEXT, bold=False,
         align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, line_spacing=1.08, margins=(0, 0, 0, 0),
         space_after=0, italic=False):
    box = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
    tf = box.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    tf.margin_left, tf.margin_top, tf.margin_right, tf.margin_bottom = [Inches(v) for v in margins]
    lines = value.split("\n")
    for index, line in enumerate(lines):
        p = tf.paragraphs[0] if index == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = line_spacing
        p.space_after = Pt(space_after)
        run = p.add_run()
        run.text = line
        run.font.name = FONT
        run.font.size = Pt(size)
        run.font.bold = bold
        run.font.italic = italic
        run.font.color.rgb = color
    return box


def rich_text(slide, paragraphs, left, top, width, height, margins=(0, 0, 0, 0), anchor=MSO_ANCHOR.TOP):
    """paragraphs: list of dicts {runs: [(text, size, color, bold), ...], align, space_after, line_spacing}"""
    box = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
    tf = box.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    tf.margin_left, tf.margin_top, tf.margin_right, tf.margin_bottom = [Inches(v) for v in margins]
    for index, spec in enumerate(paragraphs):
        p = tf.paragraphs[0] if index == 0 else tf.add_paragraph()
        p.alignment = spec.get("align", PP_ALIGN.LEFT)
        p.space_after = Pt(spec.get("space_after", 0))
        p.line_spacing = spec.get("line_spacing", 1.08)
        for run_spec in spec["runs"]:
            run_text, size, color, bold = run_spec[:4]
            run = p.add_run()
            run.text = run_text
            run.font.name = FONT
            run.font.size = Pt(size)
            run.font.bold = bold
            run.font.color.rgb = color
    return box


def shape_rect(slide, left, top, width, height, fill=CARD, line=BORDER, rounded=True,
               radius=0.08, line_width=1.0):
    kind = MSO_SHAPE.ROUNDED_RECTANGLE if rounded else MSO_SHAPE.RECTANGLE
    shp = slide.shapes.add_shape(kind, Inches(left), Inches(top), Inches(width), Inches(height))
    if rounded:
        try:
            shp.adjustments[0] = radius
        except Exception:
            pass
    shp.fill.solid()
    shp.fill.fore_color.rgb = fill
    if line is None:
        shp.line.fill.background()
    else:
        shp.line.color.rgb = line
        shp.line.width = Pt(line_width)
    shp.shadow.inherit = False
    return shp


def pill(slide, label, left, top, width, color=SKY, filled=False):
    fill = color if filled else CARD
    line = color if not filled else color
    shp = shape_rect(slide, left, top, width, 0.38, fill=fill, line=line, radius=0.5, line_width=1.0)
    tf = shp.text_frame
    tf.margin_left = tf.margin_right = Inches(0.08)
    tf.margin_top = tf.margin_bottom = Inches(0)
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    run = p.add_run()
    run.text = label
    run.font.name = FONT
    run.font.size = Pt(11)
    run.font.bold = True
    run.font.color.rgb = BG if filled else color
    return shp


def header(slide, title, subtitle=None, kicker=None):
    # small brand
    slide.shapes.add_picture(str(LOGO), Inches(0.6), Inches(0.34), height=Inches(0.38))
    text(slide, "PHYZIX", 1.07, 0.36, 1.5, 0.35, size=13, color=TEXT, bold=True, anchor=MSO_ANCHOR.MIDDLE)
    if kicker:
        text(slide, kicker, 8.3, 0.37, 4.43, 0.3, size=10.5, color=SKY, bold=True, align=PP_ALIGN.RIGHT, anchor=MSO_ANCHOR.MIDDLE)
    text(slide, title, 0.6, 0.98, 12.1, 0.7, size=34, color=TEXT, bold=True)
    y = 1.63
    if subtitle:
        text(slide, subtitle, 0.6, y, 12.1, 0.45, size=15, color=MUTED)
        y += 0.5
    # thin divider
    shape_rect(slide, 0.6, 7.1, 12.13, 0.012, fill=BORDER, line=None, rounded=False)
    text(slide, "PHYZIX — физика 7–11", 0.6, 7.17, 4.2, 0.22, size=9.5, color=DIM)
    number = len(prs.slides)
    text(slide, str(number), 12.15, 7.17, 0.58, 0.22, size=9.5, color=DIM, bold=True, align=PP_ALIGN.RIGHT)
    return y


def add_notes(slide, notes):
    slide.notes_slide.notes_text_frame.text = notes


def new_slide():
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_bg(slide)
    return slide


def add_picture_border(slide, path, left, top, width, height, crop_bottom=0.0, crop_top=0.0):
    pic = slide.shapes.add_picture(str(path), Inches(left), Inches(top), width=Inches(width), height=Inches(height))
    if crop_bottom:
        pic.crop_bottom = crop_bottom
    if crop_top:
        pic.crop_top = crop_top
    pic.line.color.rgb = RGBColor(0x33, 0x41, 0x55)
    pic.line.width = Pt(1)
    return pic


# ---------------------------------------------------------------- slide 1
slide = new_slide()
# accent line and conference placeholders
shape_rect(slide, 0, 0, 13.333, 0.07, fill=SKY, line=None, rounded=False)
text(slide, "Конференция: ____________________________________     Секция: ____________________",
     0.6, 0.25, 12.1, 0.3, size=11, color=MUTED, bold=True)
slide.shapes.add_picture(str(LOGO), Inches(0.6), Inches(0.78), height=Inches(0.82))
text(slide, "PHYZIX", 1.62, 0.76, 4.5, 0.8, size=42, color=TEXT, bold=True)
text(slide, "Интерактивный практикум по физике\nдля 7–11 классов", 0.6, 1.9, 6.8, 1.35, size=29, color=TEXT, bold=True, line_spacing=1.06)
text(slide, "Теория, интерактивные лаборатории, задачник, личная программа,\nпомощник и соревнования — в одном приложении.",
     0.6, 3.35, 6.72, 0.75, size=14.5, color=MUTED, line_spacing=1.22)
# author block
shape_rect(slide, 0.6, 4.35, 6.72, 2.0, fill=CARD_2, line=BORDER)
text(slide, "Выполнил:", 0.84, 4.52, 6.2, 0.24, size=11, color=MUTED, bold=True)
text(slide, "Гончаров Семён Павлович, 10 «И» класс", 0.84, 4.78, 6.2, 0.32, size=15.5, color=TEXT, bold=True)
text(slide, "ГБОУ города Москвы «Воробьевы горы»\n(Лицей «Воробьевы горы»)", 0.84, 5.16, 6.2, 0.52, size=12, color=TEXT, line_spacing=1.15)
text(slide, "Научный руководитель: ______________________________", 0.84, 5.83, 6.2, 0.28, size=11.5, color=MUTED)
text(slide, "Москва, 2026", 0.6, 6.55, 3.0, 0.28, size=12, color=TEXT, bold=True)
text(slide, "Сайт: phyzix.tail67d4c3.ts.net      Код: github.com/DaForLcK/phyzix-downloads",
     0.6, 6.92, 12.1, 0.25, size=10, color=DIM)
# right screenshot
add_picture_border(slide, SHOTS / "home.png", 7.55, 1.25, 5.18, 3.3, crop_bottom=0.26)
text(slide, "Интерфейс приложения PHYZIX", 7.55, 4.68, 5.15, 0.25, size=10, color=DIM, italic=True)
add_notes(slide, "Здравствуйте! Меня зовут Гончаров Семён Павлович, я обучающийся 10 «И» класса Лицея «Воробьевы горы». Представляю проект PHYZIX — интерактивный практикум по физике для 7–11 классов. Проект объединяет теорию, опыты, задачи, личную программу и соревнования в одном веб-приложении.")

# ---------------------------------------------------------------- slide 2
slide = new_slide()
y = header(slide, "Почему физика даётся тяжело?", "Формулы оторваны от опыта, а темп обучения не подстраивается под ученика.", "ПРОБЛЕМА")
problems = [
    ("1", "Абстрактность", "Законы и формулы остаются набором символов, пока их не видно в реальном опыте и в бытовых ситуациях."),
    ("2", "Разрозненность", "Теория, задачник, лаборатории и подготовка к экзаменам живут в разных местах и не связаны между собой."),
    ("3", "Нет обратной связи", "Ученик долго ждёт проверки, не понимает, где ошибся, и теряет мотивацию идти дальше."),
    ("4", "Один темп для всех", "Школьная программа не учитывает разницу в подготовке, целях и скорости освоения материала."),
]
for i, (num, title, desc) in enumerate(problems):
    col = i % 2
    row = i // 2
    left = 0.6 + col * 6.16
    top = 2.05 + row * 2.12
    shape_rect(slide, left, top, 5.97, 1.88)
    text(slide, num, left + 0.25, top + 0.18, 0.65, 0.45, size=22, color=SKY, bold=True)
    text(slide, title, left + 1.02, top + 0.2, 4.7, 0.42, size=19, color=TEXT, bold=True)
    text(slide, desc, left + 1.02, top + 0.7, 4.65, 0.95, size=13.5, color=MUTED, line_spacing=1.18)
shape_rect(slide, 0.6, 6.38, 12.13, 0.48, fill=CARD_2, line=None)
text(slide, "Нужна среда, где ученик видит закон в действии, сразу получает обратную связь и понимает, какой шаг делать следующим.",
     0.82, 6.48, 11.7, 0.3, size=12.5, color=TEXT)
add_notes(slide, "Обозначим проблему: физика часто воспринимается как набор формул. Ученику не хватает наглядности, немедленной проверки и индивидуального темпа. Отсюда — потеря интереса и формальные знания.")

# ---------------------------------------------------------------- slide 3
slide = new_slide()
header(slide, "PHYZIX: единая среда для изучения физики", "Шесть связанных модулей закрывают путь от первого знакомства с законом до результата.", "РЕШЕНИЕ")
features = [
    ("Теория и формулы", "Темы 7–11 классов, формулы, словарь терминов, разборы ОГЭ и ЕГЭ.", SKY),
    ("Виртуальные лаборатории", "Интерактивные опыты: меняешь параметры — видишь, как меняется физика.", CYAN),
    ("Практикум", "Качественные и расчётные задачи с проверкой, подсказками и решениями.", EMERALD),
    ("Личная программа", "Класс, темп и цель → маршрут из уроков, контрольных и итоговой работы.", VIOLET),
    ("Встроенный помощник", "Подробнее объясняет тему по готовым ответам, разбирает задачи и приводит бытовые примеры.", AMBER),
    ("Соревнования", "Соло на время, онлайн-дуэли и рейтинг по контрольным режимам.", ROSE),
]
for i, (title, desc, accent) in enumerate(features):
    col = i % 3
    row = i // 3
    left = 0.6 + col * 4.09
    top = 2.02 + row * 2.18
    shape_rect(slide, left, top, 3.95, 1.98)
    shape_rect(slide, left + 0.24, top + 0.24, 0.36, 0.06, fill=accent, line=None, rounded=False)
    text(slide, title, left + 0.24, top + 0.4, 3.5, 0.42, size=17, color=TEXT, bold=True)
    text(slide, desc, left + 0.24, top + 0.92, 3.45, 0.9, size=12.5, color=MUTED, line_spacing=1.18)
text(slide, "Один аккаунт — одна траектория обучения — понятный следующий шаг.", 0.6, 6.55, 12.1, 0.35, size=14, color=SKY, bold=True, align=PP_ALIGN.CENTER)
add_notes(slide, "PHYZIX — это не отдельный задачник и не только теория. Это шесть модулей, которые работают вместе: ученик читает теорию, пробует в лаборатории, решает задачи, идёт по личной программе и может проверить себя в соревновании.")

# ---------------------------------------------------------------- slide 4
slide = new_slide()
header(slide, "Персональный учебный маршрут", "Программа собирается под класс, темп и цель ученика.", "ПРОГРАММА")
steps = [
    ("1", "Выбор", "Класс 7–11,\nтемп и цель"),
    ("2", "Маршрут", "Темы, уроки\nи контрольные"),
    ("3", "Практика", "Урок дня,\nразбор и задания"),
    ("4", "Итог", "Контрольные\nи итоговая работа"),
]
for i, (num, title, desc) in enumerate(steps):
    left = 0.6 + i * 3.1
    shape_rect(slide, left, 1.95, 2.78, 1.28, fill=CARD_2)
    text(slide, num, left + 0.18, 2.08, 0.4, 0.35, size=20, color=SKY, bold=True)
    text(slide, title, left + 0.68, 2.08, 1.95, 0.32, size=16, color=TEXT, bold=True)
    text(slide, desc, left + 0.18, 2.5, 2.45, 0.6, size=11.5, color=MUTED, line_spacing=1.12)
    if i < 3:
        text(slide, "→", left + 2.81, 2.4, 0.25, 0.3, size=18, color=SKY, bold=True, align=PP_ALIGN.CENTER)
# left card
shape_rect(slide, 0.6, 3.5, 5.95, 3.4)
text(slide, "Как это работает", 0.88, 3.72, 4.8, 0.4, size=19, color=TEXT, bold=True)
bullets = [
    "Три темпа: пошаговый, ровный, ускоренный.",
    "Три цели: средний, высокий, олимпиадный уровень.",
    "Один шаг в день: урок или контрольная по теме.",
    "Контрольная засчитывается при результате не ниже 90%.",
    "Прогресс сохраняется в аккаунте или в гостевом режиме.",
]
text(slide, "\n".join("•  " + b for b in bullets), 0.88, 4.25, 5.35, 2.35, size=13.5, color=MUTED, line_spacing=1.25, space_after=7)
# right stats
stats = [("7–11", "классы", SKY), ("3", "темпа", CYAN), ("3", "цели", EMERALD), ("1", "шаг в день", VIOLET)]
for i, (num, label, color) in enumerate(stats):
    col = i % 2
    row = i // 2
    left = 6.85 + col * 2.96
    top = 3.5 + row * 1.72
    shape_rect(slide, left, top, 2.8, 1.55)
    text(slide, num, left + 0.22, top + 0.22, 2.3, 0.72, size=38, color=color, bold=True)
    text(slide, label, left + 0.24, top + 1.02, 2.35, 0.3, size=12.5, color=MUTED)
add_notes(slide, "Учебная программа — сердце PHYZIX. Ученик выбирает класс, темп и цель, а система строит маршрут из уроков и контрольных. Каждый день открывается следующий шаг, а контрольная требует не менее 90% верных ответов.")

# ---------------------------------------------------------------- slide 5
slide = new_slide()
header(slide, "Виртуальные лаборатории", "Показываю две модели: закон Архимеда и рычаг — их параметры, расчёт и код сцены.", "ЛАБОРАТОРИИ")
featured_labs = [
    ("Закон Архимеда", "плавание тел", "Меняем плотность жидкости и объём тела — видим силу Архимеда и глубину погружения.", SKY),
    ("Рычаг и моменты", "равновесие", "Меняем массы и плечи — проверяем равенство моментов сил.", CYAN),
]
for i, (title, sub, desc, color) in enumerate(featured_labs):
    top = 1.95 + i * 1.55
    shape_rect(slide, 0.6, top, 5.85, 1.35)
    shape_rect(slide, 0.82, top + 0.28, 0.08, 0.8, fill=color, line=None, rounded=False)
    text(slide, title, 1.06, top + 0.2, 4.95, 0.35, size=18, color=TEXT, bold=True)
    text(slide, sub, 1.06, top + 0.58, 4.95, 0.24, size=11, color=color, bold=True)
    text(slide, desc, 1.06, top + 0.84, 4.95, 0.38, size=11.5, color=MUTED, line_spacing=1.1)
shape_rect(slide, 0.6, 5.15, 5.85, 1.4, fill=CARD_2, line=BORDER)
text(slide, "Что важно на защите", 0.86, 5.32, 4.8, 0.3, size=13, color=TEXT, bold=True)
text(slide, "Могу открыть код сцены и объяснить формулы: F_A = ρgV и M₁ = M₂.\nОстальные опыты приложения — в демонстрации.",
     0.86, 5.68, 5.3, 0.75, size=11, color=MUTED, line_spacing=1.15)
add_picture_border(slide, SHOTS / "lab.png", 6.85, 1.95, 5.88, 4.75, crop_bottom=0.08)
text(slide, "В каждом опыте есть параметры и вопросы для наблюдения.", 6.85, 6.82, 5.85, 0.25, size=10.5, color=DIM, italic=True)
add_notes(slide, "Лаборатории — это интерактивные симуляторы. На защите показываю две модели: плавание тел и рычаг. Могу открыть код сцены и объяснить, как параметры связаны с формулами F_A = ρgV и M₁ = M₂. Остальные опыты доступны в приложении.")

# ---------------------------------------------------------------- slide 6
slide = new_slide()
header(slide, "Практикум: задачи с проверкой", "Качественные вопросы и расчётные задачи: подсказки, решения и разбор ошибок.", "ПРАКТИКА")
stats = [("Проверка", "единицы и допуски", SKY), ("Подсказки", "к каждой задаче", CYAN), ("Разбор", "решения и ошибки", EMERALD), ("Уровни", "от базового к олимпиадному", VIOLET)]
for i, (num, label, color) in enumerate(stats):
    left = 0.6 + i * 3.09
    shape_rect(slide, left, 1.95, 2.9, 1.42)
    text(slide, num, left + 0.2, 2.18, 2.5, 0.55, size=23, color=color, bold=True)
    text(slide, label, left + 0.22, 2.82, 2.5, 0.3, size=11.5, color=MUTED)
shape_rect(slide, 0.6, 3.65, 5.95, 3.25)
text(slide, "Что внутри", 0.88, 3.85, 4.8, 0.4, size=19, color=TEXT, bold=True)
items = [
    "Проверка ответов с единицами измерения и допусками.",
    "Десятичная запятая, дроби, формулы и разные формы записи.",
    "Подсказки, подробные решения и разбор ошибок.",
    "Подбор задач по классу, типу и уровню сложности.",
]
text(slide, "\n".join("•  " + b for b in items), 0.88, 4.35, 5.35, 2.2, size=13.5, color=MUTED, line_spacing=1.22, space_after=8)
shape_rect(slide, 6.78, 3.65, 5.95, 3.25)
text(slide, "Теория рядом", 7.06, 3.85, 4.8, 0.4, size=19, color=TEXT, bold=True)
items2 = [
    "Формулы и объяснения по темам 7–11 классов.",
    "Словарь физических терминов.",
    "Разборы заданий ОГЭ и ЕГЭ.",
    "Подробные ответы встроенного помощника по готовым материалам.",
]
text(slide, "\n".join("•  " + b for b in items2), 7.06, 4.35, 5.35, 2.2, size=13.5, color=MUTED, line_spacing=1.22, space_after=8)
add_notes(slide, "В практикуме есть качественные и расчётные задачи. Проверка учитывает единицы измерения, допуски и разные формы записи ответа, а к задачам есть подсказки и подробные решения. Теория и справочник находятся рядом.")

# ---------------------------------------------------------------- slide 7
slide = new_slide()
header(slide, "Личная учебная программа", "Понятный следующий шаг каждый день — как в хорошем учебном тренажёре.", "ПРОГРАММА")
left_items = [
    ("Выбор под себя", "Класс, темп и цель определяют сложность и порядок тем."),
    ("Уроки и контрольные", "Каждый шаг — короткий урок с заданиями или контрольная по теме."),
    ("Видимый прогресс", "Шаг, процент прохождения и следующий урок всегда перед глазами."),
    ("Синхронизация", "Прогресс сохраняется в аккаунте; гостевую программу можно перенести после входа."),
]
for i, (title, desc) in enumerate(left_items):
    top = 1.95 + i * 1.13
    shape_rect(slide, 0.6, top, 5.75, 0.98)
    shape_rect(slide, 0.82, top + 0.22, 0.08, 0.54, fill=[SKY, CYAN, EMERALD, VIOLET][i], line=None, rounded=False)
    text(slide, title, 1.06, top + 0.14, 4.95, 0.3, size=15.5, color=TEXT, bold=True)
    text(slide, desc, 1.06, top + 0.47, 4.95, 0.42, size=11.5, color=MUTED, line_spacing=1.1)
add_picture_border(slide, SHOTS / "learning.png", 6.65, 1.95, 6.08, 4.35, crop_bottom=0.18)
text(slide, "Класс, темп и цель определяют маршрут ученика", 0.6, 6.58, 5.9, 0.3, size=12, color=SKY, bold=True)
add_notes(slide, "Личная программа показывает ученику, что делать сегодня. Это снижает тревожность от большого объёма и формирует привычку регулярных занятий. Прогресс можно хранить в аккаунте и продолжать с другого устройства.")

# ---------------------------------------------------------------- slide 8
slide = new_slide()
header(slide, "Встроенный помощник", "Не отдельный ИИ-чат, а часть PHYZIX: подробнее объясняет тему по готовым ответам и учитывает контекст.", "ПОМОЩНИК")
helper_features = [
    ("Подробнее объясняет тему", "Раскрывает закон или понятие по заранее подготовленным ответам."),
    ("Отвечает на учебные вопросы", "Отвечает на типовые вопросы по курсу, без свободной беседы."),
    ("Учитывает контекст", "Учитывает, какая тема, задача или лаборатория открыта."),
    ("Помогает в лаборатории", "Объясняет результат опыта и предлагает связанное задание."),
]
for i, (title, desc) in enumerate(helper_features):
    top = 1.95 + i * 1.08
    shape_rect(slide, 0.6, top, 5.7, 0.94)
    text(slide, title, 0.84, top + 0.14, 4.95, 0.3, size=15, color=TEXT, bold=True)
    text(slide, desc, 0.84, top + 0.45, 5.2, 0.4, size=11.5, color=MUTED, line_spacing=1.1)
# chat mock
shape_rect(slide, 6.55, 1.95, 6.18, 4.1, fill=CARD_2)
shape_rect(slide, 6.78, 2.2, 5.72, 0.5, fill=RGBColor(0x1D, 0x4E, 0x89), line=None, radius=0.4)
text(slide, "Почему рычаг даёт выигрыш в силе?", 6.98, 2.3, 5.2, 0.3, size=12, color=TEXT, bold=True)
shape_rect(slide, 6.78, 2.9, 5.72, 2.35, fill=CARD, line=BORDER, radius=0.08)
rich_text(slide, [
    {"runs": [("Помощник PHYZIX", 12, SKY, True)], "space_after": 6},
    {"runs": [("Рычаг в равновесии, когда моменты сил равны:\n", 12, TEXT, False)], "space_after": 2, "line_spacing": 1.15},
    {"runs": [("M₁ = M₂  →  F₁ · l₁ = F₂ · l₂", 13, TEXT, True)], "space_after": 6, "line_spacing": 1.15},
    {"runs": [("Если плечо больше, для той же силы нужен меньший груз. Поэтому длинный рычаг позволяет поднять тяжёлое тело меньшей силой.", 11.5, MUTED, False)], "line_spacing": 1.15},
], 6.98, 3.08, 5.32, 2.0)
text(slide, "Отвечает по готовым материалам и видит, что открыто в приложении.\nБез внешнего ИИ и без свободной беседы.", 6.78, 5.45, 5.7, 0.5, size=10.5, color=DIM, line_spacing=1.15)
add_notes(slide, "Встроенный помощник — это не отдельный ИИ и не свободный чат. Он работает по заранее подготовленным ответам и вопросам: может подробнее объяснить тему, помочь разобрать задачу, ответить на типовой вопрос. При этом он глубоко встроен в приложение: учитывает, какая тема, задача или лаборатория открыта, поэтому подсказка всегда относится к текущей ситуации ученика.")

# ---------------------------------------------------------------- slide 9
slide = new_slide()
header(slide, "Соревнования и рейтинг", "Соло на время, дуэли с другими учениками и рейтинг по контрольным режимам.", "СОРЕВНОВАНИЯ")
modes = [
    ("Соло на время", "Задачи не заканчиваются, пока идёт время. За верный ответ — очки и рейтинг, за серию — бонус.", SKY),
    ("Онлайн-дуэль", "Вызов по коду комнаты: одинаковые задания, счёт и рейтинг после завершения.", CYAN),
    ("Рейтинг", "Таблица лидеров по классу, типу задач, сложности и контролю времени.", EMERALD),
]
for i, (title, desc, color) in enumerate(modes):
    top = 1.95 + i * 1.13
    shape_rect(slide, 0.6, top, 5.55, 0.98)
    shape_rect(slide, 0.82, top + 0.2, 0.42, 0.58, fill=color, line=None, radius=0.25)
    text(slide, str(i + 1), 0.82, top + 0.33, 0.42, 0.3, size=14, color=BG, bold=True, align=PP_ALIGN.CENTER)
    text(slide, title, 1.42, top + 0.14, 4.6, 0.3, size=15.5, color=TEXT, bold=True)
    text(slide, desc, 1.42, top + 0.47, 4.55, 0.45, size=11.3, color=MUTED, line_spacing=1.1)
shape_rect(slide, 0.6, 5.45, 5.55, 1.35, fill=CARD_2)
text(slide, "Честное правило", 0.84, 5.58, 4.8, 0.3, size=14, color=TEXT, bold=True)
text(slide, "Попытка засчитывается, если дан хотя бы один ответ. При досрочном выходе приложение честно предупреждает, что попытка уже пойдёт в зачёт.",
     0.84, 5.92, 5.05, 0.75, size=11.3, color=MUTED, line_spacing=1.15)
add_picture_border(slide, SHOTS / "contest.png", 6.42, 1.95, 6.31, 4.35, crop_bottom=0.18)
add_notes(slide, "Соревновательный режим добавляет азарт и регулярную практику. Соло-раунд тренирует скорость, дуэль — устойчивость в сравнении с другим учеником, а рейтинг показывает прогресс по конкретному контрольному режиму.")

# ---------------------------------------------------------------- slide 10
slide = new_slide()
header(slide, "Доступно с любого устройства", "Одна кодовая база — браузер, установка как приложение и native-сборки.", "ДОСТУПНОСТЬ")
access = [
    ("Браузер и PWA", "Открывается на ПК, планшете и смартфоне. Устанавливается как приложение и работает офлайн.", SKY),
    ("Офлайн-режим", "Теория, задачник, лаборатории и гостевая программа доступны без подключения к сети.", CYAN),
    ("Тёмная и светлая тема", "Комфортное чтение и работа с формулами при любом освещении.", VIOLET),
    ("Native-сборки", "Windows, macOS, Linux, Android и iOS — отдельные сборки из общего репозитория.", EMERALD),
]
for i, (title, desc, color) in enumerate(access):
    col = i % 2
    row = i // 2
    left = 0.6 + col * 6.16
    top = 1.95 + row * 2.15
    shape_rect(slide, left, top, 5.97, 1.92)
    shape_rect(slide, left + 0.26, top + 0.28, 0.5, 0.08, fill=color, line=None, rounded=False)
    text(slide, title, left + 0.26, top + 0.48, 5.35, 0.4, size=18, color=TEXT, bold=True)
    text(slide, desc, left + 0.26, top + 0.98, 5.3, 0.78, size=12.5, color=MUTED, line_spacing=1.18)
text(slide, "Ученик может начать на уроке в браузере, а продолжить дома с телефона.", 0.6, 6.5, 12.1, 0.35, size=14, color=SKY, bold=True, align=PP_ALIGN.CENTER)
add_notes(slide, "PHYZIX доступен не только в браузере: это PWA, которое устанавливается как приложение и умеет работать офлайн. Кроме того, есть native-сборки для популярных платформ.")

# ---------------------------------------------------------------- slide 11
slide = new_slide()
header(slide, "Архитектура и технологии", "Современный веб-стек, который легко развивать и недорого поддерживать.", "ТЕХНОЛОГИИ")
# flow boxes
def flow_box(left, top, width, height, title, lines, accent):
    shape_rect(slide, left, top, width, height)
    shape_rect(slide, left, top, width, 0.07, fill=accent, line=None, rounded=False)
    text(slide, title, left + 0.22, top + 0.25, width - 0.44, 0.35, size=16, color=TEXT, bold=True)
    text(slide, "\n".join(lines), left + 0.22, top + 0.72, width - 0.44, height - 0.85, size=11.5, color=MUTED, line_spacing=1.2)

flow_box(0.6, 2.05, 3.55, 2.15, "Клиент", ["React 19 · Vite 8", "TypeScript · Tailwind 4", "PWA · офлайн-кэш"], SKY)
flow_box(4.89, 2.05, 3.55, 2.15, "API Worker", ["Аккаунт и профиль", "Программа и дуэли", "Помощник и справочник"], CYAN)
flow_box(9.18, 2.05, 3.55, 2.15, "Данные и сервисы", ["D1 / SQLite", "Supabase Auth", "База ответов помощника"], EMERALD)
for x in (4.25, 8.54):
    text(slide, "→", x, 2.85, 0.55, 0.4, size=26, color=SKY, bold=True, align=PP_ALIGN.CENTER)
# bottom cards
bottom = [
    ("Локальный запуск", "Express + Vite для разработки; Worker + SQLite для домашнего сервера."),
    ("Проверки", "Автотесты логики, TypeScript без ошибок и сборка Worker и PWA."),
    ("Безопасность", "HttpOnly-cookie, HTTPS, проверка Origin, разделение гостевых и серверных данных."),
]
for i, (title, desc) in enumerate(bottom):
    left = 0.6 + i * 4.09
    shape_rect(slide, left, 4.72, 3.95, 1.55, fill=CARD_2)
    text(slide, title, left + 0.22, 4.9, 3.5, 0.32, size=14, color=TEXT, bold=True)
    text(slide, desc, left + 0.22, 5.3, 3.5, 0.8, size=11.2, color=MUTED, line_spacing=1.16)
text(slide, "Проект можно развернуть в облаке или на собственном ПК без покупки сервера.", 0.6, 6.5, 12.1, 0.35, size=13.5, color=SKY, bold=True, align=PP_ALIGN.CENTER)
add_notes(slide, "Технически PHYZIX — это React-приложение и Worker API. Данные хранятся в D1 или SQLite, вход по почте работает через Supabase, а встроенный помощник использует подготовленную базу ответов и контекст приложения. Проект покрыт автотестами и собирается в один Worker.")

# ---------------------------------------------------------------- slide 12
slide = new_slide()
header(slide, "Кому и как помогает PHYZIX", "Один инструмент для ученика, учителя и школы.", "ПОЛЬЗА")
audiences = [
    ("Ученик 7–11", ["Разбирает тему в удобном темпе.", "Тренируется на задачах своего уровня.", "Готовится к ОГЭ и ЕГЭ.", "Видит прогресс и соревнуется."], SKY),
    ("Учитель", ["Использует лаборатории на уроке.", "Подбирает задания для класса и дома.", "Объясняет сложные темы наглядно.", "Организует физические турниры."], CYAN),
    ("Школа и родители", ["Единая программа по физике.", "Понятный прогресс без лишней отчётности.", "Доступ с любого устройства.", "Бесплатная основа для занятий."], EMERALD),
]
for i, (title, items, accent) in enumerate(audiences):
    left = 0.6 + i * 4.09
    shape_rect(slide, left, 1.95, 3.95, 4.25)
    shape_rect(slide, left, 1.95, 3.95, 0.08, fill=accent, line=None, rounded=False)
    text(slide, title, left + 0.26, 2.24, 3.4, 0.42, size=20, color=TEXT, bold=True)
    text(slide, "\n".join("•  " + item for item in items), left + 0.26, 2.95, 3.45, 2.9, size=13.2, color=MUTED, line_spacing=1.28, space_after=8)
text(slide, "Сценарии: урок, домашнее задание, подготовка к экзамену, кружок и соревнование.", 0.6, 6.5, 12.1, 0.35, size=14, color=SKY, bold=True, align=PP_ALIGN.CENTER)
add_notes(slide, "PHYZIX полезен сразу трём группам: ученик получает понятный путь и тренировку, учитель — готовые интерактивные материалы и сценарии, школа и родители — единую бесплатную основу для занятий.")

# ---------------------------------------------------------------- slide 13
slide = new_slide()
header(slide, "Что уже сделано и что дальше", "Проект работает, опубликован и продолжает развиваться.", "СТАТУС И ПЛАНЫ")
shape_rect(slide, 0.6, 1.95, 5.95, 4.3)
text(slide, "Уже в проекте", 0.88, 2.15, 5.0, 0.4, size=20, color=EMERALD, bold=True)
done = [
    "Теория, задачи, каталог и личная программа.",
    "Интерактивные лаборатории.",
    "Проверка ответов, подсказки и решения.",
    "Личная программа и сохранение прогресса.",
    "Помощник по готовым материалам.",
    "Соло-раунды, дуэли и рейтинги.",
    "PWA, офлайн-режим и native-сборки.",
    "Часть материалов сделана с ИИ и проверяется вручную.",
]
text(slide, "\n".join("•  " + item for item in done), 0.88, 2.65, 5.3, 3.3, size=12.5, color=MUTED, line_spacing=1.18, space_after=5)
shape_rect(slide, 6.78, 1.95, 5.95, 4.3)
text(slide, "Ближайшие шаги", 7.06, 2.15, 5.0, 0.4, size=20, color=AMBER, bold=True)
next_steps = [
    "Расширять базу ответов и сценариев помощника.",
    "Расширять банк задач и лаборатории.",
    "Сделать кабинет учителя и классы.",
    "Добавить аналитику прогресса.",
    "Развивать олимпиадные режимы.",
    "Подготовить стабильные мобильные релизы.",
]
text(slide, "\n".join("•  " + item for item in next_steps), 7.06, 2.7, 5.3, 3.0, size=13.5, color=MUTED, line_spacing=1.22, space_after=6)
text(slide, "Проект открыт к сотрудничеству и пилотированию в школах.", 0.6, 6.55, 12.1, 0.35, size=14, color=SKY, bold=True, align=PP_ALIGN.CENTER)
add_notes(slide, "Проект работает как учебный прототип. Честно скажу: часть задач и материалов подготовлена с помощью ИИ, сейчас я проверяю их вручную. В планах — расширение контента, учительские инструменты и пилотная проверка в классе.")

# ---------------------------------------------------------------- slide 14
slide = new_slide()
shape_rect(slide, 0, 0, 13.333, 0.07, fill=SKY, line=None, rounded=False)
slide.shapes.add_picture(str(LOGO), Inches(0.6), Inches(0.55), height=Inches(1.05))
text(slide, "PHYZIX", 1.85, 0.6, 4.5, 0.9, size=46, color=TEXT, bold=True)
text(slide, "Физика, которую можно потрогать", 0.6, 2.05, 12.1, 0.8, size=38, color=TEXT, bold=True)
text(slide, "Теория, лаборатории, задачник, личная программа, помощник и соревнования", 0.6, 3.05, 12.1, 0.45, size=17, color=SKY, bold=True)
shape_rect(slide, 0.6, 4.0, 12.13, 0.012, fill=BORDER, line=None, rounded=False)
links = [
    ("Сайт проекта", "phyzix.tail67d4c3.ts.net", SKY),
    ("Исходный код", "github.com/DaForLcK/phyzix-downloads", CYAN),
    ("Страница загрузки", "daforlck.github.io/phyzix-downloads", EMERALD),
]
for i, (label, url, color) in enumerate(links):
    left = 0.6 + i * 4.09
    shape_rect(slide, left, 4.45, 3.85, 1.15, fill=CARD)
    text(slide, label, left + 0.22, 4.6, 3.4, 0.28, size=11, color=MUTED, bold=True)
    text(slide, url, left + 0.22, 4.96, 3.45, 0.35, size=11.5, color=color, bold=True)
text(slide, "Спасибо за внимание!", 0.6, 6.2, 12.1, 0.6, size=28, color=TEXT, bold=True, align=PP_ALIGN.CENTER)
text(slide, "Будем рады вопросам и сотрудничеству", 0.6, 6.85, 12.1, 0.3, size=12.5, color=MUTED, align=PP_ALIGN.CENTER)
add_notes(slide, "Спасибо за внимание! Приглашаем к вопросам, пилотированию в школах и сотрудничеству. Ссылки на сайт, исходный код и страницу загрузки — на слайде.")

prs.save(OUT)
print(f"Saved: {OUT}")
