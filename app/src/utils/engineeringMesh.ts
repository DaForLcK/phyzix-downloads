export type Point = [number, number, number];
export type Face = { points: Point[]; color: string; part?: string };

export function cylinder(x: number, low: number, high: number, radius: number, color: string, cutaway = false): Face[] {
  const faces: Face[] = [];
  const segments = 32;
  for (let i = 0; i < segments; i++) {
    // Open the front quarter so the working fluid remains visible.
    if (cutaway && i >= 4 && i < 12) continue;
    const angle = i * Math.PI * 2 / segments;
    const next = (i + 1) * Math.PI * 2 / segments;
    const point = (a: number, y: number): Point => [x + radius * Math.cos(a), y, radius * Math.sin(a)];
    faces.push({
      points: [point(angle, low), point(next, low), point(next, high), point(angle, high)],
      color: i < 16 ? color : color + 'b8',
    });
    if (!cutaway) {
      faces.push({ points: [[x, high, 0], point(angle, high), point(next, high)], color });
      faces.push({ points: [[x, low, 0], point(next, low), point(angle, low)], color });
    }
  }
  return faces;
}

export function box(x: number, y: number, width: number, height: number, depth: number, color: string): Face[] {
  const a: Point = [x-width/2,y,-depth/2], b: Point = [x+width/2,y,-depth/2];
  const c: Point = [x+width/2,y,depth/2], d: Point = [x-width/2,y,depth/2];
  const top = ([px,py,pz]: Point): Point => [px,py+height,pz];
  return [
    { points: [top(a),top(b),top(c),top(d)], color },
    { points: [a,b,c,d], color: '#263a54' },
    ...[[a,b],[b,c],[c,d],[d,a]].map(([left,right], index) => ({
      points: [left,right,top(right),top(left)], color: index % 2 ? '#263a54' : '#405c79',
    })),
  ];
}

export function at(faces: Face[], x: number, y: number, z: number): Face[] {
  return faces.map(face => ({
    color: face.color,
    points: face.points.map(([px, py, pz]): Point => [px + x, py + y, pz + z]),
  }));
}

export function oval(x: number, y: number, z: number, rx: number, ry: number, rz: number, color: string): Face[] {
  const rings = 8;
  const sides = 16;
  const surface = (ring: number, side: number): Point => {
    const latitude = Math.PI * (ring / rings - 0.5);
    const longitude = side * 2 * Math.PI / sides;
    return [
      x + rx * Math.cos(latitude) * Math.cos(longitude),
      y + ry * Math.sin(latitude),
      z + rz * Math.cos(latitude) * Math.sin(longitude),
    ];
  };
  const faces: Face[] = [];
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < sides; j++) {
      faces.push({
        points: [surface(i,j), surface(i,j+1), surface(i+1,j+1), surface(i+1,j)],
        color: i >= 4 && j < 12 ? color : color + 'bf',
      });
    }
  }
  return faces;
}

export function link(start: Point, end: Point, thickness: number, color: string): Face[] {
  const [x,y,z] = start;
  const [dx,dy,dz] = end.map((value, index) => value - start[index]);
  const length = Math.hypot(dx,dy,dz);
  if (!length) return [];
  const yaw = Math.atan2(dz,dx);
  const pitch = Math.atan2(dy, Math.hypot(dx,dz));
  return box(length/2,-thickness/2,length,thickness,thickness,color).map(face => ({
    color: face.color,
    points: face.points.map(([px,py,pz]): Point => {
      const horizontal = px*Math.cos(pitch)-py*Math.sin(pitch);
      return [
        x+horizontal*Math.cos(yaw)-pz*Math.sin(yaw),
        y+px*Math.sin(pitch)+py*Math.cos(pitch),
        z+horizontal*Math.sin(yaw)+pz*Math.cos(yaw),
      ];
    }),
  }));
}


export function tagPart(faces: Face[], part: string): Face[] {
  return faces.map(face => ({ ...face, part }));
}
