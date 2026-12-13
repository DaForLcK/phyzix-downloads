import { numberInUnit, parseEngineeringNumber } from './checkEngineeringAnswer';
import type { PracticeAnswerPart } from '../data/practiceEditions';
import { equivalentWrittenAnswer } from './writtenSynonyms';

const normalize = (value: string) => value.trim().toLowerCase()
  .replace(/,/g, '.').replace(/[.;:](?!\d)/g, ' ').replace(/\s+/g, ' ').trim();

export function matchesAnswer(input: string, answers: string[], unit?: string, relativeTolerance = 0, temperatureKind?: 'absolute' | 'difference'): boolean {
  if (!input.trim()) return false;
  const entered = parseEngineeringNumber(input);
  return answers.some(answer => {
    if (!answer.trim()) return false;
    const expected = parseEngineeringNumber(answer);
    if (!expected) return normalize(input) === normalize(answer);
    if (!entered) return false;
    const target = expected.unit || unit || '';
    const actualValue = numberInUnit({ ...entered, unit: entered.unit || unit || '' }, target, temperatureKind);
    const tolerance = Math.abs(expected.value) * Math.max(relativeTolerance, 1e-12);
    return actualValue !== null && Math.abs(actualValue - expected.value) <= tolerance;
  });
}

const normalizeWritten = (value: string) => normalize(value.normalize('NFKC').replace(/^ответ\s*[:—–-]\s*/iu, '')).replace(/ё/g, 'е')
  .replace(/[!?]+$/u, '').trim();

const leadingConclusion = (value: string) => value.split(/[,—]\s*(?=(?:потому что|так как|поскольку|ведь)\s)/iu, 1)[0];

const mathSymbol = /[a-zα-ω]/iu;
const mathOperator = /[=*/×·⋅∙^√²³⁰¹⁴⁵⁶⁷⁸⁹]/u;
const mathText = (value: string) => mathSymbol.test(value) && mathOperator.test(value) && !parseEngineeringNumber(value);
const formulaText = (value: string) => mathText(value) && !/\p{Script=Cyrillic}/u.test(value);

export function isFormulaAnswer(field: PracticeAnswerPart) {
  return !!field.formulaVariable || (!field.unit && field.answers.length > 0 && field.answers.every(formulaText));
}

const superscript: Record<string, string> = {
  '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-', '⁺': '+',
};

function normalizeFormula(value: string) {
  return value.trim().replace(/[.;]+$/, '')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/gu, exponent => '^' + [...exponent].map(char => superscript[char]).join(''))
    .replace(/[⁄÷]/gu, '/').replace(/[−–]/gu, '-')
    .replace(/[·⋅∙×∗]/gu, '*').replace(/\s+/gu, '')
    .replace(/[\[{]/gu, '(').replace(/[\]}]/gu, ')')
    .replace(/(\d),(?=\d)/gu, '$1.')
    .replace(/(?<=[\p{L}\p{N})])\*(?=[\p{L}(])/gu, '');
}

function matchesFormula(input: string, field: PracticeAnswerPart) {
  const normalized = normalizeFormula(input);
  const expectedPrefix = field.formulaVariable && normalizeFormula(field.formulaVariable) + '=';
  const answer = expectedPrefix && normalized.startsWith(expectedPrefix) ? normalized.slice(expectedPrefix.length) : normalized;
  return field.answers.some(key => normalizeFormula(key) === answer);
}

const normalizeMixedAnswer = (value: string) => value.normalize('NFC').trim()
  .replace(/[А-ЯЁ]/gu, letter => letter.toLowerCase().replace('ё', 'е')).replace(/ё/gu, 'е')
  .replace(/,/g, '.').replace(/[.;:](?!\d)/g, ' ').replace(/\s+/g, ' ').trim();

export function matchesWrittenAnswer(input: string, field: PracticeAnswerPart): boolean {
  const { answers, unit, relativeTolerance, temperatureKind, choices, label } = field;
  if (!input.trim()) return false;
  if (isFormulaAnswer(field)) return matchesFormula(input, field);
  const mixed = !unit && answers.some(mathText);
  const canonicalize = mixed ? normalizeMixedAnswer : normalizeWritten;
  if (!mixed && matchesAnswer(input, answers, unit, relativeTolerance, temperatureKind)) return true;
  const exact = canonicalize(input);
  const correct = new Set(answers.map(canonicalize));
  if (correct.has(exact)) return true;
  if (mixed || unit) return false;

  const distractors = (choices ?? []).map(canonicalize).filter(option => !correct.has(option));
  if (distractors.includes(exact)) return false;
  if ([...correct].some(answer => equivalentWrittenAnswer(exact, answer, label)) &&
      !distractors.some(option => equivalentWrittenAnswer(exact, option, label))) return true;
  if (!choices) return false;

  const conclusion = canonicalize(leadingConclusion(input));
  return conclusion.length > 0 &&
    answers.some(answer => canonicalize(leadingConclusion(answer)) === conclusion) &&
    !distractors.some(option => canonicalize(leadingConclusion(option)) === conclusion);
}

export function answerFeedback(input: string, answers: string[], unit?: string, temperatureKind?: 'absolute' | 'difference'): string {
  const expected = parseEngineeringNumber(answers[0] ?? '');
  if (!expected) return 'Проверьте итоговый вывод.';
  const entered = parseEngineeringNumber(input);
  if (!entered) return 'Введите число. Единицу измерения можно указать после него.';
  const value = numberInUnit(entered, expected.unit || unit || '', temperatureKind);
  if (value === null) return `Проверьте размерность. Ожидается величина в ${expected.unit || unit}.`;
  if (expected.value !== 0 && Math.abs(value + expected.value) < Math.abs(expected.value) * 0.02) return 'Проверьте знак результата.';
  if (expected.value !== 0 && Math.abs(value - expected.value) < Math.abs(expected.value) * 0.05) return 'Проверьте округление и промежуточные вычисления.';
  return 'Проверьте вычисление этой величины и перевод единиц.';
}
