import { ENGINEERING_INTERACTIONS } from '../data/engineeringInteractions';
import { hydraulicMotion } from '../utils/hydraulicMotion';
import { box, cylinder, tagPart } from '../utils/engineeringMesh';
import { EngineeringViewport3D } from './EngineeringViewport3D';

interface Props {
  values: number[];
  canLift: boolean;
  time: number;
}

export default function HydraulicPress3D({ values, canLift, time }: Props) {
  const [force, inputArea, outputArea] = values;
  const { input, output } = hydraulicMotion(inputArea, outputArea, canLift, time);
  // The same length scale applies to both piston strokes and to both cylinder radii.
  const inputRadius = 0.052 * Math.sqrt(inputArea);
  const outputRadius = 0.052 * Math.sqrt(outputArea);
  const inputTop = 1.62 - input * 0.9;
  const outputTop = 1.38 + output * 0.9;
  const left = -2.05;
  const right = 1.75;

  const faces = [
    ...box(0, -0.22, 8, 0.19, 3.8, '#344f6c'),
    ...tagPart(box(-0.15, 0.12, 3.8, 0.18, 0.22, '#0e7490'), 'channel'),
    ...cylinder(left, 0, 1.7, inputRadius + 0.12, '#64748b', true),
    ...cylinder(right, 0, 1.55, outputRadius + 0.12, '#64748b', true),
    ...cylinder(left, 0.02, inputTop, inputRadius, '#0891b2'),
    ...cylinder(right, 0.02, outputTop, outputRadius, '#0891b2'),
    ...tagPart(cylinder(left, inputTop, inputTop + 0.12, inputRadius + 0.04, '#eab308'), 'input'),
    ...tagPart(cylinder(left, inputTop, inputTop + 0.57, 0.08, '#eab308'), 'input'),
    ...tagPart(cylinder(right, outputTop, outputTop + 0.14, outputRadius + 0.04, '#38bdf8'), 'output'),
    ...box(right, outputTop + 0.14, 0.86, 0.45, 0.7, '#a4b9d1'),
  ];

  return <EngineeringViewport3D
    parts={ENGINEERING_INTERACTIONS["g7-5"].parts}
    faces={faces}
    scale={48}
    centerHeight={1.25}
    label="Трёхмерная модель пресса в разрезе"
    arrow={{ tip: [left, inputTop + 0.62, 0], tail: [left, inputTop + 0.82 + force * 0.001, 0] }}
    caption={canLift
      ? 'Жёлтый поршень передаёт давление через жидкость. Ход большого поршня равен ходу малого, умноженному на S₁/S₂. Размеры и время показаны в условном масштабе.'
      : 'Подъём остановлен. Силы на большом поршне недостаточно для груза.'}
    />
}
