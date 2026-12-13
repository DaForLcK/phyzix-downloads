import literature from './practiceLiterature.json';
import sourceIndex from './practiceSourceIndex.json';
import { practiceAnswerKeys, practiceAnswerParts, practiceEditions } from './practiceEditions';
import { bookTaskTypes, bookLegacyTopics } from './practiceBookKeys';
import { mathUsProblems } from './practiceMathUs';
import { practiceDifficultyCorrections } from './practiceDifficultyCorrections';
import { practiceTypeCorrections } from './practiceAudit';
import { bookRestartReserve, indexedRestartReserve, mathUsRestartReserve, restartReserveExamples } from './practiceRestartReserve';
import { PRACTICE_TOPICS, type PracticeTask, type TaskDifficulty, type TaskType } from './practiceTaskBank';

type LiteratureRow = [number, string, TaskDifficulty, TaskType, number, number, string, string, boolean, boolean];
type SourceRow = [string, string, TaskDifficulty, number, string, TaskType?];
const bookRows = literature.tasks as LiteratureRow[];
const bookRowsById = new Map(bookRows.map(row => [row[0], row]));
const reserveIds = new Set(bookRestartReserve.map(row => row[0]));
const indexedRows = sourceIndex.tasks as SourceRow[];
const indexedRowsById = new Map(indexedRows.map(row => [row[0], row]));
const indexedReserveIds = new Set(indexedRestartReserve.map(row => row[0]));
const newIndexedPages: Record<string, number> = {
  'tulchinsky-181': 25,
  'tulchinsky-506': 54,
  'maronatom-793': 120,
};
export interface LiteratureTopic {
  tasks: PracticeTask[];
  aliases: Record<string, string>;
}

export function literatureTopicData(id: string): LiteratureTopic {
  const topic = PRACTICE_TOPICS.find(item => item.id === id);
  const tasks: PracticeTask[] = [];
  const aliases: Record<string, string> = {};
  if (!topic) return { tasks, aliases };
  const base = (key: number | string) => ({
    id: `${topic.id}-source-${key}`, topicId: topic.id, topicTitle: topic.title, grade: topic.grade,
    indexInTopic: tasks.length + 1, numberInTier: 0, hint: '',
  });
  const add = (task: PracticeTask, key: number | string) => {
    tasks.push(task);
    const former = bookLegacyTopics.get(key);
    if (former) aliases[`${former}-source-${key}`] = task.id;
  };
  for (const row of mathUsProblems) {
    if (row.topicId !== id) continue;
    tasks.push({
      ...base(row.key), type: row.type, difficulty: row.difficulty,
      title: row.title, condition: row.edition.condition, solution: row.edition.solution, edition: row.edition,
      acceptableAnswers: [], answerParts: practiceAnswerParts[row.key], reference: row.reference,
    });
  }
  for (const [key, topicId, difficulty, type, source, page, number, condition, excerptOnly, preliminary] of bookRows) {
    if (topicId !== id || reserveIds.has(key)) continue;
    const edition = practiceEditions[key];
    const answer = practiceAnswerKeys[key];
    add({
      ...base(key), type: bookTaskTypes.get(key) ?? (practiceTypeCorrections[key] ? 'qualitative' : type),
      difficulty: practiceDifficultyCorrections.get(key) ?? difficulty,
      title: `Задание ${number}`, condition: edition?.condition ?? condition,
      acceptableAnswers: answer?.answers ?? [], unit: answer?.unit, answerParts: practiceAnswerParts[key],
      solution: edition?.solution ?? '', edition,
      reference: { title: literature.sources[source], page, excerptOnly: !edition && excerptOnly, preliminary: !edition && preliminary },
    }, key);
  }
  for (const [key, topicId, difficulty, page, label, type = 'qualitative'] of indexedRows) {
    if (topicId !== id || indexedReserveIds.has(key)) continue;
    const source = sourceIndex.sources[key.split('-')[0] as keyof typeof sourceIndex.sources];
    if (!source) continue;
    const edition = practiceEditions[key];
    add({
      ...base(key), type, difficulty, title: label, condition: edition?.condition ?? `${source.title}. ${label}.`,
      acceptableAnswers: [], answerParts: practiceAnswerParts[key], solution: edition?.solution ?? '', edition,
      reference: { title: source.title, page, excerptOnly: false, preliminary: !edition, onlineUrl: source.url },
    }, key);
  }
  for (const [key, topicId, difficulty, type, condition, solution, answerParts] of bookRestartReserve) {
    if (topicId !== id) continue;
    const sourceRow = bookRowsById.get(key);
    if (!sourceRow) continue;
    const [, originalTopicId, , , source, page, number] = sourceRow;
    add({
      ...base(key), type, difficulty, title: `Задание ${number}`, condition, solution,
      acceptableAnswers: [], answerParts, edition: { condition, solution, examples: restartReserveExamples },
      reference: { title: literature.sources[source], page, excerptOnly: false, preliminary: false },
    }, key);
    if (originalTopicId !== id) aliases[`${originalTopicId}-source-${key}`] = `${id}-source-${key}`;
  }
  for (const [key, topicId, difficulty, type, condition, solution, answerParts] of indexedRestartReserve) {
    if (topicId !== id) continue;
    const sourceRow = indexedRowsById.get(key);
    const [sourceId, number] = key.split('-');
    const source = sourceIndex.sources[sourceId as keyof typeof sourceIndex.sources];
    const page = sourceRow?.[3] ?? newIndexedPages[key];
    if (!source || !page) continue;
    add({
      ...base(key), type, difficulty, title: `Задача № ${number}`, condition, solution,
      acceptableAnswers: [], answerParts, edition: { condition, solution, examples: restartReserveExamples },
      reference: { title: source.title, page, onlineUrl: source.url, excerptOnly: false, preliminary: false },
    }, key);
    if (sourceRow && sourceRow[1] !== id) aliases[`${sourceRow[1]}-source-${key}`] = `${id}-source-${key}`;
  }
  for (const [sheet, number, page, topicId, difficulty, type, condition, solution, answerParts] of mathUsRestartReserve) {
    if (topicId !== id) continue;
    tasks.push({
      ...base(`mathus-reserve-${sheet}-${number}`), type, difficulty, title: `Задача № ${number}`, condition, solution,
      acceptableAnswers: [], answerParts, edition: { condition, solution, examples: restartReserveExamples },
      reference: { title: `И. В. Яковлев (MathUs). ${sheet}. Задача № ${number}`, page,
        onlineUrl: `https://mathus.ru/phys/${sheet}.pdf`, excerptOnly: false, preliminary: false },
    });
  }
  return { tasks, aliases };
}
