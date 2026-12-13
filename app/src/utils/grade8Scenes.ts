import { tagPart } from './engineeringMesh';
import { at, box, cylinder, link, oval, circle, path, flow, heatColor, platform, steel, blue, gold, mint, violet, dark } from './engineeringSceneKit';
import type { Scene, SceneInput, Point } from './engineeringSceneKit';

export function grade8Scene({ model, values, result, time, p }: SceneInput): Scene | null {
  const [, transmissionPercent, incidenceDegrees] = values;
  const readings = result.readings.map(r => r.value);
  switch (model.deviceId) {
    case 'g8-1': {
      const warm = heatColor(Math.tanh(readings[2]/80));
      return {
        faces: [...box(0,0,5,.24,3,dark), ...tagPart(circle([0,.26,0],1.22,1.22,'xz',gold,.07), 'p1'),
          ...cylinder(0,.29,1.12,1.03,steel,true), ...tagPart(cylinder(0,.34,.65, .94,warm), 'p3'),
          ...link([.99,.85,0],[1.9,.85,0],.18,steel),
          ...tagPart(circle([0,.28,0],.62+.4*p(0),.62+.4*p(0),'xz',violet,.08), 'p1'),
          ...flow([-2,.28,1.33],[2,.28,1.33],time*(.15+.75*p(0)),4+Math.round(8*(1-p(1))),blue)],
        caption: 'В разрезе видны посуда и зона нагрева. Цвет дна показывает накопленную теплоту, световые метки условно обозначают ток.',
      };
    }
    case 'g8-2': {
      const airColor = heatColor((readings[2]-20)/55);
      const fins = Array.from({ length: 7 }, (_, i) => box(-2+i*.31,.8,.07,.8,.55,steel)).flat();
      return {
        faces: [...platform(), ...tagPart(box(-1.25,.25,2.8,.51,.85,blue), 'p1'), ...tagPart(fins, 'p1'),
          ...tagPart(box(1.65,.2,1.48,1.62,1.15,steel), 'p3'), ...tagPart(circle([1.65,1.03,.6],.57,.57,'xy',dark), 'p3'),
          ...tagPart(link([1.65+.5*Math.cos(time*8),1.03+.5*Math.sin(time*8),.62],[1.65-.5*Math.cos(time*8),1.03-.5*Math.sin(time*8),.62],.16,gold), 'p3'),
          ...tagPart(path([[-1.2,.61,0],[-1.2,.31,.66],[1.65,.31,.66],[1.65,.66,.66]],violet), 'p6'),
          ...flow([-2.4,.48,.49],[.3,.48,1.63],time*(.15+p(0)),6,airColor),
          ...at(box(-.8,.03,1.4,.22,.38,airColor),0,0,1.24)],
        caption: 'Слева внутренний блок, справа наружный. Метки показывают поток воздуха, цвет площадки — изменение температуры.',
      };
    }
    case 'g8-3': {
      const bore = .4+.48*p(1);
      const piston = .9+.51*Math.sin(time*2);
      const hot = heatColor(p(0));
      return {
        faces: [...platform(), ...tagPart(cylinder(-1.6,.05,1.45,.73,hot,true), 'p1'), ...tagPart(cylinder(-1.6,.09,.52,.62,hot), 'p1'),
          ...tagPart(cylinder(.37,.03,1.92,bore,steel,true), 'p3'), ...tagPart(cylinder(.37,piston,piston+.13,bore-.06,blue), 'p3'),
          ...tagPart(link([.37,piston+.13,0],[.37,2.23,0],.11,gold), 'p3'),
          ...tagPart(at(cylinder(.37,.03,1.92,bore*.8,steel,true),0,0,-1.15), 'p3'),
          ...tagPart(at(cylinder(.37,1.8-piston,1.93-piston,bore*.74,blue),0,0,-1.15), 'p3'),
          ...tagPart(link([.37,1.93-piston,-1.15],[.37,2.23,-1.15],.11,gold), 'p3'),
          ...path([[-1.6,1.48,0],[-1.6,1.77,.48],[.37,1.77,.48]],gold),
          ...tagPart(circle([1.9,.87,.28],.76,.76,'xy',steel,.14), 'p10'),
          ...tagPart(link([1.9,.87,.28],[1.9+.7*Math.cos(time*2),.87+.7*Math.sin(time*2),.28],.13,blue), 'p10'),
          ...flow([-1.45,1.76,.48],[.24,1.76,.48],time*.35,3+Math.round(8*p(2)),hot)],
        caption: 'Котёл подаёт пар к двум цилиндрам. Размер камеры показывает объём, цвет — температуру, число меток — количество вещества.',
      };
    }
    case 'g8-4': {
      const w = 1.25+2.6*p(2);
      const left = -w/2, right = w/2;
      const transmission = transmissionPercent/100;
      const glass = transmission > .6 ? '#71cfe3' : transmission > .3 ? '#387b9f' : '#21465e';
      const beams = [-.33,0,.33].flatMap(offset => [
        ...flow([offset*w,1.1,2],[offset*w,1.1,.12],time*.8,4+Math.round(p(0)*7),gold),
        ...flow([offset*w,1.1,-.12],[offset*w,1.1,-2],time*.8,Math.round(transmission*10),blue),
      ]);
      return {
        faces: [...platform(), ...tagPart(box(0,.25,w,1.8,.09,glass), 'p1'),
          ...box(left,.15,.13,2,.17,steel), ...box(right,.15,.13,2,.17,steel),
          ...box(0,.15,w,.12,.17,steel), ...box(0,2.08,w,.12,.17,steel), ...tagPart(beams, 'p6')],
        caption: 'Жёлтые метки идут к стеклу, голубые проходят через него. Площадь меняет размер окна, светопропускание — оттенок стекла и число прошедших меток.',
      };
    }
    case 'g8-5': {
      const color = heatColor((readings[2]-20)/75);
      const level = .32+1.35*p(1);
      return {
        faces: [...platform(4,3), ...tagPart(cylinder(0,.03,2.38,.88,steel,true), 'p1'),
          ...tagPart(cylinder(0,.1,2.17,.71,blue,true), 'p1'), ...tagPart(cylinder(0,.12,level,.59,color), 'p3'),
          ...tagPart(cylinder(0,2.38,2.65,.68,dark), 'p4'), ...tagPart(cylinder(0,2.65,2.76,.52,steel), 'p4'),
          ...flow([.69,1.2,.37],[1.91,1.65,1],time*(.2+.5*p(0)),5,color,.12)],
        centerHeight: 1.38,
        caption: 'Разрез показывает две стенки и зазор между ними. Уровень жидкости соответствует массе, цвет — итоговой температуре.',
      };
    }
    case 'g8-6': {
      const warm = heatColor((readings[2]-20)/90);
      const height = 1.1+.95*p(1);
      const pipes = Array.from({length: 9}, (_,i) => box(-1.7+i*.41,.25,.12,height,.46,steel)).flat();
      return {
        faces: [...platform(), ...tagPart(box(0,.12,3.8,.19,.64,blue), 'p1'), ...tagPart(pipes, 'p2'),
          ...tagPart(box(0,height+.26,3.8,.2,.64,warm), 'p1'), ...tagPart(circle([0,1.13,.57],.67,.67,'xy',dark), 'p4'),
          ...tagPart(link([.6*Math.cos(time*8),1.13+.6*Math.sin(time*8),.59],[-.6*Math.cos(time*8),1.13-.6*Math.sin(time*8),.59],.18,blue), 'p4'),
          ...flow([1.95,1.45,.8],[1.95,.34,-1.1],time*(.25+p(0)),7,warm)],
        caption: 'Трубки и рёбра отводят тепло, вентилятор прогоняет воздух. Цвет верхнего коллектора показывает итоговую температуру.',
      };
    }
    case 'g8-7':
    case 'g8-10': {
      const angle = incidenceDegrees*Math.PI/180;
      const transmitted = !result.meets;
      if (model.deviceId === 'g8-7') {
        const bend = Math.min(.86,Math.tan(angle)*.48);
        return {
          faces: [...platform(), ...box(0,.25,.85,2.35,.64,dark),
            ...box(.53,2.31,1.06,.38,.64,steel), ...box(-.51,.23,1.02,.38,.64,steel),
            ...tagPart(link([-.29,2.18,.41],[.29,2.67,.41],.16,blue), 'p4'),
            ...tagPart(link([-.29,.19,.41],[.29,.68,.41],.16,violet), 'p5'),
            ...tagPart(path([[1.85,2.43+bend,.46],[0,2.43,.46],transmitted ? [-.84,1.85,.46] : [0,.43,.46],[-1.76,.43,.46]],gold,.075), 'p6'),
            ...tagPart(flow([1.85,2.43+bend,.46],[0,2.43,.46],time*.65,5,gold), 'p6')],
          centerHeight: 1.5,
          caption: 'Разрез перископа показывает два отражателя. Луч у первого отражателя помогает увидеть, когда выполняется условие полного отражения.',
        };
      }
      const y = .82, spread = .14+.35*p(2);
      const route: Point[] = Array.from({length:7},(_,i)=>[-2.4+i*.8,y+(i%2?spread:-spread),.42]);
      if (transmitted) route.splice(2,5,[.3,2.02,.42]);
      return {
        faces: [...platform(), ...tagPart(box(0,.28,5.1,.27,.96,steel), 'p1'), ...tagPart(box(0,.55,5.1,.53,.65,'#14536b'), 'p2'),
          ...tagPart(link([-2.5,1.12,.4],[2.5,1.12,.4],.1,blue), 'p1'), ...tagPart(path(route,gold,.08), 'p4'),
          ...tagPart(flow(route[0],route[1],time*.65,6,gold), 'p4')],
        caption: 'Разрез волокна показывает сердцевину и оболочку. Луч остаётся внутри при полном внутреннем отражении; иначе часть света выходит.',
      };
    }
    case 'g8-8': {
      const width = .6+1.35*p(2);
      const color = heatColor(p(0));
      return {
        faces: [...platform(), ...tagPart(box(-1.62,.15,width,1.3,.27,color), 'p1'),
          ...tagPart(box(1.52,.83,1.15,.74,.8,steel), 'p2'), ...box(1.67,.15,.38,.76,.43,dark),
          ...tagPart(oval(.94,1.2,0,.17,.32,.34,blue), 'p4'),
          ...tagPart(at(box(1.58,.99,.6,.4,.05,color),0,0,.42), 'p2'),
          ...flow([-1.62,1.22,.16],[.84,1.22,.16],time*.45,3+Math.round(12*p(1)),color,.12)],
        caption: 'Тепловизор смотрит на поверхность слева. Цвет показывает температуру, число меток — условную интенсивность излучения.',
      };
    }
    case 'g8-9': {
      const warm = heatColor(Math.tanh(readings[2]/60));
      return {
        faces: [...platform(), ...box(0,.32,4.3,.37,1.72,steel),
          ...at(box(.42,.72,1.7,.53,1.12,blue),0,0,-.26),
          ...[-1.44,1.44].flatMap(x=>[-.82,.82].flatMap(z=>oval(x,.36,z,.39,.39,.18,dark))),
          ...tagPart(at(box(-1,.72,1.45,.28,.76,mint),0,0,.36), 'p4'), ...tagPart(at(box(1.1,.72,.86,.38,.58,warm),0,0,.53), 'p5'),
          ...tagPart(flow([-.27,.91,.65],[.68,.91,.65],time*(.25+p(0)),3+Math.round(8*(1-p(1))),gold), 'p6')],
        caption: 'В разрезе видны батарея и нагреватель. Цвет нагревателя показывает накопленную теплоту, метки на проводе условно показывают ток.',
      };
    }
    default: return null;
  }
}
