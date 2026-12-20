import test from 'node:test';
import assert from 'node:assert/strict';
import { contestSettingsKey, learningOverview, readContestRatingSummary, soloRatingsKey } from '../src/utils/homeOverview';
import { schoolSteps } from '../src/data/schoolCourse';
import { moscowDay, newSchoolProgram } from '../src/data/schoolProgress';

function storage(values: Record<string, string>) {
  return { getItem: (key: string) => values[key] ?? null };
}

test('home rating starts at 1000 for the default control', () => {
  const summary = readContestRatingSummary(storage({}));
  assert.equal(summary.rating, 1000);
  assert.equal(summary.played, false);
  assert.equal(summary.label, '8 класс · смешанные · любая сложность · 5 мин');
});

test('home rating reads the saved control settings and matching solo stats', () => {
  const summary = readContestRatingSummary(storage({
    [contestSettingsKey]: JSON.stringify({ grade: 9, type: 'quantitative', level: 'medium', minutes: 10 }),
    [soloRatingsKey]: JSON.stringify({
      '9:quantitative:medium:10': { rating: 1245, rounds: 3, solved: 12, attempts: 15, bestStreak: 4 },
      '8:all:all:5': { rating: 1500, rounds: 9, solved: 40, attempts: 50, bestStreak: 8 },
    }),
  }));
  assert.equal(summary.rating, 1245);
  assert.equal(summary.rounds, 3);
  assert.equal(summary.solved, 12);
  assert.equal(summary.attempts, 15);
  assert.equal(summary.bestStreak, 4);
  assert.equal(summary.played, true);
  assert.equal(summary.label, '9 класс · расчётные · средние · 10 мин');
});

test('home learning card offers to create a program when none exists', () => {
  const overview = learningOverview(null);
  assert.equal(overview.kind, 'empty');
  assert.equal(overview.actionLabel, 'Создать программу');
  assert.equal(overview.openLesson, false);
});

test('home learning card suggests the next available lesson', () => {
  const program = newSchoolProgram(7, 'steady', 'medium');
  const overview = learningOverview(program, new Date('2026-12-20T10:00:00Z'));
  const first = schoolSteps(7)[0];
  assert.equal(first.kind, 'lesson');
  assert.equal(overview.kind, 'lesson');
  assert.equal(overview.title, first.kind === 'lesson' ? first.lesson.title : '');
  assert.equal(overview.actionLabel, 'Пройти урок');
  assert.equal(overview.openLesson, true);
  assert.match(overview.stepLabel ?? '', /^Шаг 1 из \d+$/);
});

test('home learning card waits when today step is done and offers the final work', () => {
  const program = newSchoolProgram(7, 'steady', 'medium');
  program.lastDay = moscowDay(new Date('2026-12-20T10:00:00Z'));
  assert.equal(learningOverview(program, new Date('2026-12-20T10:00:00Z')).kind, 'waiting');

  const steps = schoolSteps(7);
  const finalProgram = { ...program, index: steps.length, lastDay: '2026-12-19' };
  const finalOverview = learningOverview(finalProgram, new Date('2026-12-20T10:00:00Z'));
  assert.equal(finalOverview.kind, 'final');
  assert.equal(finalOverview.actionLabel, 'Открыть итоговую работу');
  assert.equal(finalOverview.progress, 100);
});

test('home learning card marks a finished program', () => {
  const program = { ...newSchoolProgram(8, 'fast', 'high'), finished: true };
  const overview = learningOverview(program);
  assert.equal(overview.kind, 'finished');
  assert.equal(overview.openLesson, false);
  assert.equal(overview.actionLabel, 'Открыть программу');
});
