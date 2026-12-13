import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formulaLines } from '../src/utils/formulaLines';

test('formulas occupy separate lines without splitting decimals or parenthesized notes', () => {
  assert.deepEqual(
    formulaLines('B (вектор индукции, Тл), R = 8,314 Дж/(моль·К); P = U·I\nA = P·t'),
    ['B (вектор индукции, Тл)', 'R = 8,314 Дж/(моль·К)', 'P = U·I', 'A = P·t'],
  );
});

test('legacy column separators do not split absolute values', () => {
  assert.deepEqual(formulaLines('F = |q| · v · B  |  E = mc²'), ['F = |q| · v · B', 'E = mc²']);
});

test('every handbook card has a derivation and each new card maps to a topic in its grade', async () => {
  const { CORE_FORMULAS, CURRICULUM_DATA } = await import('../src/data/curriculumData');
  const { FORMULA_DERIVATIONS } = await import('../src/data/formulaDerivations');
  const { additionalFormulas } = await import('../src/data/additionalFormulas');
  const ids = CORE_FORMULAS.map(formula => formula.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(Object.keys(FORMULA_DERIVATIONS).sort(), ids.sort());
  for (const id of ids) {
    const steps = FORMULA_DERIVATIONS[id];
    assert.ok(steps && steps.length >= 2 && steps.every(([explanation]) => explanation.trim()), id);
  }
  for (const { id, grade, topicId } of additionalFormulas) {
    assert.ok(CURRICULUM_DATA[grade].some(topic => topic.id === topicId), id);
  }
});
