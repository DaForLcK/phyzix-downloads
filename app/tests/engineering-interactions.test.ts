import test from 'node:test';
import assert from 'node:assert/strict';
import { CURRICULUM_DATA } from '../src/data/curriculumData';
import { ENGINEERING_CATALOG } from '../src/data/engineeringCatalog';
import { ENGINEERING_INTERACTIONS } from '../src/data/engineeringInteractions';
import { evaluateEngineeringModel } from '../src/utils/engineeringPhysics';
import { sceneInput } from '../src/utils/engineeringSceneKit';
import { grade7Scene } from '../src/utils/grade7Scenes';
import { grade8Scene } from '../src/utils/grade8Scenes';
import { grade9Scene } from '../src/utils/grade9Scenes';
import { grade10Scene } from '../src/utils/grade10Scenes';
import { grade11Scene } from '../src/utils/grade11Scenes';

test('every invention has theory links and interactive parts backed by scene geometry', () => {
  const topicIds = new Set(Object.values(CURRICULUM_DATA).flat().map(topic => topic.id));
  const renderers = [grade8Scene, grade9Scene, grade10Scene, grade11Scene];
  assert.deepEqual(Object.keys(ENGINEERING_INTERACTIONS).sort(), ENGINEERING_CATALOG.map(entry => entry.id).sort());

  for (const { id, grade, model } of ENGINEERING_CATALOG) {
    const { topics, parts } = ENGINEERING_INTERACTIONS[id];
    assert.ok(topics.length && topics.every(topic => topicIds.has(topic)), id);
    assert.ok(parts.length >= 2, id);
    assert.equal(new Set(parts.map(part => part.id)).size, parts.length, id);

    if (model.kind === 'hydraulic') continue; // The press builds its cutaway in HydraulicPress3D.
    const values = model.parameters.map(parameter => parameter.value);
    const result = evaluateEngineeringModel(model, values);
    const scene = grade === 7
      ? grade7Scene(model, values, result, 0)
      : renderers[grade - 8](sceneInput(model, values, result, 0));
    assert.ok(scene, id);
    const faceParts = new Set(scene.faces.flatMap(face => face.part ? [face.part] : []));
    assert.deepEqual([...faceParts].sort(), parts.map(part => part.id).sort(), id);
  }
});
