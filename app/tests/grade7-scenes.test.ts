import test from 'node:test';
import assert from 'node:assert/strict';
import { ENGINEERING_MODELS } from '../src/data/engineeringModels';
import { evaluateEngineeringModel } from '../src/utils/engineeringPhysics';
import { grade7Scene } from '../src/utils/grade7Scenes';

test('all nine new 3D scenes are distinct and react to each physical control', () => {
  const signatures = new Set<string>();
  for (const [id, model] of Object.entries(ENGINEERING_MODELS)) {
    if (!id.startsWith('g7-') || model.kind === 'hydraulic') continue;
    const scene = (values: number[]) => grade7Scene(model, values, evaluateEngineeringModel(model, values), 0);
    const values = model.parameters.map(parameter => parameter.value);
    const initial = scene(values);
    assert.ok(initial, id);
    assert.ok(initial.faces.length > 0, id);
    const signature = JSON.stringify([initial.faces, initial.arrow]);
    assert.ok(!signatures.has(signature), id);
    signatures.add(signature);
    model.parameters.forEach((parameter, index) => {
      const changed = [...values];
      changed[index] = values[index] === parameter.max ? parameter.min : parameter.max;
      const updated = scene(changed);
      assert.ok(updated, id);
      assert.ok(updated.faces.every(face => face.points.every(point => point.every(Number.isFinite))), id);
      assert.notEqual(JSON.stringify([updated.faces, updated.arrow]), signature, id + ' ' + parameter.label);
    });
  }
  assert.equal(signatures.size, 9);
});
