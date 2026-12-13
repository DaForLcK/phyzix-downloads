import test from 'node:test';
import assert from 'node:assert/strict';
import { ENGINEERING_CATALOG } from '../src/data/engineeringCatalog';
import { evaluateEngineeringModel } from '../src/utils/engineeringPhysics';
import { sceneInput } from '../src/utils/engineeringSceneKit';
import { grade8Scene } from '../src/utils/grade8Scenes';
import { grade9Scene } from '../src/utils/grade9Scenes';
import { grade10Scene } from '../src/utils/grade10Scenes';
import { grade11Scene } from '../src/utils/grade11Scenes';

test('grades 8–11 have 40 distinct 3D models with finite geometry and responsive controls', () => {
  const renderers = [grade8Scene, grade9Scene, grade10Scene, grade11Scene];
  const failures: string[] = [];
  const silhouettes = new Set<string>();
  for (const { id, grade, model } of ENGINEERING_CATALOG.filter(entry => entry.grade >= 8)) {
    const render = renderers[grade - 8];
    const signature = (values: number[]) => [0, 1.13].map(time => {
      const scene = render(sceneInput(model, values, evaluateEngineeringModel(model, values), time));
      assert.ok(scene?.faces.length, id);
      assert.ok(scene.faces.every(face => face.points.every(point => point.every(Number.isFinite))), id);
      return JSON.stringify(scene.faces);
    }).join('');
    const defaults = model.parameters.map(p => p.value);
    const original = signature(defaults);
    assert.ok(!silhouettes.has(original), id);
    silhouettes.add(original);
    model.parameters.forEach((parameter, index) => {
      const values = [...defaults];
      values[index] = parameter.min;
      const lower = signature(values);
      values[index] = parameter.max;
      if (lower === signature(values)) failures.push(id + ': ' + parameter.label);
    });
    for (let corner = 0; corner < 8; corner++) {
      signature(model.parameters.map((parameter, index) => corner & (1 << index) ? parameter.min : parameter.max));
    }
  }
  assert.equal(silhouettes.size, 40);
  assert.deepEqual(failures, []);
});
