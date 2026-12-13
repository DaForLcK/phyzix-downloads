import { tagPart } from './engineeringMesh';
import { at, box, cylinder, link, oval, circle, path, flow, heatColor, platform, wheel, steel, blue, gold, mint, violet, red, dark } from './engineeringSceneKit';
import type { Scene, SceneInput, Point } from './engineeringSceneKit';

export function grade10Scene({ model, result, time, p }: SceneInput): Scene | null {
  const [first,second,third] = result.readings.map(r=>r.value);
  switch (model.deviceId) {
    case 'g10-1': {
      const span = .85+1.55*p(1);
      const lift = .18+.95*Math.tanh(first/50);
      const streams = [-.66,0,.66].flatMap(z=>[
        ...path([[-2.62,1.05,z*span],[-.7,1.17,z*span],[.64,1.1,z*span],[2.45,1-.47*p(2),z*span]],blue,.047),
        ...flow([-2.6,1.08,z*span],[2.45,.99-.46*p(2),z*span],time*(.18+.9*p(0)),7,blue),
      ]);
      return {
        faces: [...platform(6,4.3), ...tagPart(oval(0,.84,0,1.16,.23,span,steel), 'p1'),
          ...tagPart(link([.67,.77,-span*.78],[.67,.77,span*.78],.16,violet), 'p1'), ...tagPart(streams, 'p3'),
          ...link([0,1.15,.18],[0,1.15+lift,.18],.12,gold),
          ...oval(0,1.15+lift,.18,.15,.14,.15,gold)],
        caption: 'Размах обозначает площадь крыла. Скорость меток показывает скорость воздуха, жёлтая стрелка — подъёмную силу.',
      };
    }
    case 'g10-2': {
      const warm = heatColor(.35+.65*p(0));
      return {
        faces: [...platform(6.5), ...box(0,.32,4.8,.37,1.8,steel), ...at(box(.13,.7,1.72,.57,1.02,blue),0,0,-.36),
          ...[-1.53,1.53].flatMap(x=>[-.89,.89].flatMap(z=>wheel(x,.33,z,.32,time*2))),
          ...tagPart(at(box(-1.56,.71,.87,.42,.74,warm),0,0,.43), 'p4'), ...tagPart(at(box(.05,.71,.85,.34,.65,mint),0,0,.5), 'p5'),
          ...tagPart(at(box(1.49,.71,.63,.42,.72,heatColor(p(1))),0,0,.46), 'p6'),
          ...flow([-1.02,.94,.64],[1.32,.94,.64],time*.5,3+Math.round(11*p(2)),gold),
          ...at(box(.02,.14,.22+1.68*Math.max(0,first)/100,.13,.2,mint),0,0,1.32)],
        caption: 'В разрезе видны двигатель, батарея и электрический привод. Цвет блоков отражает температуры, число меток — подведённую теплоту.',
      };
    }
    case 'g10-3': {
      const mass = .08+.49*p(2);
      const fraction = Math.min(1,third/100);
      const x = -1.2+2.4*((time*(.16+.17*p(1)))%1);
      const molten = heatColor(fraction);
      return {
        faces: [...platform(), ...box(0,.16,3.55,.21,2.25,steel), ...tagPart(box(0,.38,3.24,mass,2,dark), 'p2'),
          ...box(-1.92,.15,.15,2.45,.24,steel), ...box(1.92,.15,.15,2.45,.24,steel), ...box(0,2.62,3.97,.13,.33,steel),
          ...tagPart(box(x,2.15,.44,.48,.45,blue), 'p6'), ...tagPart(link([x,2.16,0],[x,.4+mass,0],.055+.1*p(0),red), 'p6'),
          ...tagPart(at(box(x,.39+mass,.16+.59*fraction,.055,.32,molten),0,0,.18), 'p8'),
          ...tagPart(at(box(-1.13,.39+mass,.25+2.25*fraction,.047,.25,molten),.9*fraction,0,.61), 'p8')],
        centerHeight: 1.38,
        caption: 'Лазер движется над слоем порошка. Толщина слоя отражает массу, а подсвеченная область показывает долю энергии, необходимой для нагрева и плавления.',
      };
    }
    case 'g10-4': {
      const descent = (time%4)/4;
      const y = .16 + (1-descent)*(1.7-.54*Math.tanh(third/12));
      return {
        faces: [...platform(4,3), ...circle([0,.015,0],1.17,1.17,'xz',blue,.055),
          ...tagPart(cylinder(0,y+.38,y+2.31,.38,steel), 'p2'), ...tagPart(cylinder(0,y+1.51,y+1.58,.39,blue), 'p2'),
          ...tagPart(oval(0,y+1.7,0,.35,.19+.37*p(0),.35,gold), 'p2'), ...tagPart(cylinder(0,y+.24,y+.41,.23,dark), 'p5'),
          ...tagPart([-1,1].flatMap(x=>[-1,1].flatMap(z=>link([x*.24,y+.55,z*.24],[x*.82,y+.05,z*.65],.105,steel))), 'p6'),
          ...tagPart(flow([0,y+.23,.09],[0,Math.max(-.33,y-.1-.93*p(2)),.09],time*(.39+p(2)),3+Math.round(8*p(1)),gold), 'p5')],
        centerHeight: 2, scale: 40,
        caption: 'Ступень спускается на опорах. В этой модели тяга направлена вверх и может уменьшать скорость спуска.',
      };
    }
    case 'g10-5': {
      const hot = heatColor(p(0));
      const radius = .38+.32*p(1);
      const stations = [-1.55,-1.1,1.05].flatMap((x,i)=> {
        const angle = time*(5+i*2);
        return [
          ...oval(x,1,0,.12,.43,.43,steel),
          ...link([x,1+.46*Math.cos(angle),.46*Math.sin(angle)],[x,1-.46*Math.cos(angle),-.46*Math.sin(angle)],.12,blue),
        ];
      });
      return {
        faces: [...platform(), ...box(0,.19,4.5,.22,1.35,steel), ...tagPart(stations, 'p2'),
          ...tagPart(oval(.05,1,0,.92,radius,radius,hot), 'p3'), ...tagPart(oval(1.88,1,0,.58,.38,.38,dark), 'p4'),
          ...flow([-2.55,1,.38],[-.64,1,.38],time*.6,7,blue),
          ...flow([-.62,1,.68],[2.72,1,.68],time*(.26+.63*p(0)),4+Math.round(9*p(2)),hot)],
        caption: 'Слева компрессор, в центре камера сгорания, справа турбина и сопло. Цвет камеры показывает температуру газа.',
      };
    }
    case 'g10-6': {
      const y = .53+.47*(1+Math.sin(time*2));
      return {
        faces: [...platform(), ...tagPart(cylinder(-1.2,.08,1.48,.73,heatColor(.42+.58*p(0)),true), 'p1'),
          ...tagPart(cylinder(1.02,.08,1.42,.53,heatColor(p(1)*.64),true), 'p2'), ...tagPart(cylinder(1.02,y,y+.11,.47,blue), 'p2'),
          ...tagPart(link([1.02,y+.11,0],[1.02,2.21,.31],.1,steel), 'p2'),
          ...path([[-1.2,.23,.52],[-1.2,.13,.81],[1.02,.13,.81],[1.02,.25,.45]],violet,.13),
          ...tagPart(circle([0,2.05,.33],.61,.61,'xy',steel,.16), 'p6'),
          ...tagPart(link([0,2.05,.33],[.55*Math.cos(time*2),2.05+.55*Math.sin(time*2),.33],.12,gold), 'p6'),
          ...flow([-1.82,.27,.76],[-.62,.27,.76],time*.45,3+Math.round(10*p(2)),gold)],
        caption: 'Две камеры показывают горячую и холодную зоны, маховик связан с поршнем. Жёлтые метки обозначают подведённую теплоту.',
      };
    }
    case 'g10-7': {
      const w = .9+2.55*p(0), gap = .16+.98*p(1);
      return {
        faces: [...platform(), ...box(0,.18,w+.26,.18,1.65,steel),
          ...tagPart(box(0,.38,w,.08,1.44,blue), 'p2'), ...tagPart(box(0,.46+gap,w,.08,1.44,gold), 'p2'),
          ...tagPart(box(0,.47,w*.77,gap*.85,1.14,p(2)>.5?'#715fb0':'#443764'), 'p4'),
          ...oval(.15,1+gap,-.23,.34,.51,.33,'#f0b393'),
          ...Array.from({length:3+Math.round(8*p(2))},(_,i)=> {
            const x = (i/(3+Math.round(8*p(2)))-.5)*w;
            return flow([x,.5,.79],[x,.45+gap,.79],time*.45,3,violet,.053);
          }).flat()],
        caption: 'Голубая и жёлтая пластины — электроды. Ползунки меняют их площадь, зазор и условное изображение диэлектрика.',
      };
    }
    case 'g10-8': {
      const size = .56+.77*p(0);
      const y = 1.62+.84*Math.tanh((second-third)/Math.max(1,third))*((1-Math.cos(time*1.3))/2);
      return {
        faces: [...platform(), ...tagPart(oval(0,y+.48,0,size*.87,size,size*.87,blue), 'p1'),
          ...link([-.29,y-.17,.23],[-.26,y-.77,.23],.051,steel), ...link([.29,y-.17,-.23],[.26,y-.77,-.23],.051,steel),
          ...tagPart(box(0,y-.91,.62,.23+.42*p(2),.58,gold), 'p4'),
          ...at(box(-2.07,.07,.21,.22+1.57*p(1),.26,mint),0,0,.75)],
        centerHeight: 1.55, scale: 42,
        caption: 'Объём меняет размер оболочки, масса — груз. Зелёная шкала обозначает атмосферное давление.',
      };
    }
    case 'g10-9': {
      const wet = third<=0;
      const air = heatColor(p(0)), surface = heatColor(p(2));
      return {
        faces: [...platform(), ...box(0,.19,4.7,.23,1.92,steel), ...box(-2.05,.42,.22,1.6,1.52,dark),
          ...box(2.05,.42,.22,1.6,1.52,dark), ...box(0,2.02,4.28,.18,1.52,steel),
          ...tagPart(box(.49,.43,.34,1.53,1.27,surface), 'p5'),
          ...tagPart(flow([-1.96,1.15,.64],[.28,1.15,.64],time*.5,3+Math.round(12*p(1)),air), 'p6'),
          ...(wet?flow([.71,1.7,.56],[.71,.47,.56],time*.65,6,blue,.11):[]),
          ...tagPart(at(box(.83,.44,.86,.17,.57,wet?blue:steel),0,0,.46), 'p8')],
        caption: wet ? 'Поверхность достигла точки росы. Голубые капли показывают конденсацию.' : 'Поверхность теплее точки росы. Цвет показывает температуру, число меток — относительную влажность.',
      };
    }
    case 'g10-10': {
      const stroke = (.12+.48*p(1))*((1-Math.cos(time*(4+12*p(2))))/2);
      return {
        faces: [...platform(4,3), ...box(0,.03,2.5,.23,1.65,steel),
          ...cylinder(0,.88,2.38,.58,steel,true), ...tagPart(cylinder(0,1.45-stroke,1.68-stroke,.47,blue), 'p3'),
          ...tagPart(link([0,.25,0],[0,1.48-stroke,0],.17,gold), 'p4'), ...link([-.75,2.19,0],[.75,2.19,0],.18,dark),
          ...tagPart(path([[-2,.63,.36],[-1.26,1.81,.36],[-.48,1.81,.36]],blue,.14), 'p6'),
          ...tagPart(flow([-1.3,1.82,.38],[.07,1.82,.38],time*.55,3+Math.round(11*p(0)),blue), 'p6')],
        centerHeight: 1.22,
        caption: 'В разрезе виден ударник. Рабочий объём меняет размах движения, частота — число ударов, давление — интенсивность меток воздуха.',
      };
    }
    default: return null;
  }
}
