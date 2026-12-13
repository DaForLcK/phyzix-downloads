import { tagPart } from './engineeringMesh';
import { at, box, cylinder, link, oval, circle, path, flow, heatColor, platform, steel, blue, gold, mint, violet, red, dark } from './engineeringSceneKit';
import type { Scene, SceneInput, Point } from './engineeringSceneKit';

export function grade11Scene({ model, values, result, time, p }: SceneInput): Scene | null {
  const [first,second,third] = result.readings.map(r=>r.value);
  switch (model.deviceId) {
    case 'g11-1': {
      const rotation = time*(2+4*p(2));
      return {
        faces: [...platform(7,3.7), ...oval(0,.41,0,2.74,.41,1.01,steel), ...tagPart(box(.75,.66,1.35,.69,.91,blue), 'p2'),
          ...tagPart(box(.76,1.35,.92,.26,.77,steel), 'p2'), ...tagPart(cylinder(-1.34,.5,1.12,.47,dark,true), 'p4'),
          ...tagPart(cylinder(-1.34,.52,.68+.37*p(0),.37,heatColor(p(1))), 'p4'),
          ...path([[-1.36,1.04,.3],[-.72,1.04,.65],[.06,.9,.66]],gold,.1),
          ...flow([-1.27,1.07,.66],[.11,.95,.66],time*.5,3+Math.round(9*p(1)),gold),
          ...tagPart(link([-1.6,.4,.7],[-2.63,.4,.7],.12,steel), 'p8'),
          ...tagPart(link([-2.62,.4+.39*Math.cos(rotation),.7+.39*Math.sin(rotation)],[-2.62,.4-.39*Math.cos(rotation),.7-.39*Math.sin(rotation)],.13,blue), 'p8')],
        caption: 'В учебном разрезе тепло передаётся к турбине и преобразуется в работу. Цвет и метки показывают изменение тепловой энергии.',
      };
    }
    case 'g11-2': {
      const turns = 2+Math.round(8*p(0));
      const rings = Array.from({length:turns},(_,i)=> {
        const radius = .23+i*.106;
        return circle([0,.28,.16],radius,radius,'xz',gold,.045);
      }).flat();
      const field = Array.from({length: 4+Math.round(8*p(1))},(_,i)=> {
        const angle = i*Math.PI/6;
        return flow([.63*Math.cos(angle),.31,.16+.63*Math.sin(angle)],[.3*Math.cos(angle),1.08,.16+.3*Math.sin(angle)],time*(.2+.7*p(2)),3,violet,.069);
      }).flat();
      return {
        faces: [...platform(), ...tagPart(box(0,.09,3.65,.16,2.3,steel), 'p1'), ...tagPart(rings, 'p1'),
          ...tagPart(at(box(0,1.11,2.74,.19,1.45,blue),0,0,-.39), 'p3'),
          ...tagPart(at(box(.86,1.32,.52,.045,.28,mint),0,0,-.18), 'p3'), ...tagPart(field, 'p5')],
        caption: 'Телефон показан над зарядной площадкой. Число колец условно показывает витки, плотность и движение фиолетовых меток — магнитный поток и частоту.',
      };
    }
    case 'g11-3': {
      const width = 1.4+2.8*p(1);
      const panels = Array.from({length:7},(_,i)=> {
        const x = (i/7-.5)*width;
        return link([x,.88,.89],[x,1.64,-.89],.16,blue);
      }).flat();
      return {
        faces: [...platform(), ...box(0,0,.22,1.01,.24,steel),
          ...link([-width/2,.88,.89],[width/2,.88,.89],.12,steel),
          ...link([-width/2,1.64,-.89],[width/2,1.64,-.89],.12,steel), ...tagPart(panels, 'p4'),
          ...tagPart([-.32,0,.32].flatMap(x=>flow([width*x,2.81,.86],[width*x,1.19,.16],time*.43,3+Math.round(10*p(0)),gold,.083)), 'p5'),
          ...tagPart(at(box(0,.19,.32+2.12*p(2),.15,.35,mint),0,0,1.24), 'p6')],
        centerHeight: 1.4,
        caption: 'Жёлтые метки обозначают солнечный поток. Ширина панели показывает площадь, зелёная полоска — долю преобразованной энергии.',
      };
    }
    case 'g11-4': {
      const thickness = .12+.73*p(0);
      const band = [...circle([0,.88,0],1.63,.67,'xy',steel,.19), ...circle([0,.88,-.61],1.63,.67,'xy',steel,.19)];
      return {
        faces: [...platform(), ...band, ...tagPart(box(0,1.46,1.47,.27,1.3,dark), 'p2'), ...tagPart(box(0,1.74,1.31,.06,1.14,blue), 'p2'),
          ...tagPart(at(box(0,.65,1.39,thickness,.78,'#995e73'),0,0,.31), 'p4'),
          ...tagPart(flow([-.49,1.43,.74],[-.49,.42,.74],time*.46,Math.max(1,Math.ceil(first/10)),red,.1), 'p5'),
          ...tagPart(flow([.44,1.43,.74],[.44,.42,.74],time*.46,Math.max(1,Math.ceil(second/10)),violet,.1), 'p5'),
          ...tagPart(at(box(-.49,.26,.15,.12+.35*(1-p(1)),.18,red),0,0,.75), 'p5'),
          ...tagPart(at(box(.44,.26,.15,.12+.35*(1-p(2)),.18,violet),0,0,.75), 'p5')],
        caption: 'Часы и слой ткани показаны в разрезе. Красный и фиолетовый каналы обозначают прошедший красный и ИК-свет.',
      };
    }
    case 'g11-5': {
      const radius = .81+.22*p(0);
      const detuning = Math.tanh(second/12);
      const response = third/100;
      const field = Array.from({length:5+Math.round(7*p(0))},(_,i)=> {
        const z = -.56+i*.1;
        return flow([-1.2,1.25,z],[1.2,1.25,z],time*.31,3,violet,.067);
      }).flat();
      return {
        faces: [...platform(), ...tagPart(circle([0,1.25,-.55],radius,radius,'xy',steel,.35), 'p1'),
          ...tagPart(circle([0,1.25,.55],radius,radius,'xy',blue,.33), 'p1'),
          ...tagPart(box(0,.63,4.5,.17,.63,steel), 'p3'), ...tagPart(oval(.23,.99,1.0,.8,.21,.24,dark), 'p3'), ...field,
          ...tagPart(flow([-2.02,1.42,1.03],[1.9,1.42+.45*detuning,1.03],time*(.23+.68*p(1)),5,gold), 'p6'),
          ...at(box(0,.28,.12+2.05*response,.12,.23,mint),0,0,1.21),
          ...at(box(0,.12,.21+1.12*p(2),.08,.22,violet),0,0,1.21)],
        caption: 'Кольца томографа окружают стол. Зелёная полоска показывает резонансный отклик, фиолетовая — его ширину.',
      };
    }
    case 'g11-6': {
      const height = .34+.55*Math.max(0,Math.tanh(third/8));
      const rail = 1.12+2.46*p(2);
      return {
        faces: [...platform(7,3.4), ...tagPart(box(0,.06,6.2,.21,1.2,dark), 'p1'),
          ...tagPart(at(box(0,.28,rail,.09,.18,blue),0,0,.46), 'p1'),
          ...tagPart(at(box(0,.28,rail,.09,.18,violet),0,0,-.46), 'p1'),
          ...tagPart(box(0,height,3.97,.55,1.05,steel), 'p4'), ...tagPart(oval(-2.03,height+.25,0,.49,.27,.52,steel), 'p4'),
          ...tagPart(at(box(.02,height+.33,3.27,.13,.11,blue),0,0,.55), 'p4'),
          ...tagPart(flow([-rail/2,.42,.63],[rail/2,.42,.63],time*(.15+.9*p(1)),4+Math.round(8*p(1)),gold), 'p7'),
          ...tagPart(Array.from({length:4+Math.round(7*p(0))},(_,i)=> {
            const x = -1.63+i*.31;
            return link([x,.38,.71],[x,height+.1,.71],.046,mint);
          }).flat(), 'p7')],
        caption: 'Состав над направляющей. Полосы показывают активную длину проводника, зелёные метки — поле, жёлтые — ток.',
      };
    }
    case 'g11-7': {
      const spot = .11+.46*p(2);
      const warmth = heatColor(Math.tanh(third/2));
      return {
        faces: [...platform(), ...box(0,.19,3.93,.2,1.49,steel), ...tagPart(box(.69,.4,1.36,.23,.86,'#925d73'), 'p2'),
          ...tagPart(link([-1.8,1.93,-.37],[.07,1.4,-.08],.31,dark), 'p3'),
          ...tagPart(link([.07,1.4,-.08],[.68,.66,0],.039+.1*p(0),red), 'p3'),
          ...tagPart(at(cylinder(.68,.63,.665,spot,warmth),0,0,0), 'p2'),
          ...flow([.07,1.4,-.08],[.68,.66,0],time*.65,3+Math.round(8*p(1)),gold,.055)],
        caption: 'Лазер направлен на учебный образец. Размер пятна задаёт площадь, оттенок показывает плотность энергии.',
      };
    }
    case 'g11-8': {
      const deflection = .71*Math.tanh(third);
      const field = .25+1.18*p(2);
      const route: Point[] = [[-1.88,2.35,.62],[-.97,1.68,.62],[-.26,1.18,.62],[.29+.49*p(2),.84+deflection,.62],[1.53,.5+deflection,.62]];
      return {
        faces: [...platform(), ...box(-1.26,.18,.27,2.37,.64,steel),
          ...tagPart(at(box(-1.45,2.14,1.2,.37,.57,steel),0,0,-.14), 'p2'),
          ...tagPart(circle([-.72,1.34,.27],.44,.46,'xy',blue,.16), 'p3'),
          ...tagPart(box(.36,.58,field,.44,.46,p(1)>.5?violet:steel), 'p3'),
          ...tagPart(box(1.54,.22,.13,1.35,.72,dark), 'p5'), ...path(route,gold,.058),
          ...flow(route[0],route[1],time*(.21+.73*p(0)),6,gold,.065),
          ...at(box(-.64,.26,.21,.12+1.24*p(1),.2,violet),0,0,1.16)],
        caption: 'Упрощённая колонна микроскопа. Жёлтая линия обозначает пучок, фиолетовая отметка — магнитное поле.',
      };
    }
    case 'g11-9': {
      const radius = 1.28+1.14*p(1);
      const angle = time*(.23+.89*p(0));
      const x = radius*Math.cos(angle), z = radius*Math.sin(angle);
      return {
        faces: [...tagPart(oval(0,.99,0,.89,.89,.89,'#246e9a'), 'p0'), ...tagPart(oval(.33,1.49,.43,.35,.24,.28,mint), 'p0'),
          ...circle([0,1.13,0],radius,radius,'xz',steel,.065),
          ...tagPart(at(box(x,1.13,.47,.33,.38,steel),0,0,z), 'p3'),
          ...tagPart(at(box(x-.51,1.21,.47,.07,.43,blue),0,0,z), 'p3'), ...tagPart(at(box(x+.51,1.21,.47,.07,.43,blue),0,0,z), 'p3'),
          ...tagPart(flow([x,1.13,z],[0,1.1,0],time*.4,4+Math.round(9*p(2)),gold,.072), 'p6'),
          ...at(box(0,-.03,.17+1.75*p(2),.085,.19,violet),0,0,1.08)],
        caption: 'Радиус орбиты меняется с высотой. Фиолетовая полоска обозначает длительность наблюдения; поправки к ходу часов показаны рядом.',
      };
    }
    case 'g11-10': {
      const chamber = circle([0,1.05,0],1.79,1.29,'xz',steel,.41);
      const coils = Array.from({length:10},(_,i)=> {
        const angle = i*Math.PI/5;
        const x = 1.79*Math.cos(angle), z = 1.29*Math.sin(angle);
        return link([x,.64,z],[x,1.52,z],.125+.16*p(1),blue);
      }).flat();
      const particles = Array.from({length:6+Math.round(20*p(2))},(_,i)=> {
        const angle = i*.81+time*(.45+p(0));
        const x = 1.79*Math.cos(angle), z = 1.29*Math.sin(angle);
        return at(box(x,1.28+.11*Math.sin(angle*3),.11,.11,.11,heatColor(.28+.72*p(0))),0,0,z);
      }).flat();
      return {
        faces: [...platform(), ...tagPart(chamber, 'p1'), ...tagPart(coils, 'p2'), ...tagPart(particles, 'p3'),
          ...at(box(0,.18,.21+1.62*p(1),.12,.18,violet),0,0,1.25)],
        caption: 'Кольцо обозначает камеру токамака. Цвет меток связан с температурой, их число — с плотностью плазмы, фиолетовая шкала — с магнитным полем.',
      };
    }
    default: return null;
  }
}
