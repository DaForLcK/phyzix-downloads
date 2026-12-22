import { makePracticeReserve, redesignedTaskPrefix, TASKS_PER_TIER, TASKS_PER_SET } from './practiceReserve';
import { PRACTICE_TOPICS, getTasksForTopic, type PracticeTask, type TaskDifficulty, type TaskType } from './practiceTaskBank';
import { appBase } from '../utils/pageAddress';

const storageKey = 'physics_practice_selections';
const legacyKey = 'physics_practice_variants';

export interface PracticeSelection {
  current: string[];
  previous: string[];
}

type Selections = Record<string, PracticeSelection>;
const ids = (value: unknown): string[] => Array.isArray(value)
  ? value.filter((id): id is string => typeof id === 'string').slice(0, TASKS_PER_SET)
  : [];

function readRecord(storage: Pick<Storage, 'getItem' | 'setItem'>, key: string): Record<string, unknown> {
  try {
    const value = JSON.parse(storage.getItem(key) ?? '{}');
    if (value && typeof value === 'object' && !Array.isArray(value)) return value;
  } catch {}
  return {};
}

export function readPracticeSelections(storage: Pick<Storage, 'getItem' | 'setItem'>): Selections {
  return Object.fromEntries(Object.entries(readRecord(storage, storageKey)).flatMap(([topic, value]) => {
    if (!value || typeof value !== 'object' || !('current' in value) || !('previous' in value)) return [];
    const current = ids(value.current);
    return current.length ? [[topic, { current, previous: ids(value.previous) }]] : [];
  }));
}

export function readPracticeVariants(storage: Pick<Storage, 'getItem' | 'setItem'>): Record<string, number> {
  return Object.fromEntries(Object.entries(readRecord(storage, legacyKey)).filter(([, variant]) => variant === 0 || variant === 1)) as Record<string, number>;
}

export function savePracticeSelection(storage: Pick<Storage, 'getItem' | 'setItem'>, topic: string, selection: PracticeSelection) {
  storage.setItem(storageKey, JSON.stringify({ ...readPracticeSelections(storage), [topic]: selection }));
}

const topics = new Map(PRACTICE_TOPICS.map(topic => [topic.id, topic]));
const pools = new Map<string, PracticeTask[]>();
const lookup = new Map<string, PracticeTask>();

function addTask(task: PracticeTask) {
  let pool = pools.get(task.topicId);
  if (!pool) {
    pool = [];
    pools.set(task.topicId, pool);
  }
  pool.push(task);
  lookup.set(task.id, task);
}

const literatureByTopic = new Map<string, PracticeTask[]>();
export function literaturePracticeTasks(topicId: string): PracticeTask[] {
  return literatureByTopic.get(topicId) ?? [];
}

const literatureLoads = new Map<string, Promise<void>>();
declare const __PHYZIX_BANK_REVISION__: string;

export function loadPracticeLiterature(topicId?: string): Promise<void> {
  if (!topicId) return Promise.all(PRACTICE_TOPICS.map(topic => loadPracticeLiterature(topic.id))).then(() => undefined);
  if (!topics.has(topicId)) return Promise.resolve();
  const previous = literatureLoads.get(topicId);
  if (previous) return previous;

  async function load() {
    const data = typeof __PHYZIX_BANK_REVISION__ === 'string'
      ? await fetch(appBase + 'practice-bank/' + __PHYZIX_BANK_REVISION__ + '/' + topicId + '.json').then(async response => {
        if (!response.ok) throw Error('Practice bank unavailable');
        return await response.json() as import('./practiceLiteratureSource').LiteratureTopic;
      })
      : (await import('./practiceLiteratureSource')).literatureTopicData(topicId!);
    literatureByTopic.set(topicId!, data.tasks);
    for (const task of data.tasks) lookup.set(task.id, task);
    for (const [alias, id] of Object.entries(data.aliases)) {
      const task = lookup.get(id);
      if (task) lookup.set(alias, task);
    }
  }

  const pending = load().catch(error => {
    literatureLoads.delete(topicId);
    throw error;
  });
  literatureLoads.set(topicId, pending);
  return pending;
}

export async function loadPracticeTask(id: string) {
  const topic = PRACTICE_TOPICS.find(item => id.startsWith(item.id + '-'));
  if (!topic || !id.includes('-source-')) return findPracticeTask(id);
  await loadPracticeLiterature(topic.id);
  if (!findPracticeTask(id)) await loadPracticeLiterature();
  return findPracticeTask(id);
}

const builtIn = new Map<string, PracticeTask[][]>();
function originalSets(topicId: string) {
  let sets = builtIn.get(topicId);
  if (!sets) {
    // The old variants shared IDs. Keep those IDs for old progress and give
    // distinct alternate conditions their own IDs in all new selections.
    const fromLiterature = topicId.startsWith('literature-');
    const original = fromLiterature ? [] : getTasksForTopic(topicId, 0);
    const alternate = fromLiterature ? [] : getTasksForTopic(topicId, 1);
    const distinct = alternate.map((task, i) => task.condition === original[i].condition
      ? original[i]
      : { ...task, id: `${task.id}-alt` });
    sets = [original, alternate, distinct];
    builtIn.set(topicId, sets);
    const topic = topics.get(topicId)!;
    makePracticeReserve(topic).forEach(addTask);
    if (redesignedTaskPrefix(topicId)) makePracticeReserve(topic, true).forEach(task => lookup.set(task.id, task));
    original.forEach(addTask);
    distinct.filter((task, i) => task !== original[i]).forEach(addTask);
  }
  return sets;
}

export function findPracticeTask(id: string): PracticeTask | undefined {
  const cached = lookup.get(id);
  if (cached || id.includes('-source-')) return cached;
  const topicId = PRACTICE_TOPICS.find(topic => id.startsWith(`${topic.id}-`))?.id;
  if (!topicId) return;
  originalSets(topicId);
  return lookup.get(id);
}

export function activePracticeTasks(topicId: string, selection?: PracticeSelection): PracticeTask[] {
  originalSets(topicId);
  const current = selection?.current.map(id => lookup.get(id)) ?? [];
  const pool = (pools.get(topicId) ?? []).filter(isEligiblePracticeTask);
  const blocked = new Set([...(selection?.current ?? []), ...(selection?.previous ?? [])]);
  const used = new Set<string>();
  const next: PracticeTask[] = [];
  for (const type of types) for (const difficulty of difficulties) {
    const take = (tasks: (PracticeTask | undefined)[], excludeHistory = false) => {
      for (const task of tasks) {
        if (next.length >= tierEnd) break;
        if (!task || task.topicId !== topicId || task.type !== type || task.difficulty !== difficulty ||
          !isEligiblePracticeTask(task) || used.has(signature(task)) || (excludeHistory && blocked.has(task.id))) continue;
        used.add(signature(task));
        next.push({ ...task, indexInTopic: next.length + 1, numberInTier: next.length % TASKS_PER_TIER + 1 });
      }
    };
    const tierEnd = next.length + TASKS_PER_TIER;
    if (selection) take(current);
    take(pool, true);
  }
  return next;
}

const difficulties: TaskDifficulty[] = ['easy', 'medium', 'hard', 'olympiad'];
const types: TaskType[] = ['qualitative', 'quantitative'];
// The legacy fallback used the same abstract scenarios for unrelated topics.
const isLegacyPlaceholder = (task: PracticeTask) => !task.reference && (
  task.condition.startsWith('[Тема:') || task.condition.startsWith('В физической системе по теме')
);
const isEligiblePracticeTask = (task: PracticeTask) => {
  const prefix = redesignedTaskPrefix(task.topicId);
  return !task.reference && !isLegacyPlaceholder(task) && (!prefix || task.id.startsWith(prefix));
};
const signature = (task: PracticeTask) => task.condition.toLocaleLowerCase('ru').replace(/[^\p{L}\p{N}]/gu, '');

export function drawPracticeSelection(
  topicId: string,
  selection?: PracticeSelection,
  legacyVariant = 0,
  random = Math.random,
): PracticeSelection | null {
  const sets = originalSets(topicId);
  const outgoing = activePracticeTasks(topicId, selection).map(task => task.id);
  const previous = selection?.previous ?? [];
  const legacy = selection ? [] : (legacyVariant === 1 ? [...sets[0], ...sets[2]] : sets[0]).map(task => task.id);
  const blockedIds = new Set([...outgoing, ...previous, ...legacy]);
  const blockedText = new Set([...blockedIds].flatMap(id => {
    const task = lookup.get(id);
    return task ? [signature(task)] : [];
  }));
  const pool = pools.get(topicId) ?? [];
  const next: string[] = [];
  for (const type of types) {
    for (const difficulty of difficulties) {
      const eligible = pool.filter(task => task.type === type && task.difficulty === difficulty
        && isEligiblePracticeTask(task) && !blockedIds.has(task.id) && !blockedText.has(signature(task)));
      for (let i = eligible.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [eligible[i], eligible[j]] = [eligible[j], eligible[i]];
      }
      if (redesignedTaskPrefix(topicId)) {
        const scenarioUses = new Map<string, number>();
        const ranked = eligible.map(task => {
          const rank = scenarioUses.get(task.title) ?? 0;
          scenarioUses.set(task.title, rank + 1);
          return { task, rank };
        });
        ranked.sort((a, b) => a.rank - b.rank);
        eligible.splice(0, eligible.length, ...ranked.map(item => item.task));
      }
      let count = 0;
      for (const task of eligible) {
        const text = signature(task);
        if (blockedText.has(text)) continue;
        next.push(task.id);
        blockedText.add(text);
        if (++count === TASKS_PER_TIER) break;
      }
    }
  }
  return next.length === TASKS_PER_SET ? { current: next, previous: outgoing } : null;
}
