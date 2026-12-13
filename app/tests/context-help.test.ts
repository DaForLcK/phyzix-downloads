import test from 'node:test';
import assert from 'node:assert/strict';
import { ENGINEERING_INTERACTIONS } from '../src/data/engineeringInteractions';
import { ENGINEERING_CATALOG } from '../src/data/engineeringCatalog';
import { getTasksForTopic } from '../src/data/practiceTaskBank';
import { deviceHelp, modelHelp, practiceHelp } from '../src/utils/contextHelp';
import { evaluateEngineeringModel } from '../src/utils/engineeringPhysics';

test('catalog helper uses each device and live model readings', () => {
  for (const entry of ENGINEERING_CATALOG) {
    const model = entry.model;
    const parts = deviceHelp(entry).find(option => option.id === 'parts')!.content;
    for (const part of ENGINEERING_INTERACTIONS[entry.id].parts) {
      assert.ok(parts.includes(part.name) && parts.includes(part.description), entry.id);
    }
    assert.ok(deviceHelp(entry).find(option => option.id === 'laws')?.content.includes(entry.gradeLaws[0].name));
    const defaults = model.parameters.map(parameter => parameter.value);
    const initial = modelHelp(model, defaults, evaluateEngineeringModel(model, defaults));
    assert.match(initial.find(option => option.id === 'compare')!.content, /совпадают/);
    const values = model.parameters.map(parameter => parameter.value === parameter.min ? parameter.max : parameter.min);
    const result = evaluateEngineeringModel(model, values);
    const changed = modelHelp(model, values, result);
    assert.ok(changed.find(option => option.id === 'readings')?.content.includes(result.formula));
    for (const parameter of model.parameters) {
      assert.ok(changed.find(option => option.id === 'controls')?.content.includes(parameter.label));
    }
  }
});

test('practice helper offers retry feedback without PDF instructions', () => {
  const task = getTasksForTopic('archimedes-7').find(task => task.type === 'quantitative')!;
  assert.ok(practiceHelp(task, false).some(option => option.content === task.hint));
  assert.ok(practiceHelp(task, true).some(option => option.id === 'retry'));
  assert.ok(practiceHelp({ ...task, reference: { title: 'Сборник', page: 12, excerptOnly: true, preliminary: false } }, false)
    .every(option => !option.content.includes('PDF') && option.id !== 'verify'));
});
