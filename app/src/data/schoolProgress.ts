import { goals, paces, sessions, type Goal, type Pace } from './learningProgram';
import { isProgram, type Program } from './learningState';
import { schoolAssessment, schoolCourses, schoolGrades, schoolSteps, type SchoolGrade, type SchoolQuestion } from './schoolCourse';

import { formulaBookmark, lessonFormulas, questionBookmark, topicBookmark } from './schoolNotebook';

type Score = { correct: number; total: number; mistakes: string[] };
type Idea = { text: string; updated: number };
type LessonProgress = { stage: 'review' | 'problem' | 'compare' | 'study' | 'practice'; draft: string; task: number; misses: string[] };
export interface SchoolProgram {
  version: 2;
  grade: SchoolGrade;
  pace: Pace;
  goal: Goal;
  index: number;
  lastDay: string;
  lesson: LessonProgress;
  attempt: number;
  answers: string[];
  result: Score | null;
  records: Record<string, Score>;
  ideas: Record<string, Idea>;
  bookmarks: Record<string, true>;
  reminderHour: number | null;
  final: Score | null;
  finished: boolean;
  rating: number | null;
  previousLessons: string[];
}

const moscow = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow', year: 'numeric', month: '2-digit', day: '2-digit' });
export const moscowDay = (date = new Date()) => moscow.format(date);
export const canOpenStep = (program: SchoolProgram, now = new Date()) => program.lastDay < moscowDay(now);
export const blankLesson = (): LessonProgress => ({ stage: 'review', draft: '', task: 0, misses: [] });
export function newSchoolProgram(grade: SchoolGrade, pace: Pace, goal: Goal): SchoolProgram {
  return { version: 2, grade, pace, goal, index: 0, lastDay: '', lesson: blankLesson(), attempt: 0,
    answers: [], result: null, records: {}, ideas: {}, bookmarks: {}, reminderHour: null, final: null,
    finished: false, rating: null, previousLessons: [] };
}

export function advanceSchoolStep(program: SchoolProgram, now = new Date()): SchoolProgram {
  if (!canOpenStep(program, now) || program.index >= schoolSteps(program.grade).length) return program;
  return { ...program, index: program.index + 1, lastDay: moscowDay(now), lesson: blankLesson(),
    attempt: 0, answers: [], result: null };
}

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const within = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
const shortText = (value: unknown, max: number) => typeof value === 'string' && value.length <= max;
function validScore(value: unknown, ids: Set<string>) {
  return object(value) && within(value.total, 1, 200) && within(value.correct, 0, value.total) &&
    Array.isArray(value.mistakes) && value.mistakes.length <= ids.size &&
    value.mistakes.every(id => ids.has(id));
}

export function readSchoolProgram(value: unknown): SchoolProgram | null {
  if (isProgram(value)) return migrate(value);
  if (!object(value) || value.version !== 2 || !schoolGrades.includes(value.grade as SchoolGrade) ||
      !paces.includes(value.pace as Pace) || !goals.includes(value.goal as Goal)) return null;
  const steps = schoolSteps(value.grade as SchoolGrade);
  const ids = new Set(steps.filter(step => step.kind === 'lesson').map(step => step.id));
  const step = within(value.index, 0, steps.length) ? steps[value.index] : undefined;
  if (!within(value.index, 0, steps.length) || !shortText(value.lastDay, 10) ||
      !/^(?:\d{4}-\d{2}-\d{2})?$/.test(String(value.lastDay)) ||
      !object(value.lesson) || !['review', 'problem', 'compare', 'study', 'practice'].includes(String(value.lesson.stage)) ||
      !shortText(value.lesson.draft, 600) || !within(value.lesson.task, 0, 3) ||
      !Array.isArray(value.lesson.misses) || value.lesson.misses.length > 3 || !value.lesson.misses.every(id => ids.has(id)) ||
      !within(value.attempt, 0, 100000) || !Array.isArray(value.answers) || value.answers.length > 200 ||
      !value.answers.every(answer => shortText(answer, 100)) ||
      (value.result !== null && !validScore(value.result, ids)) ||
      !object(value.records) || !Object.entries(value.records).every(([id, score]) => steps.some(item => item.id === id) && validScore(score, ids)) ||
      !object(value.ideas) || !Object.entries(value.ideas).every(([id, idea]) => ids.has(id) && object(idea) &&
        shortText(idea.text, 600) && within(idea.updated, 0, Number.MAX_SAFE_INTEGER)) ||
      (value.reminderHour !== null && !within(value.reminderHour, 0, 23)) ||
      (value.final !== null && !validScore(value.final, ids)) ||
      typeof value.finished !== 'boolean' || (value.finished && (!value.final || step)) ||
      (value.rating !== null && (!value.finished || !within(value.rating, 1, 100))) ||
      !Array.isArray(value.previousLessons) || value.previousLessons.length > 4 || !value.previousLessons.every(id => ids.has(id))) return null;
  const bookmarks = value.bookmarks ?? {};
  if (!object(bookmarks)) return null;
  if (Object.keys(bookmarks).length) {
    const allowed = new Set(schoolCourses[value.grade as SchoolGrade].flatMap(theme => theme.lessons.flatMap(lesson => [
      topicBookmark(lesson.id),
      ...lessonFormulas(lesson.id).map((_, index) => formulaBookmark(lesson.id, index)),
      ...lesson.questions.map((_, index) => questionBookmark(lesson.id, index)),
    ])));
    if (!Object.entries(bookmarks).every(([id, marked]) => marked === true && allowed.has(id))) return null;
  }
  return { ...value, bookmarks } as unknown as SchoolProgram;
}

function migrate(old: Program): SchoolProgram {
  const next = newSchoolProgram(7, old.pace, old.goal);
  next.lastDay = old.lastDay;
  next.previousLessons = sessions.slice(0, old.index).filter(step => step.kind === 'lesson').map(step => step.id);
  return next;
}

export function quizScore(items: SchoolQuestion[], results: boolean[]): Score {
  return { correct: results.filter(Boolean).length, total: items.length,
    mistakes: [...new Set(items.filter((_, index) => !results[index]).map(item => item.skill))] };
}

export function assessmentFor(program: SchoolProgram): SchoolQuestion[] {
  const step = schoolSteps(program.grade)[program.index];
  if (step?.kind === 'lesson') return [];
  return schoolAssessment(step ? [step.theme] : schoolCourses[program.grade], program.attempt, !step);
}

export function withLessonIdea(program: SchoolProgram, id: string, draft: string, stage: 'problem' | 'compare'): SchoolProgram {
  const text = draft.trim();
  const ideas = text && text !== program.lesson.draft && text !== program.ideas[id]?.text
    ? { ...program.ideas, [id]: { text, updated: Date.now() } }
    : program.ideas;
  return { ...program, ideas, lesson: { ...program.lesson, draft: text, stage } };
}
