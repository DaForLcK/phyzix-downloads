import type { PracticeTask, TaskDifficulty, TaskType } from './practiceTaskBank';
import { practiceConditionsToReview } from './practiceAudit';

const TASKS_PER_DIFFICULTY = 20;
export const literatureLevels = ['easy', 'medium', 'hard'] as const;
export type LiteratureLevel = typeof literatureLevels[number];
export const literatureLevel = (difficulty: TaskDifficulty): LiteratureLevel => difficulty === 'olympiad' ? 'hard' : difficulty;
export const isGradableLiteratureTask = (task: PracticeTask) =>
  canCheckPracticeTask(task) && Boolean(task.solution.trim()) && !reviewReason(task);
export type LiteratureSelection = { current: string[]; previous: string[] };
export const literatureSetKey = (topicId: string, type: TaskType) => `phyzix_${type}_set_${topicId}`;
const repeatSkills = [
  ['thermal-8-source-1581', 'thermal-8-source-1582'],
  ['thermal-8-source-1855', 'thermal-8-source-1856'],
  ['thermal-8-source-7605', 'thermal-8-source-1869', 'thermal-8-source-1872'],
  ['ohm-8-source-2427', 'ohm-8-source-2421'],
];

export function hasEmbeddedCondition(task: PracticeTask): boolean {
  if (!task.condition.trim() || task.reference?.excerptOnly) return false;
  return !task.reference?.onlineUrl || task.condition !== `${task.reference.title}. ${task.title}.`;
}

const sourceFragmentsWithoutQuestions = new Set([
  'magnetic-8-source-6152', 'magnetic-8-source-6153', 'magnetic-8-source-6192',
  'nuclear-9-source-6772', 'nuclear-9-source-6773', 'nuclear-9-source-6774',
]);

export function reviewReason(task: PracticeTask): string | undefined {
  if (!hasEmbeddedCondition(task)) return 'Полное условие доступно в оригинале.';
  if (task.edition) return;
  if (sourceFragmentsWithoutQuestions.has(task.id)) return 'Из учебника распознан фрагмент теории. Нужно восстановить само задание.';
  if (practiceConditionsToReview.has(task.id)) return 'Разметка чисел или исходные данные требуют сверки с оригиналом.';
  if (task.reference && /\bfig\.\s*\d|рис\.\s*\d|рисун(?:ке|ку|ок|ка)(?!\p{L})|(?:задачи|примера|упражнения)\s+\d/iu.test(task.condition)) {
    return 'Для задачи нужен рисунок или данные из оригинала.';
  }
  if (task.reference && /[�]|\b(?:At|t[12])\s*=\s*(?:\.|[,;]|\d+\s+Т(?!\p{L}))|\d\)\s*С(?!\p{L})|=\s*[.;,]|[!|]{2,}|\b(?:m|V|R|I|U)\s*=\s*$/u.test(task.condition)) {
    return 'В условии есть признаки ошибки распознавания.';
  }
}

export function canCheckPracticeTask(task: PracticeTask): boolean {
  return task.answerParts?.length
    ? task.answerParts.every(field => field.answers.some(answer => answer.trim()))
    : task.acceptableAnswers.some(answer => answer.trim());
}

export function matchesPracticeQuery(task: PracticeTask, query: string): boolean {
  const text = query.toLocaleLowerCase('ru').replace(/ё/g, 'е').trim();
  if (!text) return true;
  const number = /^(?:(?:№|задача|задание)\s*)?(\d+(?:\.\d+)*)$/u.exec(text)?.[1];
  if (number) {
    const referenceNumber = task.title.match(/^(?:Задание|Задача №)\s*(\d+(?:\.\d+)*)\b/u)?.[1]
      ?? task.reference?.title.match(/Задача №\s*(\d+(?:\.\d+)*)\b/u)?.[1];
    return referenceNumber === number;
  }
  return [task.title, task.condition, task.reference?.title, task.topicTitle].some(value =>
    value?.toLocaleLowerCase('ru').replace(/ё/g, 'е').includes(text));
}

export function findSimilarLiteratureTask(task: PracticeTask, pool: PracticeTask[], seen: ReadonlySet<string>): PracticeTask | undefined {
  const skill = repeatSkills.find(ids => ids.includes(task.id));
  if (!skill) return;
  return pool.find(candidate =>
    candidate.id !== task.id && !seen.has(candidate.id) && skill.includes(candidate.id) &&
    candidate.topicId === task.topicId && candidate.type === task.type && literatureLevel(candidate.difficulty) === literatureLevel(task.difficulty) &&
    candidate.condition !== task.condition && isGradableLiteratureTask(candidate));
}

function balancePool(ordered: PracticeTask[]): PracticeTask[] {
  const counts: Record<LiteratureLevel, number> = { easy: 0, medium: 0, hard: 0 };
  return ordered.filter(task => counts[literatureLevel(task.difficulty)]++ < TASKS_PER_DIFFICULTY);
}

export function literaturePool(tasks: PracticeTask[], type: TaskType): PracticeTask[] {
  const seen = new Set<string>();
  return tasks.filter(task => {
    if (task.type !== type) return false;
    const condition = task.condition.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
    if (seen.has(condition)) return false;
    seen.add(condition);
    return true;
  });
}

export function currentLiteratureSet(pool: PracticeTask[], saved?: LiteratureSelection): PracticeTask[] {
  const byId = new Map(pool.filter(isGradableLiteratureTask).map(task => [task.id, task]));
  const ids = new Set([...(saved?.current ?? []), ...byId.keys()]);
  const ordered = [...ids].flatMap(id => byId.get(id) ?? []);
  return balancePool(ordered);
}

export function savedLiteratureSet(storage: Pick<Storage, 'getItem'>, topicId: string, type: TaskType): LiteratureSelection | undefined {
  try {
    const value = JSON.parse(storage.getItem(literatureSetKey(topicId, type)) ?? 'null');
    if (Array.isArray(value?.current) && Array.isArray(value?.previous)) return value;
  } catch {}
}

export function restartLiteratureSet(pool: PracticeTask[], saved?: LiteratureSelection, random = Math.random, difficulty?: LiteratureLevel, solved: ReadonlySet<string> = new Set()): LiteratureSelection {
  const active = currentLiteratureSet(pool, saved);
  const previous = active.map(task => task.id);
  const outgoing = new Set(previous);
  const recent = new Set(saved?.previous);
  const freshUnsolved: string[] = [];
  const freshSolved: string[] = [];
  const older: string[] = [];
  for (const task of pool) {
    if (!isGradableLiteratureTask(task) || (difficulty && literatureLevel(task.difficulty) !== difficulty)) continue;
    if (outgoing.has(task.id)) continue;
    const group = recent.has(task.id) ? older : solved.has(task.id) ? freshSolved : freshUnsolved;
    group.push(task.id);
  }
  for (const group of [freshUnsolved, freshSolved, older]) {
    for (let i = group.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [group[i], group[j]] = [group[j], group[i]];
    }
  }
  const alternatives = [...freshUnsolved, ...freshSolved, ...older];
  const byId = new Map(pool.map(task => [task.id, task]));
  if (difficulty) {
    const outgoingLevel = active.filter(task => literatureLevel(task.difficulty) === difficulty).map(task => task.id);
    const replacements = [...alternatives, ...outgoingLevel].values();
    const previousOtherLevels = (saved?.previous ?? []).filter(id => {
      const task = byId.get(id);
      return task && literatureLevel(task.difficulty) !== difficulty;
    });
    return {
      current: active.map(task => literatureLevel(task.difficulty) === difficulty ? replacements.next().value ?? task.id : task.id),
      previous: [...previousOtherLevels, ...outgoingLevel],
    };
  }
  const ordered = [...alternatives, ...previous].flatMap(id => byId.get(id) ?? []);
  return { current: balancePool(ordered).map(task => task.id), previous };
}
