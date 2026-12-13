import { at, box, cylinder, link, oval, type Face, type Point } from './engineeringMesh';
import { normalizedParameter } from './engineeringMotion';
import type { EngineeringModel } from '../data/engineeringModels';
import type { EngineeringResult } from './engineeringPhysics';

export { at, box, cylinder, link, oval };
export type { Face, Point };
export const steel = '#526e88';
export const blue = '#38bdf8';
export const gold = '#fbbf24';
export const mint = '#34d399';
export const violet = '#a78bfa';
export const red = '#fb7185';
export const dark = '#26374a';

export interface Scene {
  faces: Face[];
  caption: string;
  scale?: number;
  centerHeight?: number;
}

export interface SceneInput {
  model: EngineeringModel;
  values: number[];
  result: EngineeringResult;
  time: number;
  p: (index: number) => number;
}

export function sceneInput(model: EngineeringModel, values: number[], result: EngineeringResult, time: number): SceneInput {
  return { model, values, result, time, p: index => normalizedParameter(model, values, index) };
}

export function loopPath(points: Point[], color: string, thickness = .09): Face[] {
  return points.flatMap((point, i) => link(point, points[(i + 1) % points.length], thickness, color));
}

export function path(points: Point[], color: string, thickness = .09): Face[] {
  return points.slice(1).flatMap((point, i) => link(points[i], point, thickness, color));
}

export function circle(center: Point, rx: number, ry: number, plane: 'xy' | 'xz', color: string, thickness = .085): Face[] {
  return loopPath(Array.from({ length: 24 }, (_, i): Point => {
    const angle = i * Math.PI / 12;
    return [center[0] + rx * Math.cos(angle),
      center[1] + (plane === 'xy' ? ry * Math.sin(angle) : 0),
      center[2] + (plane === 'xz' ? ry * Math.sin(angle) : 0)];
  }), color, thickness);
}

export function flow(start: Point, end: Point, phase: number, count: number, color: string, size = .09): Face[] {
  return Array.from({ length: count }, (_, i) => {
    const t = ((phase + i / count) % 1 + 1) % 1;
    const [x, y, z] = start.map((v, axis) => v + (end[axis] - v) * t);
    return at(box(x, y, size, size, size, color), 0, 0, z);
  }).flat();
}

export function heatColor(level: number): string {
  const t = Math.max(0, Math.min(1, level));
  return '#' + [Math.round(45 + t * 209), Math.round(164 - t * 54), Math.round(224 - t * 161)]
    .map(v => v.toString(16).padStart(2, '0')).join('');
}

export function platform(width = 6, depth = 3.4): Face[] {
  return box(0, -.18, width, .18, depth, dark);
}

export function wheel(x: number, y: number, z: number, radius: number, angle: number): Face[] {
  return [
    ...oval(x, y, z, radius, radius, .17, dark),
    ...link([x, y, z + .18], [x + radius*.78*Math.cos(angle), y + radius*.78*Math.sin(angle), z+.18], .075, blue),
  ];
}
