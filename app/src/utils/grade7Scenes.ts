import { tagPart } from './engineeringMesh';
import type { EngineeringModel } from '../data/engineeringModels';
import type { EngineeringResult } from './engineeringPhysics';
import { normalizedParameter } from './engineeringMotion';
import { at, box, cylinder, link, oval, type Face, type Point } from './engineeringMesh';

const steel = '#52718e';
const blue = '#38bdf8';
const amber = '#eab308';

interface Scene {
  faces: Face[];
  caption: string;
  arrow?: { tip: Point; tail: Point; label: string };
}

export function grade7Scene(model: EngineeringModel, values: number[], result: EngineeringResult, time: number): Scene | null {
  const [a,b,c] = values;
  const p = (index: number) => normalizedParameter(model, values, index);
  const [first,second,third] = result.readings.map(reading => reading.value);
  const phase = (1-Math.cos(time*1.8))/2;
  const base = box(0,-.16,6,.16,3.4,'#334155');

  switch (model.deviceId) {
    case 'g7-1':
    case 'g7-6':
    case 'g7-10': {
      const isDock = model.deviceId === 'g7-10';
      const lift = Math.tanh((first-second)/Math.max(1,second)*8);
      const y = 1.45 - .72*p(2) + .6*lift*phase;
      const size = .68 + .61*p(1);
      const ballast = at(box(0,y-.42,.86,.13+.48*p(0),.63,amber),0,0,.82);
      const water = box(0,-.15,7,.12,4,p(2) < .33 ? '#257fa3' : p(2) < .66 ? '#164e63' : '#123354');
      if (isDock) return {
        faces: [...water, ...tagPart(box(0,y-.35,4.9*size,.24,2.5,steel), 'p1'),
          ...tagPart(at(box(0,y-.12,4.9*size,.8,.38,steel),0,0,1.1), 'p1'),
          ...tagPart(at(box(0,y-.12,4.9*size,.8,.38,steel),0,0,-1.1), 'p1'),
          ...tagPart(oval(0,y+.2,0,1.65,.36,.65,blue), 'p4'), ...tagPart(box(.3,y+.36,.7,.38,.65,'#cbd5e1'), 'p4'), ...tagPart(ballast, 'p6')],
        caption: 'Боковые стенки и палуба образуют док. Меняйте балласт и вытесняемый объём, чтобы увидеть подъём или погружение.',
      };
      if (model.deviceId === 'g7-6') return {
        faces: [...water, ...tagPart(oval(0,y+.57,0,1.75*size,.4,.7,steel), 'p1'),
          ...link([0,y+.4,0],[0,y-.15,0],.22,steel),
          ...tagPart(oval(0,y-.17,0,.54,.54,.54,amber), 'p3'),
          ...tagPart(oval(.14,y-.14,.46,.18,.18,.09,blue), 'p3'), ...tagPart(ballast, 'p5')],
        caption: 'Поплавок расположен над сферической кабиной. Балласт меняет вес, а глубина — давление воды и положение аппарата на схеме.',
      };
      return {
        faces: [...water, ...tagPart(oval(0,y,0,1.8*size,.55,.66,steel), 'p1'),
          ...tagPart(box(.15,y+.38,.65,.3,.55,'#cbd5e1'), 'p1'), ...tagPart(oval(.62,y,.57,.24,.24,.12,blue), 'p3'),
          ...oval(-1.65*size,y,0,.32,.37,.12,amber), ...tagPart(ballast, 'p5')],
        caption: 'Объём корпуса влияет на силу Архимеда, масса с балластом — на вес. Глубина задаёт давление и положение аппарата.',
      };
    }
    case 'g7-2': {
      const width = .85 + 1.8*p(1);
      const clearance = third >= -1e-8 ? .23 + .55*Math.tanh(Math.max(0,third)/(a*10)) : 0;
      const y = .27 + clearance;
      const airColor = p(2) < .33 ? '#38bdf8' : p(2) < .66 ? '#22d3ee' : '#67e8f9';
      const airJets = [-1.25,0,1.25].flatMap(x => [-1,1].flatMap(side => {
        const edge = side*width/2;
        const length = .16+.95*p(2);
        const drift = .03*Math.sin(time*5+x);
        return link([x,.15,edge],[x+drift,.075,edge+side*length],.055+.065*p(2),airColor);
      }));
      return {
        faces: [...base, ...tagPart(box(0,clearance,3.8,.27,width,'#14546d'), 'p1'), ...tagPart(box(0,y,4,.32,width+.2,steel), 'p2'),
          ...tagPart(box(-.58,y+.32,1.45,.62,1.02,blue), 'p2'), ...box(.45,y+.33,.53,.16+.66*p(0),.6,amber),
          ...tagPart(box(1.15,y+.32,.4,.9,.94,steel), 'p5'), ...tagPart(airJets, 'p1'),
          ...tagPart(link([1.39,y+.77+.38*Math.cos(time*7),.38*Math.sin(time*7)],[1.39,y+.77-.38*Math.cos(time*7),-.38*Math.sin(time*7)],.13,amber), 'p5')],
        arrow: {tip:[.45,y+1.14,.3], tail:[.45,y+1.48+.72*p(0),.3], label:'mg'},
        caption: clearance > 0 ? 'Подушка удерживает судно. Масса меняет груз и стрелку веса, площадь — ширину юбки, давление — длину голубых струй.' : 'Судно стоит на опоре. Масса меняет груз и стрелку веса, площадь — ширину юбки, давление — длину голубых струй.',
      };
    }
    case 'g7-3': {
      const angle = .35*Math.sin(time*1.7);
      const end = (length: number): Point => [length*Math.cos(angle),1.65+length*Math.sin(angle),0];
      const left = end(-.55-1.45*p(1));
      const right = end(.48+1.25*p(2));
      return {
        faces: [...base, ...box(0,0,.36,1.65,.66,steel), ...tagPart(link(left,right,.19,amber), 'p2'),
          ...tagPart(oval(0,1.65,0,.18,.18,.21,blue), 'p1'), ...tagPart(link(right,[right[0],right[1]-.85,.25],.18,steel), 'p4'),
          ...tagPart(at(box(right[0],right[1]-.92,.65,.14,.52,blue),0,0,.25), 'p4'),
          ],
        arrow: { tip:left, tail:[left[0],left[1]+.35+1.1*p(0),0], label:'F₁' },
        caption: 'Показано одно рычажное звено. Ползунки меняют длины плеч и усилие привода.',
      };
    }
    case 'g7-4': {
      const inlet = .2+1.22*p(1);
      const particles = Array.from({length: 4 + Math.round(12*p(2))}, (_,i) => {
        const progress = (time*(.28+p(2)) + i/(4 + Math.round(12*p(2))))%1;
        return at(box(-1.75+2.6*progress,.35+.24*progress,.095,.095,.095,amber),0,0,1.22*(1-progress));
      }).flat();
      return {
        faces: [...base, ...cylinder(0,.12,.72,1.42,steel,true),
          ...tagPart(at(box(-1.2,.22,1.15,.26,inlet,blue),0,0,1.22), 'p2'), ...tagPart(box(.66,.27,.76,.48,.8,'#a6c7d8'), 'p3'),
          ...tagPart(cylinder(.22,.34,.55,.37,'#0891b2'), 'p4'),
          ...tagPart(link([.22+.33*Math.cos(time*8),.59,.33*Math.sin(time*8)],[.22-.33*Math.cos(time*8),.59,-.33*Math.sin(time*8)],.09,blue), 'p4'),
          ...at(box(-1.75,.04,.24,.14+1.18*p(0),.28,'#0e7490'),0,0,.73), ...particles],
        caption: 'В разрезе видны вход, вентилятор и контейнер. Площадь меняет ширину входа, расход — число и скорость частиц, перепад давления — высоту голубой отметки у входа.',
      };
    }
    case 'g7-7': {
      const y = 1.45 + .9*Math.tanh(first)*phase;
      const weightY = 3.1-y;
      const frame = [-1.55,1.55].flatMap(x => [-.72,.72].flatMap(z => at(box(x,0,.12,3.35,.12,steel),0,0,z)));
      return {
        faces: [...base, ...frame, ...box(0,3.35,3.4,.15,1.6,steel),
          ...tagPart(box(-.53,y-.4,1.2,.85,1.05,blue), 'p3'),
          ...tagPart(at(box(-.53,y-.3,.75,.16+.55*p(0),.38,amber),0,0,.6), 'p3'),
          ...tagPart(box(.91,weightY-.25,.49,.24+.71*p(1),.62,amber), 'p5'),
          ...tagPart(link([-.53,y+.45,0],[-.53,3.35,0],.055,steel), 'p6'),
          ...tagPart(link([.91,weightY+.5,0],[.91,3.35,0],.055,steel), 'p6'),
          ...tagPart(link([-.53,3.35,0],[.91,3.35,0],.055,steel), 'p6'),
          ...tagPart(box(0,3.55,.42+.55*p(2),.16,.46,blue), 'p6')],
        arrow: {tip:[0,3.64,0],tail:[-.33-1.1*p(2),3.64,0],label:'F'},
        caption: 'Кабина и противовес движутся в разные стороны. Знак ускорения определяется их массами и силой привода.',
      };
    }
    case 'g7-8': {
      const speed = Math.max(0,Math.tanh(third/1400));
      const x = .85*Math.sin(time*speed);
      const radius = .4+.14*p(1);
      const tireWidth = .15+.52*p(1);
      const wheels = [-1.05,1.05].flatMap(axle => [-.85,.85].flatMap(z => [
        ...oval(x+axle,radius-.08,z,radius,radius-.08,tireWidth,'#25374a'),
        ...oval(x+axle+.23*Math.cos(time*speed*4),radius-.08+.23*Math.sin(time*speed*4),z+Math.sign(z)*tireWidth,.11,.11,.07,blue),
      ]));
      return {
        faces: [...base, ...tagPart(box(x,.67,2.9,.46,1.46,steel), 'p1'), ...tagPart(box(x-.3,1.13,1.3,.52,1.28,blue), 'p1'),
          ...tagPart(box(x+.83,1.15,.65,.17+.63*p(0),.76,amber), 'p3'), ...tagPart(wheels, 'p4')],
        arrow: {tip:[x+1.85+.95*p(2),.83,.9],tail:[x+1.45,.83,.9],label:'F'},
        caption: 'Ширина шин показывает изменение площади опоры. Масса меняет размер груза, тяга определяет движение при заданном сопротивлении.',
      };
    }
    case 'g7-9': {
      const displacement = .51*Math.tanh(second/18)*(.85+.15*(1-Math.exp(-2*time)));
      const radius = .28+.83*p(1);
      const points: Point[] = Array.from({length:33},(_,i) => {
        const angle = i*Math.PI/2;
        return [.22*Math.cos(angle),1.3+i/32*(1.03-displacement),.22*Math.sin(angle)];
      });
      return {
        faces: [...base, ...cylinder(0,.02,.65,1.13,steel,true), ...tagPart(cylinder(0,.68+displacement,.81+displacement,radius,blue), 'p2'),
          ...tagPart(link([0,.81+displacement,0],[0,1.3,0],.14,amber), 'p3'),
          ...tagPart(points.slice(1).flatMap((end,i)=>link(points[i],end,.036+.105*p(2),amber)), 'p3'),
          ...box(0,2.42,.68,.2,.7,steel), ...tagPart(link([0,1.42,.94],[1.05*Math.cos(displacement*3),1.42+Math.sin(displacement*3),.94],.08,blue), 'p6'),
          ...at(box(-1.45,.05,.16,.35+1.05*p(0),.28,'#0891b2'),0,0,.35)],
        caption: 'Давление смещает голубую мембрану. Её площадь и жёсткость пружины определяют деформацию и отклонение указателя.',
      };
    }
    default: return null;
  }
}


