import { tagPart } from './engineeringMesh';
import { at, box, cylinder, link, oval, circle, path, flow, platform, wheel, steel, blue, gold, mint, violet, red, dark } from './engineeringSceneKit';
import type { Scene, SceneInput, Point } from './engineeringSceneKit';

export function grade9Scene({ model, values, result, time, p }: SceneInput): Scene | null {
  const [, , phaseShift] = values;
  const [first,second,third] = result.readings.map(r=>r.value);
  switch (model.deviceId) {
    case 'g9-1': {
      const y = .24 + Math.max(0,Math.tanh(third/15))*1.3*(1-Math.exp(-time));
      const plume = .35+.9*p(2);
      return {
        faces: [...platform(4,3), ...tagPart(cylinder(0,y+.42,y+2.34,.38,steel), 'p1'), ...tagPart(oval(0,y+2.37,0,.38,.45,.38,blue), 'p1'),
          ...tagPart([-1,1].flatMap(side => [
            ...box(side*.5,y+.3,.31,1.2+.3*p(0),.31,steel),
            ...oval(side*.5,y+1.55+.3*p(0),0,.16,.27,.16,blue),
          ]), 'p1'),
          ...tagPart(cylinder(0,y+.23,y+.45,.25,dark), 'p4'),
          ...tagPart(flow([0,y+.23,.05],[0,y+.23-plume,.05],time*(.4+p(2)),3+Math.round(8*p(1)),gold,.13), 'p4')],
        centerHeight: 1.7, scale: 43,
        caption: 'Метки выхлопа показывают расход и скорость газа. Когда тяга превышает вес, ступень поднимается.',
      };
    }
    case 'g9-2': {
      const u = Math.min(1,(time%5)/(1+3*p(2)));
      const x = -1.25 + (1.2+1.8*p(1))*(2*u-u*u);
      return {
        faces: [...platform(7,3), ...tagPart(wheel(x-.75,.31,.22,.3,x*4), 'p1'), ...tagPart(wheel(x+.75,.31,.22,.3,x*4), 'p1'),
          ...box(x,.34,1.62,.14,.54,steel), ...link([x+.75,.4,0],[x+.58,1.78,0],.14,blue),
          ...link([x+.58,1.78,-.35],[x+.58,1.78,.35],.12,blue),
          ...tagPart(at(box(x,.49,.63,.19+.51*p(0),.43,gold),0,0,.14), 'p6'),
          ...tagPart(at(box(x-.24,.44,.26+.54*u,.11,.21,mint),0,0,.44), 'p7')],
        caption: 'Метка на колесе замедляется вместе с самокатом. Груз показывает массу; зелёная метка обозначает передачу энергии при торможении.',
      };
    }
    case 'g9-3': {
      const arch: Point[] = Array.from({length:17},(_,i)=> {
        const angle = i*Math.PI/16;
        return [1.39*Math.cos(angle),1.22+1.18*Math.sin(angle),0];
      });
      const waves = [0,.45,.9].flatMap((z,i) => path(Array.from({length:41},(_,j):Point => {
        const x = -2.1+j*.105;
        const angle = x*(2.2+3.8*p(1))-time*3;
        const signal = Math.sin(angle), opposite = Math.sin(angle+phaseShift*Math.PI/180);
        return [x,.35+(.12+.33*p(0))*[signal,opposite,(signal+opposite)/2][i],z+.52];
      }),[blue,gold,mint][i],.048));
      return {
        faces: [...platform(), ...path(arch,steel,.23),
          ...tagPart([-1.4,1.4].flatMap(x=>oval(x,1.05,0,.31,.52,.43,blue)), 'p2'), ...tagPart(waves, 'p3')],
        caption: 'Голубая линия — шум, жёлтая — противошум, зелёная — их сумма. При сдвиге 180° одинаковые волны гасят друг друга.',
      };
    }
    case 'g9-4': {
      const y = .95+.65*Math.tanh(third/6)*(1-Math.exp(-time));
      const rotors = [-1.45,1.45].flatMap(x=>[-.98,.98].flatMap(z=> {
        const angle = time*(5+9*p(1));
        return [...link([0,y,0],[x,y,z],.13,steel),
          ...oval(x,y,z,.2,.18,.2,blue),
          ...link([x+.52*Math.cos(angle),y+.16,z+.52*Math.sin(angle)],[x-.52*Math.cos(angle),y+.16,z-.52*Math.sin(angle)],.1,gold)];
      }));
      return {
        faces: [...platform(), ...tagPart(box(0,y-.15,.87,.3,.65,blue), 'p1'),
          ...tagPart(at(box(0,y-.37,.5,.12+.38*p(0),.42,gold),0,0,.22), 'p1'), ...tagPart(rotors, 'p3'),
          ...tagPart(flow([1.45,y-.12,.98],[1.45,y-.6,.98],time*(.2+.7*p(1)),4,mint), 'p3'),
          ...at(box(0,.13,.35+2.5*p(2),.085,.19,violet),0,0,1.36)],
        caption: 'Масса меняет груз под корпусом, тяга — движение винтов. Фиолетовая полоска показывает время действия тяги.',
      };
    }
    case 'g9-5': {
      const elapsed = time%4;
      const u = Math.min(1,elapsed/(.55+2.2*p(2)));
      const x = -.66+(.34+.7*p(1))*(2*u-u*u);
      const bag = .21+.57*Math.sin(Math.PI*u/2);
      return {
        faces: [...platform(), ...box(-1.36,.24,1.38,.26,1.25,steel), ...box(-1.92,.5,.2,1.45,1.25,steel),
          ...box(1.75,.28,.54,1.57,1.52,dark), ...tagPart(oval(1.4,1.17,0,bag,.43+bag*.43,.51,blue), 'p4'),
          ...tagPart(oval(x,1.49,0,.25+.11*p(0),.29+.12*p(0),.23+.12*p(0),gold), 'p5'),
          ...tagPart(link([x,1.22,0],[x-.43,.59,0],.32,gold), 'p5'), ...tagPart(link([x-.43,.59,0],[x+.31,.49,0],.22,gold), 'p5')],
        caption: 'Подушка увеличивает время остановки. При той же массе и скорости более длительная остановка уменьшает среднее усилие.',
      };
    }
    case 'g9-6': {
      const frameX = .23*Math.sin(time*(2+6*p(1)));
      const relative = .34*Math.tanh(first/2)*Math.sin(time*(2+6*p(1))-.9);
      const spring: Point[] = Array.from({length:25},(_,i)=>[frameX+relative+.14*Math.cos(i*Math.PI/2),1.3+i/24*.91,.14*Math.sin(i*Math.PI/2)]);
      const trace: Point[] = Array.from({length:42},(_,i)=>[-2+i*.1,.2+.15*Math.tanh(first)*Math.sin(i*.25+time*3),1.23]);
      return {
        faces: [...platform(), ...tagPart(box(frameX,.12,2.4,.2,1.15,steel), 'p1'),
          ...tagPart(box(frameX-1.12,.33,.13,1.88,.16,steel), 'p1'), ...tagPart(box(frameX+1.12,.33,.13,1.88,.16,steel), 'p1'),
          ...tagPart(box(frameX,2.22,2.38,.15,.19,steel), 'p1'), ...tagPart(path(spring,gold,.05+.07*p(0)), 'p5'),
          ...tagPart(box(frameX+relative,1.02,.52,.35,.46,blue), 'p6'), ...path(trace,mint,.05),
          ...at(box(1.48,.17,.14,.21+.91*p(2),.24,violet),0,0,.85)],
        caption: 'Основание движется, груз на пружине смещается относительно рамы. Зелёная линия показывает отклик, фиолетовая метка — затухание.',
      };
    }
    case 'g9-7': {
      const target = .34+1.2*p(1);
      const echo = result.meets;
      return {
        faces: [...platform(), ...box(0,.11,4.9,.28,1.55,steel), ...box(0,.39,4.9,.56,1.35,'#b26e89'),
          ...tagPart(box(-1.64,1.04,.77,.46,.83,blue), 'p3'), ...tagPart(link([-1.64,1.5,0],[-2.08,2.23,0],.15,steel), 'p3'),
          ...tagPart(at(box(-.91,.56,target,.09,.83,gold),0,0,.62), 'p5'),
          ...tagPart(flow([-1.64,1.04,.66],[-.91+target*.45,.6,.66],time*.67,4+Math.round(9*p(0)),blue), 'p6'),
          ...tagPart((echo ? flow([-.91+target*.45,.6,.68],[-1.64,1.04,.68],time*.67,5,mint) : []), 'p6'),
          ...at(box(1.39,1.04,.23+.81*p(2),.07,.14,echo?mint:red),0,0,.48)],
        caption: 'Датчик посылает импульс к слою ткани. Зелёные метки обозначают эхо, которое успело вернуться за время приёма.',
      };
    }
    case 'g9-8': {
      const radius = .63+.75*p(1);
      const center = radius+.19;
      const fullLoop = result.meets;
      const angle = fullLoop ? time*(.8+1.45*p(2)) : Math.sin(time*1.7)*(.45+1.5*p(2));
      const x = radius*Math.sin(angle), y = center-radius*Math.cos(angle);
      return {
        faces: [...platform(), ...tagPart(circle([0,center,-.29],radius,radius,'xy',steel,.115), 'p1'),
          ...tagPart(circle([0,center,.29],radius,radius,'xy',steel,.115), 'p1'),
          ...tagPart(link([-2.7,.24+1.7*p(2),.28],[0,.19,.28],.095,blue), 'p3'),
          ...tagPart(link([-2.7,.24+1.7*p(2),-.28],[0,.19,-.28],.095,blue), 'p3'),
          ...tagPart(box(x,y,.4,.2,.52,blue), 'p5'), ...tagPart(box(x,y+.2,.28,.13+.22*p(0),.35,gold), 'p5')],
        centerHeight: 1.4, scale: 46,
        caption: fullLoop ? 'Высоты достаточно для прохождения петли.' : 'При этой высоте условие контакта в верхней точке петли не выполняется.',
      };
    }
    case 'g9-9': {
      const angle = .68*Math.tanh(first/20)*(1-Math.exp(-time*(.5+2*p(2)))) + .12*p(0)*Math.sin(time*second);
      const tip: Point = [.78*Math.cos(angle),1.52+.78*Math.sin(angle),.18];
      return {
        faces: [...platform(4,3), ...box(0,0,.48,.95,.5,steel),
          ...tagPart(circle([0,1.5,0],1.05,.87,'xy',blue,.16), 'p2'),
          ...tagPart(circle([0,1.52,.18],.78,.78,'xz',violet,.12), 'p2'),
          ...tagPart(link([0,1.52,.18],tip,.21,steel), 'p2'),
          ...tagPart(at(box(tip[0],tip[1]-.2,.51+.47*p(0),.47,.54,dark),0,0,.35), 'p5'),
          ...tagPart(oval(tip[0],tip[1],.67,.2,.2,.14,blue), 'p5'),
          ...at(box(-1.67,.12,.24,.27+1.02*p(1),.24,gold),0,0,.72),
          ...at(box(1.68,.12,.24,.27+1.02*p(2),.24,mint),0,0,.72)],
        caption: 'Кольца подвеса удерживают камеру. Жёлтая шкала обозначает внешнее возмущение, зелёная — коэффициент возврата.',
      };
    }
    case 'g9-10': {
      const x = 1.16+1.36*p(1);
      const pulse = time*.6;
      return {
        faces: [...platform(), ...cylinder(-1.47,.05,.88,.23,steel), ...tagPart(oval(-1.45,1.37,0,.29,.76,.74,steel), 'p2'),
          ...tagPart(link([-1.47,1.37,0],[-.82,1.37,0],.11,gold), 'p2'), ...tagPart(oval(-.79,1.37,0,.14,.12,.12,blue), 'p2'),
          ...tagPart(box(x,.99,.73,.26,.3,steel), 'p5'), ...tagPart(box(x,1.02,.23,.07,1.32,steel), 'p5'),
          ...tagPart(flow([-.72,1.37,.23],[x,1.12,.23],pulse,4+Math.round(10*p(0)),blue), 'p7'),
          ...tagPart((result.meets ? flow([x,1.12,.42],[-.72,1.37,.42],pulse,6,mint) : []), 'p7'),
          ...at(box(0,.21,.35+1.08*p(2),.1,.18,result.meets?mint:red),0,0,.85)],
        caption: 'Антенна отправляет импульс к цели. Обратный сигнал показан, когда он возвращается в пределах окна приёма.',
      };
    }
    default: return null;
  }
}
