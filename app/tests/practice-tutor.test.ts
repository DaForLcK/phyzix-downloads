import test from 'node:test';
import assert from 'node:assert/strict';
import type { PracticeTask } from '../src/data/practiceTaskBank';
import { practiceAttemptHints, practiceTheoryLink, recommendPracticeTask } from '../src/utils/practiceTutor';
import { restoreTutorHistory, saveTutorHistory } from '../src/utils/tutorHistory';

const pressure: PracticeTask = {
  id: 'pressure-7-original', topicId: 'pressure-7', topicTitle: 'Давление', grade: 7,
  type: 'quantitative', difficulty: 'medium', numberInTier: 1, indexInTopic: 1,
  title: 'Давление в воде',
  condition: 'Давление столба воды равно 20 кПа. Атмосферное давление равно 100 кПа. Найдите полное давление.',
  acceptableAnswers: ['120 кПа'], unit: 'кПа', hint: '', solution: 'Сложите два давления.',
};

test('a practice hint diagnoses the omitted pressure and links to the corresponding law', () => {
  const hints = practiceAttemptHints(pressure, ['20 кПа']);
  assert.match(hints[0].hint, /Разность совпадает с атмосферным давлением/);
  assert.match(practiceTheoryLink(pressure)?.href ?? '', /grade=7&topic=c7-pressure&tab=laws#l7-hydrostatic/);
  assert.deepEqual(practiceAttemptHints(pressure, ['120000 Па']), []);
});

test('only rejected parts of a multipart response receive hints', () => {
  const task = { ...pressure, answerParts: [
    { label: 'Давление столба', unit: 'кПа', answers: ['20 кПа'] },
    { label: 'Полное давление', unit: 'кПа', answers: ['120 кПа'] },
  ] };
  const hints = practiceAttemptHints(task, ['20 кПа', '120 кг']);
  assert.equal(hints.length, 1);
  assert.equal(hints[0].label, 'Полное давление');
  assert.match(hints[0].hint, /размерность/);
});

test('bank recommendations preserve topic, type and difficulty and exclude solved tasks and copies', () => {
  const fallback = { ...pressure, id: 'pressure-7-contact', condition: 'Найди давление лыж на снег.' };
  const similar = { ...pressure, id: 'pressure-7-similar', condition: 'Найди полное давление на глубине десять метров.' };
  const bank: PracticeTask[] = [
    { ...pressure, id: 'pressure-7-copy' },
    { ...similar, id: 'pressure-7-solved', condition: 'Найди давление на глубине сто метров.' },
    { ...similar, id: 'pressure-7-easy', difficulty: 'easy' },
    { ...similar, id: 'pressure-7-qualitative', type: 'qualitative' },
    { ...similar, id: 'pressure-7-missing-solution', solution: '' },
    fallback, similar,
  ];
  assert.deepEqual(recommendPracticeTask(pressure, bank, new Set(['pressure-7-solved'])), { task: similar, similar: true });
  assert.deepEqual(recommendPracticeTask(pressure, bank, new Set(['pressure-7-solved', similar.id])), { task: fallback, similar: false });
});

test('practice hints and recommendations can be restored with the tutor history', () => {
  let payload: string | null = null;
  const storage = { getItem: () => payload, setItem: (_key: string, value: string) => { payload = value; } };
  const message = {
    id: 'feedback', role: 'model' as const, content: pressure.solution, timestamp: new Date(),
    practiceTaskId: pressure.id, practiceHints: practiceAttemptHints(pressure, ['20 кПа']),
    practiceRecommendation: { id: 'pressure-7-similar', similar: true },
  };
  saveTutorHistory(storage, [message]);
  assert.deepEqual(restoreTutorHistory(storage), [message]);
});
