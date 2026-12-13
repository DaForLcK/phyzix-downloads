import test from 'node:test';
import assert from 'node:assert/strict';
import type { PracticeTask } from '../src/data/practiceTaskBank';
import { contestTasks, estimatedContestSeconds, type ContestSettings } from '../src/utils/contest';

const settings: ContestSettings = { grade: 9, type: 'quantitative', level: 'hard', minutes: 5 };
const short: PracticeTask = {
  id: 'short', grade: 9, type: 'quantitative', difficulty: 'hard', topicId: 'momentum-9', topicTitle: 'Импульс',
  title: 'Отдача', numberInTier: 1, indexInTopic: 1, condition: 'Найди скорость отдачи тележки.', unit: 'м/с',
  acceptableAnswers: ['2'], hint: '', solution: 'Найди скорость из сохранения импульса.',
};
const long = {
  ...short, id: 'long', condition: 'Найди скорость, путь и время движения и выведи выражение для ускорения.',
  answerParts: ['Скорость', 'Путь', 'Время', 'Ускорение'].map(label => ({ label, answers: ['2'] })),
};
const olympiad: PracticeTask = {
  ...short, id: 'olympiad', difficulty: 'olympiad', condition: 'Определи скорость тележки после соударения.',
};

test('short rounds keep compact hard problems and exclude multipart and olympiad problems', () => {
  assert.deepEqual(contestTasks([short, long, olympiad], settings).map(task => task.id), ['short']);
  assert.deepEqual(contestTasks([long, olympiad], settings), []);
  assert.equal(contestTasks([long, olympiad], { ...settings, minutes: 20 }).length, 2);
  assert.ok(estimatedContestSeconds({ ...short, condition: 'Выведи выражение для скорости.' }) > estimatedContestSeconds(short));
});

test('a set respects the total time without duplicates or fallback to other filters', () => {
  const tasks = Array.from({ length: 10 }, (_, index) => ({
    ...short, id: 'task-' + index, condition: short.condition + ' Вариант ' + index,
  }));
  const selected = contestTasks([...tasks, { ...tasks[0], id: 'duplicate' }], settings);
  assert.equal(selected.length, 2);
  assert.equal(new Set(selected.map(task => task.condition)).size, selected.length);
  assert.ok(selected.reduce((total, task) => total + estimatedContestSeconds(task), 0) <= 300);
  assert.deepEqual(contestTasks(tasks, { ...settings, grade: 10 }), []);
  assert.deepEqual(contestTasks(tasks, { ...settings, type: 'qualitative' }), []);
  assert.deepEqual(contestTasks(tasks, { ...settings, level: 'medium' }), []);
});
