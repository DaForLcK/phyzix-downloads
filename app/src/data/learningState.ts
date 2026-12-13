import { goals, paces, sessions, skills, type Goal, type Pace, type QuizItem, correct } from './learningProgram';

export interface Program {
  grade: 7;
  pace: Pace;
  goal: Goal;
  index: number;
  lastDay: string;
  entry: boolean[] | null;
  exit: boolean[] | null;
  record: Record<string, { score: number; total: number; mistakes: string[] }>;
  attempt: number;
  review: string[];
  priorReviewed: boolean;
  reminders: Record<string, number>;
  feedback: { reached: string; note: string } | null;
}

export function dayKey(date = new Date()): string {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(value => String(value).padStart(2, '0')).join('-');
}

export function canStudy(program: Program, now = new Date()): boolean {
  return !program.lastDay || dayKey(now) > program.lastDay;
}

export const checkQuiz = (items: QuizItem[], answers: string[]) =>
  items.map(({ question }, index) => correct(answers[index] ?? '', question));

export const meetsThreshold = (results: boolean[]) =>
  results.length > 0 && results.filter(Boolean).length * 10 >= results.length * 9;

export function startProgram(pace: Pace, goal: Goal, entry: boolean[] | null = null): Program {
  return { grade: 7, pace, goal, entry, exit: null, index: 0, lastDay: '', record: {}, attempt: 0, review: [], priorReviewed: false, reminders: {}, feedback: null };
}

export function completeSession(program: Program, now = new Date()): Program {
  if (!sessions[program.index] || !canStudy(program, now)) return program;
  return { ...program, index: program.index + 1, lastDay: dayKey(now), attempt: 0, review: [] };
}

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const skillId = (id: unknown) => skills.some(skill => skill.id === id);
const scores = (value: unknown): value is boolean[] =>
  Array.isArray(value) && value.length === skills.length && value.every(item => typeof item === 'boolean');
const integer = (value: unknown, min: number, max: number) =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
const skillList = (value: unknown) => Array.isArray(value) && value.length <= skills.length && value.every(skillId);

export function isProgram(value: unknown): value is Program {
  if (!object(value)) return false;
  const { grade, pace, goal, index, lastDay, entry, exit, record, attempt, review, priorReviewed, reminders, feedback } = value;
  return grade === 7 && paces.some(item => item === pace) && goals.some(item => item === goal) &&
    integer(index, 0, sessions.length) && typeof lastDay === 'string' && /^(?:\d{4}-\d{2}-\d{2})?$/.test(lastDay) &&
    (entry === null || scores(entry)) && (exit === null || scores(exit)) && integer(attempt, 0, 100000) && skillList(review) && typeof priorReviewed === "boolean" &&
    object(reminders) && Object.entries(reminders).every(([id, count]) => skillId(id) && integer(count, 0, 100)) &&
    object(record) && Object.entries(record).every(([id, item]) =>
      sessions.some(session => session.id === id) && object(item) && integer(item.total, 1, 10) &&
      integer(item.score, 0, Number(item.total)) && skillList(item.mistakes)) &&
    (feedback === null || (object(feedback) && ['да', 'частично', 'пока нет'].some(answer => answer === feedback.reached) &&
      typeof feedback.note === 'string' && feedback.note.length <= 500));
}

