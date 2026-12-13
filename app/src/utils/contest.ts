import { isGradableLiteratureTask, literatureLevel } from '../data/literatureSets';
import type { PracticeTask } from '../data/practiceTaskBank';
import { matchesWrittenAnswer } from './answerMatcher';
import { practiceAnswerFields } from './practiceTutor';

export const contestTypes = ['all', 'qualitative', 'quantitative'] as const;
export const contestLevels = ['all', 'easy', 'medium', 'hard'] as const;
export const contestTimeControls = [5, 10, 20, 30] as const;
export const defaultContestMinutes = contestTimeControls[0];
export const noTimedContestTasks = 'Нет задач для этого времени и выбранных настроек. Увеличь время или измени сложность либо тип задач.';
type ContestMinutes = typeof contestTimeControls[number];

export type ContestSettings = {
  grade: number;
  type: typeof contestTypes[number];
  level: typeof contestLevels[number];
  minutes: ContestMinutes;
};

export function readContestSettings(value: unknown, fallbackMinutes?: ContestMinutes): ContestSettings | undefined {
  if (typeof value !== 'object' || value === null) return;
  const { grade, type, level, minutes } = value as ContestSettings;
  if (![7, 8, 9, 10, 11].includes(grade) || !contestTypes.includes(type) || !contestLevels.includes(level)) return;
  const duration = contestTimeControls.find(option => option === minutes) ?? fallbackMinutes;
  if (duration === undefined) return;
  return { grade, type, level, minutes: duration };
}

export function contestControlKey(settings: ContestSettings) {
  return `${settings.grade}:${settings.type}:${settings.level}:${settings.minutes}`;
}

export function contestControlLabel(settings: ContestSettings) {
  const type = settings.type === 'all' ? 'смешанные' : settings.type === 'qualitative' ? 'на понимание' : 'расчётные';
  const level = settings.level === 'all' ? 'любая сложность' : settings.level === 'easy' ? 'лёгкие'
    : settings.level === 'medium' ? 'средние' : 'сложные';
  return `${settings.grade} класс · ${type} · ${level} · ${settings.minutes} мин`;
}

// Estimate the time for reading, working through the solution and entering the answers.
const baseSolveSeconds = {
  easy: { qualitative: 40, quantitative: 60 },
  medium: { qualitative: 65, quantitative: 90 },
  hard: { qualitative: 100, quantitative: 120 },
  olympiad: { qualitative: 320, quantitative: 360 },
};

function wordCount(text: string) {
  return text.match(/[\p{L}\p{N}]+/gu)?.length ?? 0;
}

export function estimatedContestSeconds(task: PracticeTask) {
  const solution = task.edition?.solution || task.solution;
  const equations = solution.match(/(?<![<>!=])=(?![=>])|≈/g)?.length ?? 0;
  const steps = task.edition?.steps?.length ?? 0;
  const diagrams = task.edition?.figures?.length ?? 0;
  const answerCount = practiceAnswerFields(task).length;
  const extendedWork = /(?<!\p{L})(?:докажи|обоснуй|выведи|построй|исследуй)(?:те)?(?!\p{L})/iu.test(task.condition);
  return Math.ceil(baseSolveSeconds[task.difficulty][task.type]
    + 1.5 * Math.max(0, wordCount(task.condition) - 25)
    + 0.8 * Math.max(0, wordCount(solution) - 30)
    + 15 * Math.max(0, equations - 2, steps - 2)
    + 45 * Math.max(0, answerCount - 1)
    + 25 * diagrams
    + (extendedWork ? 60 : 0));
}

export function contestTasks(bank: PracticeTask[], settings: ContestSettings): PracticeTask[] {
  const budget = settings.minutes * 60;
  const maxTaskSeconds = Math.min(budget / 2, 720);
  const byCondition = new Map<string, { task: PracticeTask; seconds: number }>();
  for (const task of bank) {
    if (task.grade !== settings.grade || (settings.type !== 'all' && settings.type !== task.type) ||
        (settings.level !== 'all' && settings.level !== literatureLevel(task.difficulty)) || !isGradableLiteratureTask(task)) continue;
    const seconds = estimatedContestSeconds(task);
    if (seconds > maxTaskSeconds) continue;
    const condition = task.condition.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
    const existing = byCondition.get(condition);
    if (!existing || seconds < existing.seconds) byCondition.set(condition, { task, seconds });
  }
  const pool = Array.from(byCondition.values());
  const selected: PracticeTask[] = [];
  const numbers = crypto.getRandomValues(new Uint32Array(pool.length));
  let remaining = budget;
  for (let cursor = 0; cursor < pool.length; cursor++) {
    const next = cursor + Math.floor(numbers[cursor] / 0x100000000 * (pool.length - cursor));
    [pool[cursor], pool[next]] = [pool[next], pool[cursor]];
    const { task, seconds } = pool[cursor];
    if (seconds > remaining) continue;
    selected.push(task);
    remaining -= seconds;
  }
  return selected;
}

export function checkContestAnswer(task: PracticeTask, answers: string[]): boolean {
  const fields = practiceAnswerFields(task);
  return answers.length === fields.length && fields.every((field, index) => matchesWrittenAnswer(answers[index], field));
}

export function contestQuestion(task: PracticeTask) {
  return {
    condition: task.condition,
    figures: (task.edition?.figures ?? []).map(({ src, alt }) => ({ src, alt })),
    fields: practiceAnswerFields(task).map(({ label, unit }) => ({ label, unit })),
  };
}

export type ContestQuestion = ReturnType<typeof contestQuestion>;
type Standing = { score: number; scoreTime: number | null };
export function compareContestScores(first: Standing, second: Standing) {
  if (first.score !== second.score) return first.score - second.score;
  if (first.scoreTime === null || second.scoreTime === null) return 0;
  return second.scoreTime - first.scoreTime;
}
