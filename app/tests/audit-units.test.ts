import assert from 'node:assert/strict';
import test from 'node:test';
import { ENGINEERING_ANSWERS } from '../src/data/engineeringAnswers';
import { matchesAnswer, matchesWrittenAnswer } from '../src/utils/answerMatcher';
import { mathUsProblems } from '../src/data/practiceMathUs';
import { practiceAnswerParts } from '../src/data/practiceEditions';
import { readVerifiedPracticeTasks } from '../src/utils/progress';
import { checkEngineeringAnswer } from '../src/utils/checkEngineeringAnswer';

test('absolute temperature converts with an offset', () => {
  assert.equal(matchesAnswer('295,15 К', ['22'], '°C'), true);
  assert.equal(matchesAnswer('22 К', ['22'], '°C'), false);
  assert.equal(matchesAnswer('−273,15 °С', ['0'], 'К'), true);
});

test('induction formula preserves R and r and accepts common multiplication notation', () => {
  const field = mathUsProblems.find(task => task.key === 'mathusselfind-2')!.answerParts[0];
  for (const value of [...field.answers, 'L · E / (R · r)', 'q = E × L / (R × r)', 'L E / [R r]']) {
    assert.ok(matchesWrittenAnswer(value, field), value);
  }
  for (const value of ['L*E/(R*R)', 'L*E/(r*r)', 'LE/Rr', 'LE/(R²)', 'LE/(r^2)', 'I = LE/(Rr)', '-LE/(Rr)']) {
    assert.ok(!matchesWrittenAnswer(value, field), value);
  }
  const implicitFormula = { label: 'Формула', answers: ['x = 10+2t'] };
  assert.ok(matchesWrittenAnswer('x = 10 + 2·t', implicitFormula));
  assert.ok(!matchesWrittenAnswer('x = 10 + 2T', implicitFormula));
  const mixed = { label: 'Вывод', answers: ['Сила равна R/r.'], choices: ['Сила равна R/r.', 'Сила равна R/R.'] };
  assert.ok(matchesWrittenAnswer('Сила равна R/r.', mixed));
  assert.ok(!matchesWrittenAnswer('Сила равна R/R.', mixed));
});

test('saved induction answers that confused the two resistances are available for a new attempt', () => {
  const id = 'faraday-11-source-mathusselfind-2';
  const storage = (answer: string) => ({
    getItem: (key: string) => key === 'physics_practice_verified_tasks'
      ? JSON.stringify(['other-task', id])
      : JSON.stringify({ [id + ':0']: answer }),
  });
  assert.deepEqual(readVerifiedPracticeTasks(storage('LE/(R*R)')), ['other-task']);
  assert.deepEqual(readVerifiedPracticeTasks(storage('LE/(R · r)')), ['other-task', id]);
});

test('temperature rise uses equal increments in both scales', () => {
  const field = ENGINEERING_ANSWERS['g8-8'].fields[0];
  assert.equal(checkEngineeringAnswer(field, '6 К').state, 'correct');
  assert.equal(checkEngineeringAnswer(field, '279,15 К').state, 'wrong');
});

test('milli-newtons and milli-volts convert by dimension', () => {
  assert.equal(matchesAnswer('0,465 Н', ['465'], 'мН'), true);
  assert.equal(matchesAnswer('0,465 В', ['465'], 'мВ'), true);
  assert.equal(matchesAnswer('0,465 В', ['465'], 'мН'), false);
  assert.equal(matchesAnswer('465 В', ['465'], 'мВ'), false);
});

test('circuit answers accept equivalent electrical units and reject different dimensions', () => {
  assert.equal(matchesAnswer('0,4 Кл', ['400'], 'мКл'), true);
  assert.equal(matchesAnswer('0,001 Ом', ['1'], 'мОм'), true);
  assert.equal(matchesAnswer('0,2 кВ/м', ['200'], 'Н/Кл'), true);
  assert.equal(matchesAnswer('880 000 А/м²', ['0,88'], 'А/мм²'), true);
  assert.equal(matchesAnswer('0,016 Ом·мм²/м', ['1,6e-8'], 'Ом·м'), true);
  assert.equal(matchesAnswer('3,6 МДж', ['1'], 'кВт·ч'), true);
  assert.equal(matchesAnswer('0,4 мА', ['400'], 'мКл'), false);
});

test('oscillation answers accept exact multiples of pi', () => {
  assert.equal(matchesAnswer('−π/4 рад', [String(-Math.PI/4)], 'рад'), true);
  assert.equal(matchesAnswer('2π/3 рад/с', [String(2*Math.PI/3)], 'рад/с'), true);
  assert.equal(matchesAnswer('pi/4', ['45'], '°'), false);
  assert.equal(matchesAnswer('pi/4 rad', ['45'], '°'), true);
  assert.equal(matchesAnswer('2π/0 рад', ['0'], 'рад'), false);
  assert.equal(matchesAnswer('π + π', [String(2*Math.PI)], 'рад'), false);
  assert.equal(matchesAnswer('800π', ['800πt']), false);
});

test('written practice answers accept aliases and distinguish distractors', () => {
  const field = {
    label: 'Ответ',
    answers: ['Свинец.', 'Кусок свинца'],
    choices: ['Оба одинаково.', 'Свинец.', 'Сталь.'],
  };
  assert.ok(matchesWrittenAnswer('  СВИНЕЦ ', field));
  assert.ok(matchesWrittenAnswer('Кусок свинца, потому что его теплоёмкость меньше.', field));
  assert.ok(!matchesWrittenAnswer('Сталь, потому что она тяжелее.', field));
  assert.ok(!matchesWrittenAnswer('Свинец не нагрелся.', field));
  assert.ok(!matchesWrittenAnswer('Свинец. Вторая величина неверна.', field));
  assert.ok(matchesWrittenAnswer('тёплая', { label: 'Температура', answers: ['Теплая'], choices: ['Горячая', 'Теплая'] }));
  assert.ok(matchesWrittenAnswer('200000 Дж', { label: 'Теплота', answers: ['200'], unit: 'кДж' }));
});

test('comparisons accept short Russian equivalents and preserve the direction and quantity', () => {
  const fall = { label: 'Время падения', answers: ['Время одинаково'],
    choices: ['Время одинаково', 'Из движущегося вагона быстрее', 'Из стоящего вагона быстрее'] };
  for (const input of ['Равны', 'Одинаковое!', 'Времена падения равны', 'В обоих случаях время падения одинаковое', 'Время падения будет одинаковым']) {
    assert.ok(matchesWrittenAnswer(input, fall), input);
  }
  for (const input of ['Не равны', 'Из движущегося вагона быстрее', 'Скорости равны', 'Равны в два раза', 'Равны, но из стоящего вагона быстрее']) {
    assert.ok(!matchesWrittenAnswer(input, fall), input);
  }
  assert.ok(matchesWrittenAnswer('Возрастёт', { label: 'Давление', answers: ['Давление увеличится'] }));
  assert.ok(!matchesWrittenAnswer('Температура возрастёт', { label: 'Давление', answers: ['Давление увеличится'] }));
  assert.ok(matchesWrittenAnswer('Не меняется', { label: 'Величина', answers: ['Останется прежней'] }));
});

test('published practice keys accept separately written variants from the wagon and reserve tasks', () => {
  const fall = practiceAnswerParts[239][0];
  for (const input of ['Равны', 'Времена падения равны', 'Время падения не зависит от горизонтальной скорости']) {
    assert.ok(matchesWrittenAnswer(input, fall), input);
  }
  assert.ok(!matchesWrittenAnswer('Из движущегося вагона быстрее', fall));
  const [resistor, coil] = practiceAnswerParts['mathusupperself-02'];
  assert.ok(matchesWrittenAnswer('через резистор', resistor));
  assert.ok(matchesWrittenAnswer('в катушке', coil));
  assert.ok(!matchesWrittenAnswer('через катушку', resistor));
});

test('synonym groups apply across tasks while retaining subjects, directions and factors', () => {
  const cases: Array<[string, string, string, string]> = [
    ['Время падения', 'Времена равны', 'Ответ: Они совпадают!', 'Скорости равны'],
    ['Давление', 'Повысится', 'Давление увеличится', 'Температура увеличится'],
    ['Направление', 'Направо', 'В правую сторону', 'Справа'],
    ['Направление', 'К центру окружности', 'По радиусу к центру', 'От центра'],
    ['Положение', 'Слева', 'В левой части', 'Влево'],
    ['Направление', 'По часовой стрелке', 'По часовой', 'Против часовой стрелки'],
    ['Сила тока', 'Удвоится', 'Сила тока увеличится в 2 раза', 'Увеличится в три раза'],
    ['Сила тока', 'Увеличится', 'Возрастёт', 'Не увеличится'],
    ['Давление', 'Не изменится', 'Останется прежним', 'Останется прежним, но немного вырастет'],
    ['Явление', 'Диффузия', 'Диффузией', 'Конвекцией'],
    ['Сила', 'Сила Архимеда', 'Архимедова сила', 'Сила тяжести'],
    ['Сравнение', 'Больше', 'Выше', 'Станет больше'],
  ];
  for (const [label, key, equivalent, incorrect] of cases) {
    const field = { label, answers: [key] };
    assert.ok(matchesWrittenAnswer(equivalent, field), equivalent);
    assert.ok(!matchesWrittenAnswer(incorrect, field), incorrect);
  }
  assert.ok(!matchesWrittenAnswer('Равны', {
    label: 'Вывод', answers: ['Силы равны'], choices: ['Силы равны', 'Скорости равны'],
  }));
});
