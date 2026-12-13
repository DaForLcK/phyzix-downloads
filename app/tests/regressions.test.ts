import { restoreTutorHistory, saveTutorHistory, tutorMessageContent } from '../src/utils/tutorHistory';
import { thermalExercise } from '../src/data/thermalPractice';
import test from 'node:test';
import assert from 'node:assert/strict';
import { matchesAnswer } from '../src/utils/answerMatcher';
import { readChatStream } from '../src/utils/chatStream';
import { PRACTICE_TOPICS, getTasksForTopic } from '../src/data/practiceTaskBank';

test('numeric answers require a complete match and accept the declared unit', () => {
  assert.equal(matchesAnswer('120', ['20'], 'Н'), false);
  assert.equal(matchesAnswer('20.5', ['20'], 'Н'), false);
  assert.equal(matchesAnswer('20 Н', ['20'], 'Н'), true);
  assert.equal(matchesAnswer('20 кг', ['20'], 'Н'), false);
  assert.equal(matchesAnswer(' 2,5 ', ['2.5']), true);
  assert.equal(matchesAnswer('', ['']), false);
  assert.equal(matchesAnswer('не увеличится', ['увеличится']), false);
});

const stream = (chunks: Uint8Array[]) => new ReadableStream<Uint8Array>({
  start(controller) { for (const chunk of chunks) controller.enqueue(chunk); controller.close(); },
});
test('SSE preserves Cyrillic text split at every byte boundary', async () => {
  const bytes = new TextEncoder().encode('data: {"text":"Привет!"}\r\n\r\ndata: {"text":" Физика"}\n\ndata: {"done":true}\n\n');
  let result = '';
  await readChatStream(stream(Array.from(bytes, (byte) => Uint8Array.of(byte))), (part) => result += part);
  assert.equal(result, 'Привет! Физика');
});
test('SSE reports server errors and truncated streams', async () => {
  const encoder = new TextEncoder();
  await assert.rejects(readChatStream(stream([encoder.encode('data: {"error":"Ошибка ИИ"}\n\n')]), () => {}), /Ошибка ИИ/);
  await assert.rejects(readChatStream(stream([encoder.encode('data: {"text":"часть"}\n\n')]), () => {}), /оборвался/);
});
test('each practice topic has 80 unique, answerable tasks in both variants', () => {
  for (const topic of PRACTICE_TOPICS) for (const variant of [0, 1]) {
    const tasks = getTasksForTopic(topic.id, variant);
    assert.equal(tasks.length, 80, topic.id);
    assert.equal(new Set(tasks.map(task => task.id)).size, 80, topic.id);
    for (const task of tasks) {
      assert.equal(task.topicId, topic.id);
      assert.ok(task.condition.trim(), task.id);
      assert.ok(task.acceptableAnswers.length && task.acceptableAnswers.every(answer => typeof answer === 'string' && answer.trim()), task.id);
    }
  }
});


test('progress groups full task IDs and reads flat hint and attempt storage', async () => {
  const { groupTaskIds, groupAttempts } = await import('../src/utils/progress');
  const topic = 'archimedes-7';
  const task = 'archimedes-7-qual-easy-1';
  assert.deepEqual(groupTaskIds([task, null, 2], [topic]), { [topic]: [task] });
  assert.deepEqual(groupTaskIds(null, [topic]), { [topic]: [] });
  assert.deepEqual(groupAttempts({ [task]: 3, broken: 'x' }, [topic]), { [topic]: { [task]: 3 } });
  assert.deepEqual(groupAttempts([], [topic]), { [topic]: {} });
});
test('practice accepts scientific notation and compatible units', () => {
  assert.equal(matchesAnswer('5e3', ['5000'], 'Н'), true);
  assert.equal(matchesAnswer('5 кН', ['5000'], 'Н'), true);
  assert.equal(matchesAnswer('5×10³ Н', ['5000'], 'Н'), true);
  assert.equal(matchesAnswer('5000 кг', ['5000'], 'Н'), false);
});

test('thermal reserve covers five scenarios per level and its multi-stage answers match their balances', () => {
  for (let level = 0; level < 4; level++) {
    const cases = Array.from({ length: 30 }, (_, index) => thermalExercise(index, level));
    assert.equal(new Set(cases.map(item => item.title)).size, 5);
    for (const item of cases) assert.ok(item.hint && Number.isFinite(Number(item.answer)) && item.unit);
  }
  for (let n = 1; n <= 6; n++) {
    const index = 5 * (n - 1);
    const answers = [0, 1, 2, 3].map(level =>
      [0, 1, 2, 3, 4].map(offset => Number(thermalExercise(index + offset, level).answer))
    );
    assert.deepEqual(answers[0], [4.2*10*n, 334*n/2, 2*0.5*10*n, 2300*n/10, 10*n]);
    assert.deepEqual(answers[1], [(24 + 4*n + 3*20)/4, 21*n + 334, 4200*n*10/(700*0.6), 2300*(2*n-n), 5*n/(0.5*10)]);
    assert.deepEqual(answers[2].slice(1), [1000*(n - 167*n/334), 840-4200*2*n/200,
      Math.round((0.1*2300 + 0.1*4.2*100 + 4.2*20)/(1.1*4.2)),
      Math.round(4200*(20 + 2*n - 20)/(2*(40 + 10*n - (20 + 2*n))))]);
    assert.deepEqual(answers[3].filter((_, i) => i === 1 || i >= 3), [
      Math.round(1000*(4.2*n + 0.8)*(100 - 60)/2260),
      1000*(n - (1200*n - 4*n*(100 - 80))/2240),
      200*(30*n-10*n)/(0.5*5*n),
    ]);
    const temperature = answers[2][0];
    assert.equal(4200 * (20 + 10.5*n - temperature), 4620 * (temperature - 20));
    const remainingIce = Number(thermalExercise(index, 3).answer) / 1000;
    assert.ok(Math.abs(4.2*n*30 - 2.1*n*10 - 350*(n - remainingIce)) < 1e-9);
    const losses = Number(thermalExercise(index + 2, 3).answer);
    assert.equal(0.7*1500 - losses, 4200*5*n/(25*n));
    assert.equal(0.7*2100 - losses, 4200*5*n/(50*n/3));
  }
});

test('tutor restores text with Date timestamps and drops unfinished placeholders', () => {
  let raw = '';
  const storage = { getItem: () => raw, setItem: (_: string, value: string) => { raw = value; } };
  const timestamp = new Date('2026-11-14T12:00:00Z');
  const conversation = [{ id: 'question', role: 'user' as const, content: 'Диффузия', timestamp }];
  saveTutorHistory(storage, [...conversation, { id: 'pending', role: 'model', content: '', timestamp }]);
  assert.deepEqual(restoreTutorHistory(storage), conversation);
  raw = '{';
  assert.deepEqual(restoreTutorHistory(storage), []);
});

test('a saved tutor reset notice follows the selected grade and keeps earlier answers intact', () => {
  const timestamp = new Date('2026-11-14T12:00:00Z');
  const savedNotice = { id: 'welcome-reset', role: 'model', content: 'Диалог очищен. Вопросы для 8 класса.', timestamp };
  const oldAnswer = { id: 'answer', role: 'model', content: 'Разбор для 8 класса', timestamp };
  const [reset, answer] = restoreTutorHistory({ getItem: () => JSON.stringify([savedNotice, oldAnswer]) });
  assert.match(tutorMessageContent(reset, 9), /9 класса/);
  assert.match(tutorMessageContent(reset, 10), /10 класса/);
  assert.equal(tutorMessageContent(answer, 9), oldAnswer.content);
});
