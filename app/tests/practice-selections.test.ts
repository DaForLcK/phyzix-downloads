import test from 'node:test';
import assert from 'node:assert/strict';
import { PRACTICE_TOPICS, getTasksForTopic } from '../src/data/practiceTaskBank';
import {
  activePracticeTasks,
  drawPracticeSelection,
  findPracticeTask,
  loadPracticeLiterature,
  literaturePracticeTasks,
  readPracticeSelections,
  savePracticeSelection,
  type PracticeSelection,
} from '../src/data/practiceSelections';
import { ohmExercise } from '../src/data/ohmPractice';
import { makePracticeReserve } from '../src/data/practiceReserve';
import bank from '../src/data/practiceLiterature.json';
import { canCheckPracticeTask, currentLiteratureSet, findSimilarLiteratureTask, hasEmbeddedCondition, isGradableLiteratureTask, literatureLevel, literatureLevels, literaturePool, literatureSetKey, matchesPracticeQuery, restartLiteratureSet, reviewReason } from '../src/data/literatureSets';
import { practiceEditions } from '../src/data/practiceEditions';
import { practiceDifficultyCorrections } from '../src/data/practiceDifficultyCorrections';
import { mathUsProblems } from '../src/data/practiceMathUs';
import { bookRestartReserve, indexedRestartReserve, mathUsRestartReserve } from '../src/data/practiceRestartReserve';
import { practiceTypeCorrections } from '../src/data/practiceAudit';
import { bookAnswerParts, bookTaskTypes } from '../src/data/practiceBookKeys';
import sourceIndex from '../src/data/practiceSourceIndex.json';
import { existsSync } from 'node:fs';
import { answerFeedback, matchesAnswer, matchesWrittenAnswer } from '../src/utils/answerMatcher';
import { practiceOutcome, readVerifiedPracticeTasks, recordVerifiedPracticeTask } from '../src/utils/progress';

const bookReserveById = new Map(bookRestartReserve.map(row => [row[0], row]));

test('all 8061 references have a known topic and can be reopened by ID', async () => {
  await loadPracticeLiterature();
  assert.equal(bank.tasks.length, 8061);
  assert.equal(bank.sources.length, 11);
  assert.ok(bank.sources.every(source => !/атанасян|геометрия/i.test(source)));
  for (const [rowId, topicId, difficulty, type, source, page] of bank.tasks) {
    const task = findPracticeTask(`${topicId}-source-${rowId}`);
    const restored = bookReserveById.get(Number(rowId));
    assert.equal(task?.difficulty, restored?.[2] ?? practiceDifficultyCorrections.get(Number(rowId)) ?? difficulty);
    assert.equal(task?.type, restored?.[3] ?? bookTaskTypes.get(Number(rowId)) ?? (practiceTypeCorrections[String(rowId)] ? 'qualitative' : type));
    assert.equal(task?.reference?.title, bank.sources[Number(source)]);
    assert.equal(task?.reference?.page, page);
  }
});

test('new source references are reachable in practice and restart draws from the source pool', async () => {
  await loadPracticeLiterature();
  const task = findPracticeTask('diffusion-7-source-tulchinsky-541');
  assert.equal(task?.reference?.page, 56);
  assert.match(task?.reference?.onlineUrl ?? '', /^https:/);
  assert.equal(task?.type, 'qualitative');

  const pool = literaturePool(literaturePracticeTasks('thermal-8'), 'qualitative').filter(isGradableLiteratureTask);
  const first = currentLiteratureSet(pool);
  const next = restartLiteratureSet(pool, undefined, () => 0.5);
  assert.ok(first.length <= 80);
  assert.equal(next.current.length, first.length);
  assert.equal(new Set(next.current).size, first.length);
  const gradeableIds = new Set(pool.map(task => task.id));
  assert.ok(next.current.every(id => gradeableIds.has(id)));
  assert.ok(next.current.some(id => !first.some(task => task.id === id)));
});

test('every checked edition opens the specific problem, solution, perspectives and any figures', async () => {
  await loadPracticeLiterature();
  for (const [key, edition] of Object.entries(practiceEditions)) {
    const topic = /^\d+$/.test(key)
      ? bank.tasks.find(row => row[0] === Number(key))?.[1]
      : mathUsProblems.find(row => row.key === key)?.topicId ?? sourceIndex.tasks.find(row => row[0] === key)?.[1];
    assert.ok(topic, key);
    const task = findPracticeTask(`${topic}-source-${key}`);
    const restored = bookReserveById.get(Number(key));
    assert.equal(task?.condition, restored?.[4] ?? edition.condition, key);
    assert.equal(task?.solution, restored?.[5] ?? edition.solution, key);
    assert.ok(task?.solution.trim(), key);
    assert.deepEqual(Object.keys(edition.examples).sort(), ['life', 'safety', 'sport', 'tech']);
    for (const figure of edition.figures ?? []) {
      assert.ok(existsSync(new URL(`../public${figure.src}`, import.meta.url)), figure.src);
      assert.ok(figure.alt.trim(), figure.src);
    }
  }
});

test('new restart reserve cards have complete source references and checked answers', async () => {
  await loadPracticeLiterature();
  const rows = [
    ...bookRestartReserve,
    ...indexedRestartReserve,
    ...mathUsRestartReserve.map(([sheet, number, , ...task]) => [`mathus-reserve-${sheet}-${number}`, ...task] as const),
  ];
  assert.equal(new Set(rows.map(([key]) => key)).size, rows.length);
  for (const [key, topicId, difficulty, type, condition, solution, parts] of rows) {
    const id = `${topicId}-source-${key}`;
    const task = findPracticeTask(id);
    assert.ok(task && isGradableLiteratureTask(task), id);
    assert.equal(task.difficulty, difficulty);
    assert.equal(task.type, type);
    assert.equal(task.condition, condition);
    assert.equal(task.solution, solution);
    assert.ok(task.reference && task.reference.page > 0 && !task.reference.preliminary, id);
    for (const part of parts) {
      assert.ok(part.answers.every(answer => matchesWrittenAnswer(answer, part)), id);
      assert.ok(!matchesWrittenAnswer('не знаю', part), id);
    }
  }
});

test('all main practice groups get a different problem on consecutive level restarts', async () => {
  await loadPracticeLiterature();
  const mainTopics = PRACTICE_TOPICS.filter(topic => !topic.id.startsWith('literature-'));
  for (const { id } of mainTopics) {
    const tasks = literaturePracticeTasks(id).filter(isGradableLiteratureTask);
    for (const type of ['qualitative', 'quantitative'] as const) {
      const pool = literaturePool(tasks, type);
      for (const level of literatureLevels) {
        const label = `${id}/${type}/${level}`;
        assert.ok(pool.filter(task => literatureLevel(task.difficulty) === level).length > 20, label);
        let selection: Parameters<typeof currentLiteratureSet>[1];
        for (const random of [() => 0.21, () => 0.74, () => 0.45]) {
          const current = currentLiteratureSet(pool, selection);
          selection = restartLiteratureSet(pool, selection, random, level);
          const refreshed = currentLiteratureSet(pool, selection);
          const currentIds = new Set(current.map(task => task.id));
          assert.equal(refreshed.length, 60, label);
          assert.equal(refreshed.filter(task => literatureLevel(task.difficulty) === level).length, 20, label);
          assert.ok(refreshed.some(task => !currentIds.has(task.id)), label);
          assert.ok(refreshed.every(task => currentIds.has(task.id) || literatureLevel(task.difficulty) === level), label);
        }
      }
    }
  }
});

test('MathUs problems reach the main topics with answer checking and the usual tier cap', async () => {
  await loadPracticeLiterature();
  assert.deepEqual(new Set(mathUsProblems.map(row => row.topicId)), new Set(PRACTICE_TOPICS.filter(topic => !topic.id.startsWith('literature-')).map(topic => topic.id)));
  assert.equal(new Set(mathUsProblems.map(row => row.key)).size, mathUsProblems.length);
  for (const row of mathUsProblems) {
    const task = findPracticeTask(`${row.topicId}-source-${row.key}`);
    assert.ok(task && hasEmbeddedCondition(task), row.key);
    assert.match(task.reference?.onlineUrl ?? '', /^https:\/\/mathus\.ru\/(?:phys|olymp|OnlinePhys)\//);
    const pool = literaturePool(literaturePracticeTasks(row.topicId), row.type);
    assert.ok(pool.includes(task), row.key);
    const active = currentLiteratureSet(pool);
    assert.ok(active.filter(candidate => literatureLevel(candidate.difficulty) === literatureLevel(row.difficulty)).length <= 20);
  }
  for (const { id } of PRACTICE_TOPICS.filter(topic => !topic.id.startsWith('literature-'))) {
    const quantitative = literaturePool(literaturePracticeTasks(id).filter(isGradableLiteratureTask), 'quantitative');
    const active = currentLiteratureSet(quantitative);
    assert.deepEqual(literatureLevels.map(level => active.filter(task => literatureLevel(task.difficulty) === level).length), [20, 20, 20], id);
    assert.ok(active.every(isGradableLiteratureTask), id);
  }
  assert.ok(matchesAnswer('0,4 г/см³', ['400'], 'кг/м³'));
  assert.ok(matchesAnswer('−100 нКл', ['-0.1'], 'мкКл'));
});

test('each main topic has 160 distinct, gradable tasks with worked solutions including its reserve', async () => {
  await loadPracticeLiterature();
  for (const { id } of PRACTICE_TOPICS.filter(topic => !topic.id.startsWith('literature-'))) {
    const tasks = literaturePracticeTasks(id);
    const gradable = [...literaturePool(tasks, 'qualitative'), ...literaturePool(tasks, 'quantitative')]
      .filter(task => canCheckPracticeTask(task) && task.solution.trim());
    const distinct = new Set(gradable.map(task => task.condition));
    assert.ok(distinct.size >= 160, `${id}: only ${distinct.size} gradable tasks`);
  }
});

test('the lead and steel comparison is checked in qualitative practice only', async () => {
  await loadPracticeLiterature();
  const topic = literaturePracticeTasks('thermal-8');
  const task = findPracticeTask('thermal-8-source-1580');
  assert.ok(task && canCheckPracticeTask(task));
  assert.ok(literaturePool(topic, 'qualitative').includes(task));
  assert.ok(!literaturePool(topic, 'quantitative').includes(task));
});

test('source answers can be checked and automatic verification is distinguished from self-checks', async () => {
  await loadPracticeLiterature();
  const task = findPracticeTask('literature-7-source-1');
  assert.ok(task);
  assert.equal(matchesAnswer('6400 км', task.acceptableAnswers, task.unit), true);
  assert.equal(matchesAnswer('6400 м', task.acceptableAnswers, task.unit), false);
  const saved = new Map<string, string>();
  const storage = { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => { saved.set(key, value); } };
  recordVerifiedPracticeTask(storage, task.id);
  assert.deepEqual(readVerifiedPracticeTasks(storage), [task.id]);
  assert.equal(practiceOutcome(false, 0, false), 'untouched');
  assert.equal(practiceOutcome(false, 1, false), 'wrong');
  assert.equal(practiceOutcome(true, 2, false), 'correct');
  assert.equal(practiceOutcome(true, 3, false), 'assisted');
  assert.equal(practiceOutcome(true, 1, true), 'assisted');
  assert.equal(practiceOutcome(false, 1, true), 'wrong');
  assert.equal(isGradableLiteratureTask({ ...task, solution: ' ' }), false);
  assert.equal(isGradableLiteratureTask({ ...task, acceptableAnswers: [], answerParts: [] }), false);
});

test('the thermistor parts accept equivalent units and reject wrong values and dimensions', async () => {
  await loadPracticeLiterature();
  const task = findPracticeTask('ohm-8-source-maxwell26-8-4');
  assert.ok(task?.answerParts);
  const inputs = ['0,0536 кОм', '22,8 В', '0,142 А'];
  assert.equal(task.answerParts.length, inputs.length);
  for (const [index, field] of task.answerParts.entries()) {
    assert.equal(matchesAnswer(inputs[index], field.answers, field.unit, field.relativeTolerance), true);
    assert.equal(matchesAnswer('1 кг', field.answers, field.unit, field.relativeTolerance), false);
  }
  const resistance = task.answerParts[0];
  assert.equal(matchesAnswer('60 Ом', resistance.answers, resistance.unit, resistance.relativeTolerance), false);
});

test('the heated test tube accepts the change in both energies and rejects partial or wrong answers', async () => {
  await loadPracticeLiterature();
  const task = findPracticeTask('thermal-8-source-1561');
  assert.ok(task);
  assert.ok(task.solution.includes('практически не меняется'));
  assert.ok(matchesAnswer('Кинетическая увеличилась. Потенциальная не изменилась.', task.acceptableAnswers));
  assert.ok(matchesAnswer('Увеличилась; не изменилась', task.acceptableAnswers));
  assert.equal(matchesAnswer('Кинетическая увеличилась', task.acceptableAnswers), false);
  assert.equal(matchesAnswer('Обе увеличились', task.acceptableAnswers), false);
});

test('the humidity card has the full volume and accepts rounded percentage answers', async () => {
  await loadPracticeLiterature();
  const task = findPracticeTask('thermal-8-source-7605');
  assert.ok(task?.condition.includes('1 м³'));
  const answer = task?.answerParts?.[0];
  assert.ok(answer);
  assert.ok(matchesAnswer('80%', answer.answers, answer.unit, answer.relativeTolerance));
  assert.ok(matchesAnswer('79,8', answer.answers, answer.unit, answer.relativeTolerance));
  assert.equal(matchesAnswer('7,5 г', answer.answers, answer.unit, answer.relativeTolerance), false);
  const density = findPracticeTask('thermal-8-source-1855')?.answerParts?.[0];
  assert.ok(density);
  assert.ok(matchesAnswer('0,016 кг/м³', density.answers, density.unit, density.relativeTolerance));
});

test('restarts prefer unsolved tasks outside both recent sets before previously solved tasks', async () => {
  await loadPracticeLiterature();
  const task = findPracticeTask('thermal-8-source-7605');
  assert.ok(task);
  const pool = Array.from({ length: 24 }, (_, i) => ({ ...task, id: String(i), difficulty: 'easy' as const }));
  const current = pool.slice(0, 20).map(item => item.id);
  const next = restartLiteratureSet(pool, { current, previous: ['20'] }, () => 0.5, 'easy', new Set(['22', '23']));
  assert.equal(next.current.length, 20);
  assert.deepEqual(next.current.slice(0, 4), ['21', '22', '23', '20']);
  assert.equal(new Set(next.current).size, 20);
});

test('similar practice keeps the topic and level and uses a different full condition', async () => {
  await loadPracticeLiterature();
  const task = findPracticeTask('thermal-8-source-7605');
  assert.ok(task);
  const similar = findSimilarLiteratureTask(task, literaturePracticeTasks(task.topicId), new Set());
  assert.ok(similar);
  assert.notEqual(similar.id, task.id);
  assert.notEqual(similar.condition, task.condition);
  assert.equal(similar.topicId, task.topicId);
  assert.equal(similar.type, task.type);
  assert.equal(similar.difficulty, task.difficulty);
  assert.ok(hasEmbeddedCondition(similar));
  assert.equal(findSimilarLiteratureTask(task, [similar], new Set([similar.id])), undefined);
  assert.equal(findSimilarLiteratureTask(task, [{ ...similar, reference: { title: 'Сборник', page: 1, excerptOnly: true, preliminary: false } }], new Set()), undefined);
});

test('audit examples have complete data, separated answer fields and safe repeat links', async () => {
  await loadPracticeLiterature();
  const lookup = (number: number) => findPracticeTask(`thermal-8-source-${number}`)!;
  const [capacity, specificHeat] = lookup(1581).answerParts!;
  assert.ok(matchesAnswer('2,1 кДж/К', capacity.answers, capacity.unit));
  assert.ok(matchesAnswer('2100 Дж/°C', capacity.answers, capacity.unit));
  assert.ok(matchesAnswer('420 Дж/(кг·К)', specificHeat.answers, specificHeat.unit));
  assert.ok(!matchesAnswer('420 Дж/К', specificHeat.answers, specificHeat.unit));
  assert.match(answerFeedback('420 Дж/К', specificHeat.answers, specificHeat.unit), /размерность/);
  const choice = lookup(1562).answerParts![0];
  assert.ok(choice.choices?.includes('В горячей воде'));
  assert.ok(!matchesAnswer('В холодной воде', choice.answers));
  assert.ok(!matchesAnswer('Не в горячей воде', choice.answers));
  const pool = literaturePracticeTasks('thermal-8');
  assert.equal(findSimilarLiteratureTask(lookup(1562), pool, new Set()), undefined);
  assert.equal(findSimilarLiteratureTask(lookup(1581), pool, new Set())?.id, lookup(1582).id);
  assert.ok(matchesPracticeQuery(lookup(1602), '№ 10.42'));
  assert.ok(!matchesPracticeQuery(lookup(1581), '10.42'));
  assert.equal(reviewReason(lookup(1658)), undefined);
  assert.ok(reviewReason(lookup(1659)));
  assert.ok(reviewReason(lookup(4480)));
  assert.match(lookup(1583).condition, /с 20 до 920/);
  assert.match(lookup(1584).condition, /с 15 до 25/);
});

test('new book keys resolve to source cards and accept every answer field', async () => {
  await loadPracticeLiterature();
  for (const [sourceId, originalFields] of Object.entries(bookAnswerParts)) {
    const fields = bookReserveById.get(Number(sourceId))?.[6] ?? originalFields;
    const row = bank.tasks.find(task => task[0] === Number(sourceId));
    assert.ok(row, sourceId);
    const task = findPracticeTask(`${row[1]}-source-${sourceId}`);
    assert.ok(task?.solution && !reviewReason(task) && canCheckPracticeTask(task), sourceId);
    assert.deepEqual(task.answerParts, fields, sourceId);
    for (const field of fields) {
      for (const expected of field.answers) {
        assert.ok(matchesAnswer(expected, field.answers, field.unit, field.relativeTolerance, field.temperatureKind), sourceId);
      }
      for (const option of field.choices ?? []) {
        assert.equal(matchesAnswer(option, field.answers, field.unit, field.relativeTolerance, field.temperatureKind), field.answers.includes(option), sourceId);
      }
    }
  }
  assert.equal(matchesAnswer('0', ['2.4e-22'], 'кг·м/с', 0.02), false);
  assert.equal(matchesAnswer('2,4e-22 кг·м/с', ['2.4e-22'], 'кг·м/с', 0.02), true);
  assert.equal(matchesAnswer('1,96 °C', ['1.96'], 'К', 0, 'difference'), true);
});

test('quantitative sets use up to 20 tasks per level and rotate independently of qualitative sets', async () => {
  await loadPracticeLiterature();
  assert.equal(literatureSetKey('ohm-8', 'qualitative'), 'phyzix_qualitative_set_ohm-8');
  assert.notEqual(literatureSetKey('ohm-8', 'quantitative'), literatureSetKey('ohm-8', 'qualitative'));
  for (const topic of PRACTICE_TOPICS) {
    const pool = literaturePool(literaturePracticeTasks(topic.id), 'quantitative').filter(isGradableLiteratureTask);
    const initial = currentLiteratureSet(pool);
    const second = restartLiteratureSet(pool, undefined, () => 0.5);
    const third = restartLiteratureSet(pool, second, () => 0.5);
    assert.ok(initial.every(task => task.reference && task.type === 'quantitative'), topic.id);
    assert.equal(new Set(third.current).size, initial.length, topic.id);
    const blocked = new Set([...second.current, ...second.previous]);
    const nextTasks = currentLiteratureSet(pool, third);
    for (const level of literatureLevels) {
      const capacity = Math.min(20, pool.filter(task => literatureLevel(task.difficulty) === level).length);
      const eligible = pool.filter(task => literatureLevel(task.difficulty) === level && !blocked.has(task.id)).length;
      const selected = nextTasks.filter(task => literatureLevel(task.difficulty) === level);
      assert.equal(initial.filter(task => literatureLevel(task.difficulty) === level).length, capacity, topic.id);
      assert.equal(selected.length, capacity, topic.id);
      assert.equal(selected.filter(task => !blocked.has(task.id)).length, Math.min(eligible, selected.length), topic.id);
    }
  }
});

test('thermal sets include scarce levels even when early source pages are mostly easy', async () => {
  await loadPracticeLiterature();
  const pool = literaturePool(literaturePracticeTasks('thermal-8'), 'qualitative').filter(isGradableLiteratureTask);
  const initial = currentLiteratureSet(pool);
  const next = currentLiteratureSet(pool, restartLiteratureSet(pool));
  for (const level of ['hard']) {
    const available = pool.filter(task => literatureLevel(task.difficulty) === level).length;
    assert.ok(available > 0);
    assert.equal(initial.filter(task => literatureLevel(task.difficulty) === level).length, Math.min(20, available));
    assert.equal(next.filter(task => literatureLevel(task.difficulty) === level).length, Math.min(20, available));
  }
});

test('a selected difficulty can be restarted repeatedly without changing the other levels', async () => {
  await loadPracticeLiterature();
  const type = 'quantitative';
  const level = 'hard';
  const hardPool = PRACTICE_TOPICS.map(topic => literaturePool(literaturePracticeTasks(topic.id), type).filter(isGradableLiteratureTask))
    .find(pool => pool.filter(task => literatureLevel(task.difficulty) === level).length > 40);
  assert.ok(hardPool);
  const initial = currentLiteratureSet(hardPool);
  const idList = (tasks: typeof initial, selected: boolean) =>
    tasks.filter(task => (literatureLevel(task.difficulty) === level) === selected).map(task => task.id);
  let saved: ReturnType<typeof restartLiteratureSet> | undefined;
  let outgoing = initial;
  for (let round = 0; round < 4; round++) {
    saved = restartLiteratureSet(hardPool, saved, () => 0.5, level);
    const active = currentLiteratureSet(hardPool, saved);
    assert.deepEqual(idList(active, false), idList(initial, false));
    assert.equal(active.length, initial.length);
    assert.ok(idList(active, true).every(id => !idList(outgoing, true).includes(id)));
    outgoing = active;
  }
});

test('restarts preserve topic and tiers, save the draw, and avoid the last two sets', () => {
  const values = new Map<string, string>();
  const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
  for (const topic of PRACTICE_TOPICS) {
    let selection: PracticeSelection | undefined;
    let older = activePracticeTasks(topic.id);
    const legacyVariant = topic.grade % 2;
    for (let restart = 0; restart < 12; restart++) {
      const prior = activePracticeTasks(topic.id, selection);
      const next = drawPracticeSelection(topic.id, selection, legacyVariant);
      assert.ok(next, topic.id);
      const excluded = new Set([...prior, ...older].map(task => task.condition));
      savePracticeSelection(storage, topic.id, next);
      assert.deepEqual(readPracticeSelections(storage)[topic.id], next);
      const tasks = activePracticeTasks(topic.id, readPracticeSelections(storage)[topic.id]);
      assert.equal(tasks.length, 80, topic.id);
      assert.ok(tasks.every(task => task.acceptableAnswers.length && !task.reference), topic.id);
      assert.equal(prior.length, 80, topic.id);
      assert.ok(prior.every(task => !task.reference && !/^(\[Тема:|В физической системе по теме)/.test(task.condition)), topic.id);
      assert.ok(tasks.every(task => task.reference || !/^(\[Тема:|В физической системе по теме)/.test(task.condition)), topic.id);
      assert.ok(tasks.every(task => !excluded.has(task.condition)), topic.id);
      assert.equal(new Set(tasks.map(task => task.id)).size, tasks.length);
      for (const type of ['qualitative', 'quantitative']) {
        for (const difficulty of ['easy', 'medium', 'hard', 'olympiad']) {
          assert.equal(tasks.filter(task => task.type === type && task.difficulty === difficulty).length, 10, topic.id);
        }
      }
      assert.ok(tasks.every(task => task.topicId === topic.id && task.grade === topic.grade && task.numberInTier <= 10));
      assert.deepEqual(tasks.map(task => task.indexInTopic), tasks.map((_, i) => i + 1));
      older = prior;
      selection = next;
    }
  }
});

test('an existing alternate variant excludes both legacy versions on the first restart', () => {
  const topic = 'archimedes-7';
  const original = activePracticeTasks(topic);
  const alternate = getTasksForTopic(topic, 1);
  const blocked = new Set([...original, ...alternate].map(task => task.condition));
  const selection = drawPracticeSelection(topic, undefined, 1);
  assert.ok(selection);
  assert.ok(activePracticeTasks(topic, selection).every(task => !blocked.has(task.condition)));
});

test('the new reserve has 30 distinct answerable conditions per tier across every topic', () => {
  for (const topic of PRACTICE_TOPICS) {
    const reserve = makePracticeReserve(topic);
    assert.equal(reserve.length, 240);
    assert.equal(new Set(reserve.map(task => task.condition.replace(/[^\p{L}\p{N}]/gu, ''))).size, 240, topic.id);
    assert.ok(reserve.every(task => task.acceptableAnswers[0] && task.hint && task.solution && !task.condition.includes('undefined')), topic.id);
  }
});

test('Ohm sets mix five scenarios in each tier and reject the previous version of the bank', () => {
  const topic = 'ohm-8';
  let selection: PracticeSelection | undefined = { current: ['ohm-8-reserve-quantitative-olympiad-1'], previous: [] };
  for (let i = 0; i < 7; i++) {
    const tasks = activePracticeTasks(topic, selection);
    assert.equal(tasks.length, 80);
    for (const type of ['qualitative', 'quantitative']) {
      for (const difficulty of ['easy', 'medium', 'hard', 'olympiad']) {
        const tier = tasks.filter(task => task.type === type && task.difficulty === difficulty);
        assert.equal(new Set(tier.map(task => task.title)).size, 5);
        assert.ok(tier.every(task => task.id.startsWith('ohm-8-circuit-v2-')));
      }
    }
    const next = drawPracticeSelection(topic, selection);
    assert.ok(next);
    selection = next;
  }
});

test('Ohm olympiad answers satisfy the original circuit conditions', () => {
  const close = (actual: number, expected: number, tolerance = 1e-10) => assert.ok(Math.abs(actual - expected) < tolerance);
  for (let n = 1; n <= 6; n++) {
    const [bridge, share, meter, series, star] = Array.from({ length: 5 }, (_, i) =>
      Number(ohmExercise(5*(n-1)+i, 3).answer));
    close(3*n / (2*n + 3*n), bridge / (4*n + bridge));
    close(share, (1 - 8*n/(24*n))*100, 0.005);
    const loaded = 1/(1/meter + 1/(6*n));
    close(5*n*loaded/(meter+loaded), 2*n);
    close(n/(series+n)**2, 4*n/(series+4*n)**2);
    close((5*n-star)+(7*n-star), 8*n);
  }
});
