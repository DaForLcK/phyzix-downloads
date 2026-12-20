import { contestControlKey, contestControlLabel, defaultContestMinutes, readContestSettings, type ContestSettings } from './contest';
import { schoolSteps, type SchoolGrade } from '../data/schoolCourse';
import { canOpenStep, type SchoolProgram } from '../data/schoolProgress';

type StorageLike = { getItem(key: string): string | null };

export const contestSettingsKey = 'phyzix_contest_settings';
export const soloRatingsKey = 'phyzix_solo_ratings_v1';

export type ContestRatingSummary = {
  settings: ContestSettings;
  label: string;
  rating: number;
  rounds: number;
  solved: number;
  attempts: number;
  bestStreak: number;
  played: boolean;
};

const defaultContestSettings: ContestSettings = { grade: 8, type: 'all', level: 'all', minutes: defaultContestMinutes };

function nonNegativeInteger(value: unknown) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.floor(number)) : 0;
}

export function readContestRatingSummary(storage?: StorageLike | null): ContestRatingSummary {
  const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  let settings = defaultContestSettings;
  if (store) {
    try {
      settings = readContestSettings(JSON.parse(store.getItem(contestSettingsKey) ?? 'null'), defaultContestMinutes) ?? defaultContestSettings;
    } catch { settings = defaultContestSettings; }
  }
  let rating = 1000;
  let rounds = 0;
  let solved = 0;
  let attempts = 0;
  let bestStreak = 0;
  if (store) {
    try {
      const raw: unknown = JSON.parse(store.getItem(soloRatingsKey) ?? '{}');
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
        const entry = (raw as Record<string, unknown>)[contestControlKey(settings)];
        if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
          const values = entry as Record<string, unknown>;
          const savedRating = Number(values.rating);
          rating = Number.isFinite(savedRating) ? Math.max(0, savedRating) : 1000;
          rounds = nonNegativeInteger(values.rounds);
          solved = nonNegativeInteger(values.solved);
          attempts = nonNegativeInteger(values.attempts);
          bestStreak = nonNegativeInteger(values.bestStreak);
        }
      }
    } catch { /* Keep the starting summary when local data is unavailable. */ }
  }
  return { settings, label: contestControlLabel(settings), rating, rounds, solved, attempts, bestStreak, played: rounds > 0 || attempts > 0 };
}

export type LearningOverview = {
  kind: 'empty' | 'lesson' | 'control' | 'final' | 'waiting' | 'finished';
  title: string;
  description: string;
  actionLabel: string;
  openLesson: boolean;
  grade?: SchoolGrade;
  meta?: string;
  stepLabel?: string;
  progress?: number;
};

const paceNames = { step: 'Пошаговый', steady: 'Ровный', fast: 'Ускоренный' } as const;
const goalNames = { medium: 'Средний', high: 'Высокий', olympiad: 'Олимпиадный' } as const;

export function learningOverview(program: SchoolProgram | null, now = new Date()): LearningOverview {
  if (!program) {
    return {
      kind: 'empty',
      title: 'Учебная программа пока не создана',
      description: 'Выберите класс, темп и цель — PHYZIX соберёт личный маршрут и предложит следующий урок.',
      actionLabel: 'Создать программу',
      openLesson: false,
    };
  }
  const steps = schoolSteps(program.grade);
  const meta = `${paceNames[program.pace]} темп · ${goalNames[program.goal]} уровень`;
  const progress = Math.round(Math.min(program.index, steps.length) / steps.length * 100);
  const stepLabel = program.index < steps.length ? `Шаг ${program.index + 1} из ${steps.length}` : 'Все шаги пройдены';
  if (program.finished) {
    return {
      kind: 'finished', grade: program.grade, meta, stepLabel, progress: 100,
      title: 'Программа завершена',
      description: `Курс ${program.grade} класса пройден. Можно вернуться к маршруту или учебной тетради.`,
      actionLabel: 'Открыть программу', openLesson: false,
    };
  }
  const step = steps[program.index];
  if (!step) {
    if (program.final === null && !canOpenStep(program, now)) {
      return {
        kind: 'waiting', grade: program.grade, meta, stepLabel, progress,
        title: 'Итоговая работа',
        description: 'Все шаги маршрута пройдены. Итоговая работа откроется в 00:00 по Москве.',
        actionLabel: 'Открыть программу', openLesson: true,
      };
    }
    return {
      kind: 'final', grade: program.grade, meta, stepLabel, progress,
      title: 'Итоговая работа',
      description: `Все шаги ${program.grade} класса пройдены. Осталась итоговая работа.`,
      actionLabel: 'Открыть итоговую работу', openLesson: true,
    };
  }
  if (!canOpenStep(program, now)) {
    return {
      kind: 'waiting', grade: program.grade, meta, stepLabel, progress,
      title: 'На сегодня готово',
      description: `Следующий шаг откроется в 00:00 по Москве: ${step.kind === 'lesson' ? 'урок «' + step.lesson.title + '»' : 'контрольная по теме «' + step.theme.title + '»'}.`,
      actionLabel: 'Открыть программу', openLesson: true,
    };
  }
  if (step.kind === 'lesson') {
    return {
      kind: 'lesson', grade: program.grade, meta, stepLabel, progress,
      title: step.lesson.title,
      description: `Следующий урок по теме «${step.theme.title}».`,
      actionLabel: 'Пройти урок', openLesson: true,
    };
  }
  return {
    kind: 'control', grade: program.grade, meta, stepLabel, progress,
    title: 'Контрольная: ' + step.theme.title,
    description: `Проверь тему «${step.theme.title}»: нужно не меньше 90% верных ответов.`,
    actionLabel: 'Пройти контрольную', openLesson: true,
  };
}
