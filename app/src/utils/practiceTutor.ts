import { CURRICULUM_DATA } from '../data/curriculumData';
import { findSimilarLiteratureTask, isGradableLiteratureTask, literatureLevel, literaturePool } from '../data/literatureSets';
import type { PracticeAnswerPart } from '../data/practiceEditions';
import type { PracticeTask } from '../data/practiceTaskBank';
import { isFormulaAnswer, matchesWrittenAnswer } from './answerMatcher';
import { numberInUnit, parseEngineeringNumber } from './checkEngineeringAnswer';
import { studyAddress } from './pageAddress';

export type PracticeTutorHint = { label: string; hint: string };
type Skill = [pattern: RegExp, theoryId: string, hint: string, lawId?: string];
const skills: Record<string, Skill[]> = {
  'pressure-7': [
    [/сообщающ|u-образн|керосин.*кран/, 'c7-pressure', 'Сравни давления на одной высоте в соединённых столбах. Учитывай плотность каждой жидкости.', 'l7-communicating-vessels'],
    [/гидравлическ|мал(?:ый|ого) порш|больш(?:ой|ого) порш/, 'c7-pascal', 'Сравни давления на поршнях. Одно и то же давление даёт разную силу на разных площадях.', 'l7-hydraulic-machine'],
    [/гидростатич|атмосферн|глубин|столб|дно сосуда/, 'c7-pressure', 'Выясни, требуется давление одного столба жидкости или полное давление с учётом давления над поверхностью.', 'l7-hydrostatic'],
    [/площад[ьи]|опор|подошв|лыж/, 'c7-pressure', 'В расчёт входит площадь той поверхности, которая действительно соприкасается с опорой.', 'l7-solid-pressure'],
  ],
  'archimedes-7': [
    [/плава[ею]|плавать|всплы|утон|погруженн.*част/, 'c7-floating', 'Для плавающего тела приравняй его вес весу вытесненной жидкости. В расчёт входит погружённая часть.'],
    [/динамометр|выталкива|архимед|вытеснен/, 'c7-archimedes', 'Запиши направленные вверх и вниз силы отдельно. Показание динамометра зависит от их разности.'],
  ],
  'lever-7': [
    [/рычаг|момент|коромысл|точк[аиу] опоры/, 'c7-mechanisms', 'Отмерь плечо перпендикулярно линии действия силы и сравни моменты в обе стороны от опоры.', 'l7-lever-rule'],
    [/блок|нить|канат/, 'c7-mechanisms', 'Посчитай ветви нити, которые поддерживают подвижный блок. Свободный конец и ось дают разные силы.', 'l7-golden-rule'],
    [/кпд|полезн.*работ|наклонн.*плоскост/, 'c7-efficiency', 'Сначала определи полезную работу, затем сравни её с затраченной.'],
  ],
  'diffusion-7': [
    [/плотност|сплав|полост/, 'c7-density', 'Для средней плотности раздели общую массу на весь объём, включая полости. Для сплошного материала считай его собственный объём.'],
    [/диффуз|броунов|перемеш|запах/, 'c7-diffusion', 'Для объяснения учитывай хаотическое движение частиц и выясни, что изменилось в среде или температуре.'],
    [/молекул|частиц|атом/, 'c7-structure', 'Различи, о чём спрашивают: о движении частиц, расстоянии между ними или их взаимодействии.'],
  ],
  'thermal-8': [
    [/влажност|насыщенн.*пар|точк[ауи] росы/, 'c8-humidity', 'Сравни фактическое давление водяного пара с давлением насыщенного пара при той же температуре.'],
    [/плавлен|кристаллиз|испарен|парообраз|кипен|конденсац|лед|льд/, 'c8-phase-changes', 'Раздели нагрев и фазовый переход. Теплота перехода зависит от массы вещества, которое действительно меняет фазу.'],
    [/сгоран|топлив|калорийн/, 'c8-fuel', 'Различи теплоту сгорания всей порции топлива и энергию, которая пошла на полезный нагрев.'],
    [/теплопередач|конвекц|теплопровод|излучен/, 'c8-heat-transfer', 'Определи, передаётся ли энергия через вещество, поток жидкости или газа либо излучение.'],
    [/теплот|теплоемк|калорим|нагрев|остыва/, 'c8-heat-capacity', 'Для каждого тела бери собственное изменение температуры. Сравни отданную и полученную теплоту.'],
  ],
  'ohm-8': [
    [/последовательн/, 'c8-circuits', 'В последовательной цепи через все элементы течёт один и тот же ток. Сравни напряжения на отдельных участках.', 'l8-series-law'],
    [/параллельн|ветв|суммарн.*сопротив/, 'c8-circuits', 'Отметь узлы схемы. При параллельном соединении одинаково напряжение, при последовательном — ток.', 'l8-parallel-law'],
    [/мощност|джоул|нагрев|работ.*ток|количеств.*теплот/, 'c8-power-heat', 'Различи мощность и энергию. Чтобы перейти от мощности к работе тока, учитывай время.'],
    [/удельн|сечени|длин.*проволок/, 'c8-current-resistance', 'Проверь, как сопротивление зависит от длины и площади поперечного сечения, и переведи сечение в нужные единицы.'],
    [/ток|напряжен|резистор|сопротив/, 'c8-ohm-law', 'Подставляй ток, напряжение и сопротивление для одного и того же участка цепи.'],
  ],
  'optics-8': [
    [/линз|фокус|диоптр/, 'c8-lenses', 'Различи фокусное расстояние, расстояние до предмета и расстояние до изображения. Проверь знаки для мнимого изображения.'],
    [/преломл|призм|границ.*сред/, 'c8-optics-reflection', 'Углы измеряются от нормали. Применяй закон преломления отдельно на каждой границе.', 'l8-snells-law'],
    [/зеркал|отражен/, 'c8-optics-reflection', 'Построй нормаль к зеркалу и сравни углы лучей относительно неё.', 'l8-reflection-law'],
  ],
  'magnetic-8': [[/магнит|катушк|ампер/, 'c8-magnetic-field', 'Сначала определи направления поля и тока. Для силы важно, перпендикулярны ли они.']],
  'newton-9': [
    [/окружност|центрострем|по кругу/, 'c9-kinematics', 'Центростремительное ускорение направлено к центру. Найди составляющую силы вдоль этого направления.', 'l9-centripetal'],
    [/сил[ауые]|ускорен|вес|ньютон/, 'c9-dynamics', 'Нарисуй силы на выбранном теле. Ускорение определяется их векторной суммой.', 'l9-newton-2'],
  ],
  'momentum-9': [[/импульс|столкновен|удар|тележк|отдач/, 'c9-momentum', 'Выбери положительное направление и запиши импульсы до и после взаимодействия со знаками.']],
  'pendulum-9': [
    [/звук|эхо|резонанс/, 'c9-sound-resonance', 'Уточни, проходит ли звук путь в одну сторону или туда и обратно.'],
    [/маятник|колебан|период|частот/, 'c9-oscillations', 'Различи период одного колебания и число колебаний в секунду.'],
  ],
  'nuclear-9': [
    [/полураспад|активност|радиоактив|распад/, 'c9-radioactivity', 'За каждый период полураспада делится пополам число ещё не распавшихся ядер.'],
    [/реакци|энерги.*связ|дефект масс/, 'c9-nuclear-reactions', 'Сравни суммарные зарядовое и массовое числа по обе стороны записи реакции.'],
    [/ядр|изотоп|электрон/, 'c9-atom-structure', 'Зарядовое число определяет число протонов. Массовое число учитывает ещё и нейтроны.'],
  ],
  'ballistics-10': [[/брос|траектор|полет|баллистик/, 'c10-mechanics-ballistics', 'Разложи движение на горизонтальную и вертикальную составляющие. Ускорение тяжести действует только по вертикали.']],
  'mkt-gaslaws-10': [
    [/изохор|изобар|изотерм|порш[ен]|сжима|расшир/, 'c10-isoprocesses', 'Сначала выясни, какая из величин остаётся постоянной. В газовых законах нужна абсолютная температура.'],
    [/молекул|концентрац|среднеквадрат/, 'c10-mkt', 'Различи массу одной молекулы, молярную массу и концентрацию.'],
    [/газ|баллон|давлен/, 'c10-clapeyron', 'Проверь единицы давления и объёма и переведи температуру в кельвины.'],
  ],
  'thermodynamics-10': [[/работ|теплот|энерг|адиабат|нагрев/, 'c10-thermodynamics', 'Уточни, кто совершает работу — газ или внешние силы. От этого зависит знак при записи первого закона.']],
  'coulomb-10': [[/заряд|кулон|электростат|конденсатор/, 'c10-electrostatics', 'Отдельно определи направление каждого вклада. Для силы взаимодействия учитывай квадрат расстояния.']],
  'faraday-11': [[/поток|индукц|виток|рамк|катушк/, 'c11-faraday-lenz', 'Определи, как меняется магнитный поток. По правилу Ленца наведённый ток противодействует именно этому изменению.']],
  'lorentz-11': [
    [/электрон|протон|заряженн.*частиц|лоренц/, 'c11-lorentz-ampere', 'В силе Лоренца участвует поперечная к полю составляющая скорости. Для отрицательного заряда направление силы меняется.', 'l11-lorentz-force'],
    [/проводник|рамк|ампер/, 'c11-lorentz-ampere', 'Сила Ампера определяется направлением обычного тока, а не движением электронов.', 'l11-ampere-force'],
  ],
  'oscillatory-circuit-11': [
    [/трансформатор|обмотк/, 'c11-transformer', 'Проверь, какую обмотку считают первичной. Отношения напряжений и токов у идеального трансформатора обратны.'],
    [/переменн.*ток|действующ|резонанс/, 'c11-ac-current', 'Различи амплитудное и действующее значения и проверь, какие сопротивления складываются со знаком.'],
    [/контур|конденсатор|катушк/, 'c11-oscillatory-circuit', 'Различи максимумы заряда и тока: электрическая и магнитная энергии достигают максимума в разные моменты.'],
  ],
  'wave-optics-11': [
    [/фотоэффект|фотон|работа выхода/, 'c11-photoelectric', 'Часть энергии фотона уходит на работу выхода. Остаток даёт кинетическую энергию электрона.'],
    [/дифракц|решетк|интерферен|полос|когерент/, 'c11-wave-optics', 'Для интерференции сравни разность хода с длиной волны. Для решётки проверь порядок максимума.'],
  ],
};

function skillFor(task: PracticeTask) {
  const wording = task.condition.toLowerCase().replaceAll('ё', 'е');
  return skills[task.topicId]?.find(([pattern]) => pattern.test(wording));
}

export function practiceTheoryLink(task: PracticeTask) {
  const skill = skillFor(task);
  const id = (skill ?? skills[task.topicId]?.at(-1))?.[1];
  const topic = Object.values(CURRICULUM_DATA).flat().find(item => item.id === id);
  if (!topic) return;
  const law = topic.laws.find(item => item.id === skill?.[3]);
  const href = studyAddress('theory', { grade: topic.grade, topic: topic.id, tab: 'laws' });
  return { title: law?.name ?? topic.name, href: law ? href + '#' + law.id : href };
}

export function practiceAnswerFields(task: PracticeTask): PracticeAnswerPart[] {
  if (task.answerParts?.length === 1 && task.acceptableAnswers.length) {
    const field = task.answerParts[0];
    return [{ ...field, answers: [...field.answers, ...task.acceptableAnswers] }];
  }
  return task.answerParts?.length ? task.answerParts : [{ label: 'Ответ', unit: task.unit, answers: task.acceptableAnswers }];
}

function pressureHint(task: PracticeTask, field: PracticeAnswerPart, difference: number, unit: string) {
  if (task.topicId !== 'pressure-7' || !/полно[ея]|абсолютн|избыточн|гидростатич/i.test(task.condition + field.label)) return;
  const given = task.condition.match(/(?:атмосферн\S*\s+давлени\S*|p\s*[_₀]?\s*(?:атм|0))\s*(?:равно|[=:])?\s*(\d+(?:[ \u00a0\u202f]\d{3})*(?:[.,]\d+)?)\s*(кПа|Па|МПа)/iu);
  if (!given) return;
  const atmosphere = numberInUnit({ value: Number(given[1].replace(/\s/g, '').replace(',', '.')), unit: given[2] }, unit);
  if (!atmosphere || Math.abs(Math.abs(difference) - atmosphere) > atmosphere * 0.02) return;
  const full = /полно[ея]|абсолютн/i;
  const excess = /избыточн|гидростатическ.*давлен|давлен.*столба/i;
  const asksFull = full.test(field.label) || (full.test(task.condition) && !excess.test(field.label));
  const asksExcess = excess.test(field.label) || (excess.test(task.condition) && !asksFull);
  if (difference > 0 && !asksFull) return;
  if (difference < 0 && !asksExcess) return;
  return difference > 0
    ? 'Разность совпадает с атмосферным давлением. Для полного давления добавь давление над поверхностью к давлению столба жидкости.'
    : 'В ответ, похоже, добавлено атмосферное давление. Если требуется избыточное давление, учитывай только вклад столба жидкости.';
}

function fieldHint(task: PracticeTask, field: PracticeAnswerPart, entered: string) {
  const expected = field.answers.map(parseEngineeringNumber).find(value => value !== null);
  const input = parseEngineeringNumber(entered);
  if (isFormulaAnswer(field)) return 'Проверь, какая величина должна остаться слева. Затем сравни знаки, скобки и обозначения переменных с условием.';
  if (expected && (field.unit || field.answers.every(answer => parseEngineeringNumber(answer) !== null))) {
    const unit = expected.unit || field.unit || '';
    if (!input) return 'Здесь нужен числовой результат. Проверь, что в поле записано итоговое число, а единица указана после него.';
    const value = numberInUnit(input, unit, field.temperatureKind);
    if (value === null) return unit ? `Проверь размерность. Для этой величины подходит единица «${unit}».` : 'В этом поле ожидается безразмерное число.';
    const tolerance = Math.abs(expected.value) * Math.max(0.01, field.relativeTolerance ?? 0);
    if (expected.value !== 0 && Math.abs(value + expected.value) <= tolerance) return 'Модуль результата совпадает. Проверь знак и выбранное положительное направление.';
    const pressure = pressureHint(task, field, expected.value - value, unit);
    if (pressure) return pressure;
    const factor = Math.abs(value / expected.value);
    if ([1e-6, 1e-3, 1e3, 1e6].some(scale => Math.abs(factor / scale - 1) < 0.02)) {
      return 'Ответ отличается на степень тысячи. Проверь приставки в исходных данных и перевод единиц перед подстановкой.';
    }
    if (expected.value !== 0 && Math.abs(value - expected.value) <= Math.abs(expected.value) * 0.05) {
      return 'Значение близко. Не округляй промежуточные расчёты и проверь точность, указанную в условии.';
    }
  }
  return skillFor(task)?.[2] || (task.type === 'quantitative'
    ? 'Проверь, что вычисляешь именно величину, указанную в этом поле. Сопоставь исходные данные с её формулой.'
    : 'Сверь вывод с условиями опыта. Проверь, какая величина меняется и какие величины остаются постоянными.');
}

export function practiceAttemptHints(task: PracticeTask, submitted: readonly string[]): PracticeTutorHint[] {
  return practiceAnswerFields(task).flatMap((field, index) => {
    const entered = submitted[index];
    if (!entered || matchesWrittenAnswer(entered, field)) return [];
    return [{ label: field.label, hint: fieldHint(task, field, entered) }];
  });
}

export function recommendPracticeTask(task: PracticeTask, bank: PracticeTask[], excluded: ReadonlySet<string>) {
  const original = task.condition.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const candidates = literaturePool(bank.filter(candidate => candidate.topicId === task.topicId &&
    candidate.id !== task.id && !excluded.has(candidate.id) &&
    literatureLevel(candidate.difficulty) === literatureLevel(task.difficulty) && isGradableLiteratureTask(candidate)), task.type)
    .filter(candidate => candidate.condition.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '') !== original);
  const skill = skillFor(task);
  const similar = findSimilarLiteratureTask(task, candidates, excluded) ?? (skill && candidates.find(candidate => skillFor(candidate) === skill));
  if (similar) return { task: similar, similar: true };
  if (candidates[0]) return { task: candidates[0], similar: false };
}
