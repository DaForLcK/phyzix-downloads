import type { EngineeringPart } from '../data/engineeringInteractions';
import { useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import type { Face, Point } from '../utils/engineeringMesh';

const initialView = { azimuth: 0.35, elevation: 0.36 };
const turn = Math.PI / 8;
const dragThreshold = 5;

interface Props {
  parts: readonly EngineeringPart[];
  faces: Face[];
  label: string;
  caption: string;
  scale?: number;
  centerHeight?: number;
  arrow?: { tip: Point; tail: Point; label?: string };
}

export function EngineeringViewport3D({ faces, label, caption, scale = 48, centerHeight = 1, arrow, parts }: Props) {
  const [selectedPart, setSelectedPart] = useState<string | null>(null);
  const selected = parts.find(part => part.id === selectedPart);
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{
    x: number;
    y: number;
    pointerId: number;
    part: string | null;
    rotating: boolean;
  } | null>(null);
  const hitAreas = useRef<{ outline: Path2D; part?: string }[]>([]);
  const [{ azimuth, elevation }, setView] = useState(initialView);

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    const cosAzimuth = Math.cos(azimuth);
    const sinAzimuth = Math.sin(azimuth);
    const cosElevation = Math.cos(elevation);
    const sinElevation = Math.sin(elevation);
    const project = ([x, y, z]: Point) => {
      const horizontal = x * cosAzimuth - z * sinAzimuth;
      const depth = x * sinAzimuth + z * cosAzimuth;
      const height = y - centerHeight;
      return {
        x: 400 + scale * horizontal,
        y: 200 - scale * (height * cosElevation - depth * sinElevation),
        depth: depth * cosElevation + height * sinElevation,
      };
    };

    ctx.fillStyle = '#081223';
    ctx.fillRect(0, 0, 800, 400);
    const projected = faces.map(({ points, color, part }) => {
      const vertices = points.map(project);
      return { vertices, color, part, depth: vertices.reduce((sum, point) => sum + point.depth, 0) / vertices.length };
    });
    projected.sort((a, b) => a.depth - b.depth);
    hitAreas.current = [];
    for (const { vertices, color, part } of projected) {
      const outline = new Path2D();
      outline.moveTo(vertices[0].x, vertices[0].y);
      for (const vertex of vertices.slice(1)) outline.lineTo(vertex.x, vertex.y);
      outline.closePath();
      const selected = part !== undefined && part === selectedPart;
      ctx.fillStyle = selected ? '#fde68a' : color;
      ctx.fill(outline);
      ctx.strokeStyle = selected ? '#f59e0b' : color;
      ctx.lineWidth = selected ? 1.2 : 0.75;
      ctx.stroke(outline);
      hitAreas.current.push({ outline, part });
    }

    if (arrow) {
      const tip = project(arrow.tip);
      const tail = project(arrow.tail);
      const direction = Math.atan2(tip.y - tail.y, tip.x - tail.x);
      if (Math.hypot(tip.x - tail.x, tip.y - tail.y) > 5) {
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        ctx.lineTo(tip.x, tip.y);
        for (const offset of [-0.55, 0.55]) {
          ctx.moveTo(tip.x, tip.y);
          ctx.lineTo(tip.x - 11 * Math.cos(direction + offset), tip.y - 11 * Math.sin(direction + offset));
        }
        ctx.stroke();
      }
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 16px system-ui';
      ctx.fillText(arrow.label ?? 'F₁', Math.min(tail.x + 10, 764), Math.max(19, tail.y + 5));
    }
  }, [azimuth, elevation, faces, scale, centerHeight, arrow, selectedPart]);

  const rotate = (horizontal: number, vertical: number) => {
    setView(previous => ({
      azimuth: (previous.azimuth + horizontal) % (2 * Math.PI),
      elevation: (previous.elevation + vertical) % (2 * Math.PI),
    }));
  };

  const rotateByDrag = (event: PointerEvent<HTMLCanvasElement>) => {
    const gesture = drag.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    const deltaX = event.clientX - gesture.x;
    const deltaY = event.clientY - gesture.y;
    if (!gesture.rotating && Math.hypot(deltaX, deltaY) < dragThreshold) return;
    gesture.rotating = true;
    gesture.x = event.clientX;
    gesture.y = event.clientY;
    rotate(deltaX * 0.012, deltaY * 0.012);
  };

  const partAtPointer = (event: PointerEvent<HTMLCanvasElement>) => {
    const surface = event.currentTarget;
    const bounds = surface.getBoundingClientRect();
    const x = (event.clientX - bounds.left - surface.clientLeft) * surface.width / surface.clientWidth;
    const y = (event.clientY - bounds.top - surface.clientTop) * surface.height / surface.clientHeight;
    const ctx = surface.getContext('2d');
    for (let index = hitAreas.current.length - 1; index >= 0; index--) {
      const { outline, part } = hitAreas.current[index];
      if (ctx?.isPointInPath(outline, x, y)) return part ?? null;
    }
    return null;
  };

  const finishPointer = (event: PointerEvent<HTMLCanvasElement>) => {
    const gesture = drag.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    drag.current = null;
    if (!gesture.rotating && Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) < dragThreshold) {
      setSelectedPart(gesture.part);
    }
  };
  const buttonClass = 'rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800';

  return (
    <div className="space-y-3">
      <figure className="space-y-3">
        <canvas
          ref={canvas}
          width={800}
          height={400}
          role="img"
          aria-label={label}
          className="block w-full rounded-xl border border-slate-800 cursor-grab active:cursor-grabbing touch-none"
          onPointerDown={event => {
            if (event.button !== 0 || !event.isPrimary) return;
            drag.current = {
              x: event.clientX,
              y: event.clientY,
              pointerId: event.pointerId,
              part: partAtPointer(event),
              rotating: false,
            };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={rotateByDrag}
          onPointerUp={finishPointer}
          onLostPointerCapture={() => { drag.current = null; }}
        />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Поворот модели">
          <button className={buttonClass} onClick={() => rotate(-turn, 0)}>Влево</button>
          <button className={buttonClass} onClick={() => rotate(turn, 0)}>Вправо</button>
          <button className={buttonClass} onClick={() => rotate(0, turn)}>Вверх</button>
          <button className={buttonClass} onClick={() => rotate(0, -turn)}>Вниз</button>
          <button className={buttonClass} onClick={() => setView(initialView)}>Исходный ракурс</button>
        </div>
        <figcaption className="text-xs leading-relaxed text-slate-400">
          {caption}
        </figcaption>
      </figure>
      <section aria-label="Детали модели" className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Выбор детали">
          {parts.map(part => (
            <button key={part.id} type="button" aria-pressed={selectedPart === part.id}
              className={`${buttonClass} aria-pressed:border-sky-500 aria-pressed:bg-sky-600 aria-pressed:text-white`}
              onClick={() => setSelectedPart(part.id)}>
              {part.name}
            </button>
          ))}
        </div>
        <p role="status" className="text-xs leading-relaxed text-slate-300">
          {selected ? <><strong>{selected.name}. </strong>{selected.description}</> : 'Нажмите на деталь модели или выберите её кнопкой.'}
        </p>
      </section>
    </div>
  );
}
