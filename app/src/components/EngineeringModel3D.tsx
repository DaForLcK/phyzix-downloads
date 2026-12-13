import { ENGINEERING_INTERACTIONS } from '../data/engineeringInteractions';
import type { EngineeringModel } from '../data/engineeringModels';
import type { EngineeringResult } from '../utils/engineeringPhysics';
import { grade7Scene } from '../utils/grade7Scenes';
import { grade8Scene } from '../utils/grade8Scenes';
import { grade9Scene } from '../utils/grade9Scenes';
import { grade10Scene } from '../utils/grade10Scenes';
import { grade11Scene } from '../utils/grade11Scenes';
import { sceneInput, type Scene, type SceneInput } from '../utils/engineeringSceneKit';
import type { Point } from '../utils/engineeringMesh';

const sceneByGrade = new Map<number, (input: SceneInput) => ViewScene | null>([
  [7, ({ model, values, result, time }) => grade7Scene(model, values, result, time)],
  [8, grade8Scene],
  [9, grade9Scene],
  [10, grade10Scene],
  [11, grade11Scene],
]);

interface ViewScene extends Scene {
  arrow?: { tip: Point; tail: Point; label: string };
}

import { EngineeringViewport3D } from './EngineeringViewport3D';
import HydraulicPress3D from './HydraulicPress3D';

interface Props {
  model: EngineeringModel;
  values: number[];
  result: EngineeringResult;
  time: number;
}

export default function EngineeringModel3D({ model, values, result, time }: Props) {
  if (model.kind === 'hydraulic') {
    return <HydraulicPress3D values={values} canLift={result.readings[1].value >= (model.spec?.load ?? 0)} time={time} />;
  }
  const grade = Number(model.deviceId?.match(/^g(\d+)-/)?.[1]);
  const scene = sceneByGrade.get(grade)?.(sceneInput(model, values, result, time));
  if (!scene) return null;

  return <EngineeringViewport3D
    key={model.deviceId}
    parts={ENGINEERING_INTERACTIONS[model.deviceId!].parts}
    faces={scene.faces}
    arrow={scene.arrow}
    scale={scene.scale ?? (model.kind === 'elevator' ? 42 : 48)}
    label={`Трёхмерная модель. ${model.title}`}
    caption={`${scene.caption} Размеры и время показаны в условном масштабе.`}
    centerHeight={scene.centerHeight ?? (model.kind === 'elevator' ? 1.65 : 1)}
  />;
}
