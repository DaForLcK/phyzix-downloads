import type { PracticeTutorHint } from './practiceTutor';

export interface TutorMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: Date;
  practiceTaskId?: string;
  practiceHints?: PracticeTutorHint[];
  practiceRecommendation?: { id: string; similar: boolean };
}

const storageKey = 'phyzix_tutor_history';
const limit = 60;

export function tutorMessageContent(message: TutorMessage, grade: number): string {
  if (message.role === 'model' && message.id === 'welcome-reset') {
    return `Диалог очищен. Выберите готовый вопрос по физике для **${grade} класса**!`;
  }
  return message.content;
}

export function restoreTutorHistory(storage: Pick<Storage, 'getItem'>): TutorMessage[] {
  try {
    const records: unknown = JSON.parse(storage.getItem(storageKey) ?? 'null');
    if (!Array.isArray(records)) return [];
    return records.slice(-limit).flatMap(record => {
      if (!record || typeof record.id !== 'string' || !['user', 'model'].includes(record.role) ||
        typeof record.content !== 'string' || !record.content.trim()) return [];
      const timestamp = new Date(record.timestamp);
      if (Number.isNaN(timestamp.getTime())) return [];
      const practiceTaskId = typeof record.practiceTaskId === 'string' ? record.practiceTaskId : undefined;
      const practiceHints = practiceTaskId && Array.isArray(record.practiceHints)
        ? record.practiceHints.filter((hint: PracticeTutorHint | null) => hint && typeof hint.label === 'string' && typeof hint.hint === 'string').slice(0, 12) : undefined;
      const recommended = record.practiceRecommendation;
      const practiceRecommendation = practiceTaskId && typeof recommended?.id === 'string' && /^[a-z0-9._-]+$/i.test(recommended.id) && typeof recommended?.similar === 'boolean'
        ? { id: recommended.id, similar: recommended.similar } : undefined;
      return [{ id: record.id, role: record.role, content: record.content, timestamp,
        ...(practiceTaskId ? { practiceTaskId, practiceHints, practiceRecommendation } : {}) }];
    });
  } catch {
    return [];
  }
}

export function saveTutorHistory(storage: Pick<Storage, 'setItem'>, messages: TutorMessage[]) {
  const records = messages.filter(message => message.content.trim()).slice(-limit)
    .map(({ id, role, content, timestamp, practiceTaskId, practiceHints, practiceRecommendation }) =>
      ({ id, role, content, timestamp, practiceTaskId, practiceHints, practiceRecommendation }));
  try {
    storage.setItem(storageKey, JSON.stringify(records));
  } catch {
    // The current conversation remains usable when browser storage is unavailable.
  }
}
