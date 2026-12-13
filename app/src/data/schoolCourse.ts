import { getSkill, skills, type Goal, type Pace, type Question } from './learningProgram';
import { grade7 } from './schoolContent7';
import { grade8, grade9 } from './schoolContent89';
import { grade10, grade11 } from './schoolContent1011';

export type SchoolGrade = 7 | 8 | 9 | 10 | 11;
export const schoolGrades: SchoolGrade[] = [7, 8, 9, 10, 11];
export interface SchoolLesson {
  id: string;
  title: string;
  problem: string;
  idea: string;
  theory: string;
  questions: Question[];
  experiment?: string;
}
export interface SchoolTheme { id: string; section: string; title: string; lessons: SchoolLesson[] }
export interface SchoolQuestion { skill: string; question: Question }

const interactive = new Set(skills.map(skill => skill.id));
function readQuestion(field: string, explain: string): Question {
  const [prompt, keys, unit] = field.split('→').map(part => part.trim());
  if (!prompt || !keys) throw Error('Неполное задание: ' + field);
  return { prompt, answers: keys.split('/').map(answer => answer.trim()), explain, ...(unit ? { unit } : {}) };
}

function readCourse(text: string): SchoolTheme[] {
  const result: SchoolTheme[] = [];
  for (const raw of text.trim().split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('#')) {
      const [id, section, title] = line.slice(1).split('|').map(field => field.trim());
      result.push({ id, section, title, lessons: [] });
    } else {
      const [id, title, problem, idea, theory, ...tasks] = line.split('|').map(field => field.trim());
      if (!id || !title || !problem || !idea || !theory || tasks.length !== 4) throw Error('Неполный урок: ' + line);
      const experiment = interactive.has(id) ? getSkill(id).id : undefined;
      result.at(-1)!.lessons.push({ id, title, problem, idea, theory, questions: tasks.map(task => readQuestion(task, theory)), experiment });
    }
  }
  return result;
}

export const schoolCourses: Record<SchoolGrade, SchoolTheme[]> = {
  7: readCourse(grade7), 8: readCourse(grade8), 9: readCourse(grade9), 10: readCourse(grade10), 11: readCourse(grade11),
};

export type SchoolStep = { kind: 'lesson'; id: string; theme: SchoolTheme; lesson: SchoolLesson } |
  { kind: 'control'; id: string; theme: SchoolTheme };
export const schoolSteps = (grade: SchoolGrade): SchoolStep[] => schoolCourses[grade].flatMap(theme => [
  ...theme.lessons.map((lesson): SchoolStep => ({ kind: 'lesson', id: lesson.id, theme, lesson })),
  { kind: 'control', id: 'control-' + theme.id, theme },
]);

export const lessonChoice = (lesson: SchoolLesson, pace: Pace, goal: Goal): SchoolQuestion[] => {
  const [gate, easy, medium, advanced] = lesson.questions;
  const practice = {
    medium: { step: [easy, medium], steady: [easy, medium], fast: [medium] },
    high: { step: [easy, medium, advanced], steady: [easy, advanced], fast: [medium, advanced] },
    olympiad: { step: [easy, medium, advanced], steady: [medium, easy, advanced], fast: [advanced, medium] },
  };
  const questions = practice[goal][pace];
  return [gate, ...questions].map(question => ({ skill: lesson.id, question }));
};

function shuffle<T>(values: T[], seed: string): T[] {
  const list = [...values];
  let state = 2166136261;
  for (const char of seed) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
  for (let i = list.length - 1; i > 0; i--) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    const j = (state >>> 0) % (i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function schoolReview(grade: SchoolGrade, current: SchoolTheme, lesson: SchoolLesson, mistakes: string[]): SchoolQuestion[] {
  const course = schoolCourses[grade];
  const past = course.slice(0, course.indexOf(current)).flatMap(theme => theme.lessons);
  const weak = shuffle(past.filter(item => mistakes.includes(item.id)), lesson.id);
  const mixed = shuffle(past.filter(item => !mistakes.includes(item.id)), lesson.id);
  return [...weak.slice(0, 1), ...mixed, ...weak.slice(1)].slice(0, 3)
    .map(item => ({ skill: item.id, question: item.questions[1 + (lesson.id.length % 3)] }));
}

export function schoolAssessment(themes: SchoolTheme[], attempt: number, final = false): SchoolQuestion[] {
  return themes.flatMap(theme => {
    const lessons = [...theme.lessons];
    const needed = final ? lessons.length : Math.min(Math.max(10, lessons.length), lessons.length * 2);
    return Array.from({ length: needed }, (_, index) => {
      const lesson = lessons[(index + (final ? attempt : 0)) % lessons.length];
      const variant = 1 + ((attempt + Math.floor(index / lessons.length) + Number(final)) % 3);
      return { skill: lesson.id, question: lesson.questions[variant] };
    });
  });
}
