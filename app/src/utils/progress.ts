import { matchesWrittenAnswer } from './answerMatcher';

const verifiedKey = 'physics_practice_verified_tasks';
const correctedChargeTask = 'faraday-11-source-mathusselfind-2';

export const practiceOutcomes = {
  untouched: { label: 'Без попыток', color: 'bg-slate-800 border-slate-700' },
  wrong: { label: 'Есть попытка, задача не решена', color: 'bg-rose-500 border-rose-400' },
  assisted: { label: 'Решено с подсказкой или с третьей попытки и позже', color: 'bg-amber-400 border-amber-300' },
  correct: { label: 'Верно за 1–2 попытки без подсказки', color: 'bg-emerald-500 border-emerald-400' },
};

export function practiceOutcome(verified: boolean, attempts: number, helpUsed: boolean): keyof typeof practiceOutcomes {
  if (!verified) return attempts > 0 ? 'wrong' : 'untouched';
  return helpUsed || attempts > 2 ? 'assisted' : 'correct';
}

export function readVerifiedPracticeTasks(storage: Pick<Storage, 'getItem'>): string[] {
  try {
    const value: unknown = JSON.parse(storage.getItem(verifiedKey) ?? '[]');
    if (!Array.isArray(value)) return [];
    const ids = value.filter((id): id is string => typeof id === 'string');
    if (!ids.includes(correctedChargeTask)) return ids;
    try {
      const drafts = JSON.parse(storage.getItem('phyzix_practice_drafts') ?? '{}');
      const entered = drafts?.[correctedChargeTask + ':0'] ?? drafts?.[correctedChargeTask];
      if (typeof entered === 'string' && entered.trim() && !matchesWrittenAnswer(entered, {
        label: 'Заряд', answers: ['LE/(Rr)', 'EL/(Rr)'], formulaVariable: 'q',
      })) return ids.filter(id => id !== correctedChargeTask);
    } catch { /* Older records without the original answer remain available. */ }
    return ids;
  } catch { return []; }
}

export function recordVerifiedPracticeTask(storage: Pick<Storage, 'getItem' | 'setItem'>, taskId: string) {
  const verified = new Set(readVerifiedPracticeTasks(storage));
  verified.add(taskId);
  try { storage.setItem(verifiedKey, JSON.stringify([...verified])); } catch {}
}

export function groupTaskIds(value: unknown, topicIds: string[]): Record<string, string[]> {
  const ids = Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
  return Object.fromEntries(topicIds.map(topicId => [topicId, ids.filter(id => id.startsWith(`${topicId}-`))]));
}
export function groupAttempts(value: unknown, topicIds: string[]): Record<string, Record<string, number>> {
  const entries = value && typeof value === 'object' && !Array.isArray(value) ? Object.entries(value) : [];
  return Object.fromEntries(topicIds.map(topicId => [topicId, Object.fromEntries(entries.filter(([id, count]) => id.startsWith(`${topicId}-`) && typeof count === 'number' && Number.isFinite(count) && count >= 0))]));
}
