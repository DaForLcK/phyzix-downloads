import test from 'node:test';
import assert from 'node:assert/strict';
import type { PracticeTask } from '../src/data/practiceTaskBank';
import { contestQuestion, contestTasks, estimatedContestSeconds, type ContestSettings } from '../src/utils/contest';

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

test('a round includes every matching task regardless of estimated solve time', () => {
  assert.deepEqual(contestTasks([short, long, olympiad], settings).map(task => task.id).sort(), ['long', 'olympiad', 'short']);
  assert.equal(contestTasks([long, olympiad], { ...settings, minutes: 5 }).length, 2);
  assert.equal(contestTasks([long, olympiad], { ...settings, minutes: 30 }).length, 2);
  assert.ok(estimatedContestSeconds({ ...short, condition: 'Выведи выражение для скорости.' }) > estimatedContestSeconds(short));
});

test('a round has no task-count or total-time cap, keeps unique conditions and respects filters', () => {
  const tasks = Array.from({ length: 10 }, (_, index) => ({
    ...short, id: 'task-' + index, condition: short.condition + ' Вариант ' + index,
  }));
  const selected = contestTasks([...tasks, { ...tasks[0], id: 'duplicate' }], settings);
  assert.equal(selected.length, 10);
  assert.equal(new Set(selected.map(task => task.condition)).size, selected.length);
  assert.ok(selected.reduce((total, task) => total + estimatedContestSeconds(task), 0) > 300);
  assert.deepEqual(contestTasks(tasks, { ...settings, grade: 10 }), []);
  assert.deepEqual(contestTasks(tasks, { ...settings, type: 'qualitative' }), []);
  assert.deepEqual(contestTasks(tasks, { ...settings, level: 'medium' }), []);
});

test('contest questions keep answer choices for statement-selection tasks', () => {
  const task: PracticeTask = {
    ...short,
    answerParts: [{ label: 'Выберите утверждение', answers: ['верное'], choices: ['верное', 'неверное'] }],
  };
  assert.deepEqual(contestQuestion(task).fields, [{
    label: 'Выберите утверждение',
    unit: undefined,
    choices: ['верное', 'неверное'],
  }]);
});
