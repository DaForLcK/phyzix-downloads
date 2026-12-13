import { getSkill, quizFor, themes, type QuizItem, type Session } from './learningProgram';
import type { Program } from './learningState';

type Prediction = { choices: string[]; answer: number; explanation: string };
const predictions: Record<string, Prediction> = {
  surface: {
    choices: ['Давление уменьшится', 'Давление увеличится', 'Давление не изменится'],
    answer: 0, explanation: 'Та же сила распределяется по большей площади, поэтому давление уменьшается.',
  },
  hydraulics: {
    choices: ['Сила и ход вырастут', 'Сила вырастет, ход уменьшится', 'Сила уменьшится, ход вырастет'],
    answer: 1, explanation: 'Большая площадь даёт больше силы при том же давлении, но тот же объём жидкости перемещает поршень на меньшую высоту.',
  },
  lever: {
    choices: ['Усилие увеличится', 'Усилие не изменится', 'Усилие уменьшится'],
    answer: 2, explanation: 'Для равновесия нужен тот же момент силы. Если плечо длиннее, можно приложить меньшую силу.',
  },
  pulley: {
    choices: ['Усилие и длина вырастут', 'Усилие уменьшится, длина вырастет', 'Усилие вырастет, длина уменьшится'],
    answer: 1, explanation: 'Больше ветвей делят вес груза между собой. При подъёме каждая ветвь укорачивается, поэтому свободный конец проходит больший путь.',
  },
};

type Exercise = QuizItem & { kind: 'exercise'; label: string; choices?: string[] };
export type LessonCard = Exercise | { kind: 'experiment'; skill: string };

export function makeLessonCards(session: Session, program: Program): LessonCard[] {
  const skill = getSkill(session.id);
  const prediction = predictions[skill.id];
  const repeat = skill.id === 'lever' && !program.priorReviewed
    ? themes[0].skills
    : skill.id === 'pulley' ? Object.keys(program.reminders).filter(id => program.reminders[id] === 0).slice(0, 1) : [];
  return [
    ...repeat.map((id, i): Exercise => ({ kind: 'exercise', label: 'Вспомни прошлый урок', skill: id, question: getSkill(id).questions[3 + i] })),
    {
      kind: 'exercise', label: 'Сделай прогноз', skill: skill.id, choices: prediction.choices,
      question: { prompt: skill.prediction, answers: [prediction.choices[prediction.answer]], explain: prediction.explanation },
    },
    { kind: 'experiment', skill: skill.id },
    { kind: 'exercise', label: 'Примени закон', skill: skill.id, question: skill.challenge[program.goal] },
    ...quizFor(session, program.attempt).map((item): Exercise => ({ ...item, kind: 'exercise', label: 'Проверь себя' })),
  ];
}

export interface LessonProgress {
  position: number;
  firstMisses: number[];
  pending: number[];
  repeats: number;
}

export const initialLessonProgress: LessonProgress = { position: 0, firstMisses: [], pending: [], repeats: 0 };

export function advanceLesson(progress: LessonProgress, cardCount: number, correct: boolean): LessonProgress {
  if (progress.position < cardCount) {
    if (correct) return { ...progress, position: progress.position + 1 };
    const firstMisses = [...progress.firstMisses, progress.position];
    return { ...progress, position: progress.position + 1, firstMisses, pending: firstMisses };
  }
  const [current, ...rest] = progress.pending;
  if (current === undefined) return progress;
  return { ...progress, pending: correct ? rest : [...rest, current], repeats: progress.repeats + 1 };
}

