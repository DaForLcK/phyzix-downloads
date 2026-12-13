import {hydraulicMotion} from '../utils/hydraulicMotion';
import {deviceScene} from './EngineeringDeviceScene';
import React,{useId} from 'react';
import type {EngineeringModel} from '../data/engineeringModels';
import type {EngineeringResult} from '../utils/engineeringPhysics';
import {ENGINEERING_SCENES,clamp,cycle,lightPacket,noiseSample,normalizedParameter,pointOnSegments} from '../utils/engineeringMotion';

export function EngineeringAnimation({model,values,result,time}:{model:EngineeringModel;values:number[];result:EngineeringResult;time:number}){
  const id=useId().replace(/:/g,'');
  const [a,b,c]=values,scene=ENGINEERING_SCENES[model.kind],t=time;
  const p=(i:number)=>normalizedParameter(model,values,i);
  const soft=(value:number,scale:number)=>Math.tanh(value/scale);
  const grow=1-Math.exp(-t/3);
  const cyan='#38bdf8',gold='#fbbf24',red='#fb7185',green='#34d399';
  const text=(x:number,y:number,label:string,color='#cbd5e1',size=12)=><text x={x} y={y} textAnchor="middle" fill={color} fontSize={size}>{label}</text>;
  const line=(x1:number,y1:number,x2:number,y2:number,color=cyan,width=3)=><line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={width}/>;
  const particle=(x:number,y:number,color=cyan,r=4)=> <circle cx={x} cy={y} r={r} fill={color}/>;
  const packets=(points:[number,number][],phase:number,count=7,color=cyan)=>Array.from({length:count},(_,i)=>{const q=pointOnSegments(points,phase+i/count);return <circle key={i} cx={q[0]} cy={q[1]} r="4" fill={color} opacity={.5+i/count*.5}/>;});
  const wheel=(x:number,y:number,angle:number,r=20)=><g transform={`translate(${x} ${y}) rotate(${angle})`}><circle r={r} fill="#334155" stroke="#94a3b8" strokeWidth="3"/>{line(-r+4,0,r-4,0,gold,2)}{line(0,-r+4,0,r-4,gold,2)}<circle r="4" fill="#f8fafc"/></g>;
  const path=(points:[number,number][])=>points.map(([x,y],i)=>`${i?'L':'M'}${x},${y}`).join(' ');
  let body:React.ReactNode,caption='Схематическая анимация; масштаб времени условный.';

  if(scene==='press'){
    const canLift=result.readings[1].value >= (model.spec?.load ?? 0);
    const motion=hydraulicMotion(b,c,canLift,t);
    const stroke=motion.input*26,outputStroke=motion.output*26;
    const leftY=85+stroke,rightY=100-outputStroke;
    const fluid:[number,number][]=[[155,leftY+12],[155,180],[445,180],[445,rightY+12]];
    body=<><path d="M105 55V202H495V55M205 55V150H385V55" fill="none" stroke="#64748b" strokeWidth="4"/><path d={path(fluid)} fill="none" stroke="#0e7490" strokeWidth="35"/>{packets(fluid,canLift?t*.17:0,9)}{line(80,65,80,65+20+40*p(0),gold,3)}{text(62,48,'F₁',gold)}<g data-moving-object="small-piston" transform={`translate(0 ${stroke})`}>{line(110,85,200,85,gold,9)}{line(155,38,155,80,gold,5)}<path d="M148 45L155 57L162 45" fill="none" stroke={gold} strokeWidth="2"/></g><g data-moving-object="large-piston" transform={`translate(0 ${-outputStroke})`}>{line(390,100,490,100,cyan,9)}<rect x="407" y="63" width="66" height="31" rx="5" fill="#334155" stroke={cyan}/></g>{text(155,25,'Малый поршень',gold)}{text(445,32,'Большой поршень',cyan)}{text(300,239,'Поток жидкости связывает движения поршней')}{text(300,258,'Ход большого поршня меньше во столько раз, во сколько больше его площадь.','#64748b',10)}</>;
    caption=canLift?'Показан цикл нажатия и возврата. Отношение ходов равно S₁/S₂; точные значения указаны под моделью.':'Силы большого поршня недостаточно для подъёма груза. Увеличьте усилие или отношение площадей.';
  }else if(scene==='lever'){
    const angle=12*Math.sin(t*(1+p(0))),rad=angle*Math.PI/180,l1=160*b/Math.max(b,c),l2=160*c/Math.max(b,c);
    const leftX=300-l1*Math.cos(rad),leftY=120-l1*Math.sin(rad),rightX=300+l2*Math.cos(rad),rightY=120+l2*Math.sin(rad);
    body=<><path d="M300 123L270 210H330Z" fill="#475569"/>{line(leftX,leftY,rightX,rightY,'#94a3b8',10)}<g data-moving-object="lever-input" transform={`translate(${leftX} ${leftY})`}>{line(0,-42,0,-8,gold)}<path d="M-6 -16L0 -8L6 -16" fill="none" stroke={gold}/></g><rect x={rightX-22} y={rightY+8} width="44" height="40" rx="6" fill={cyan}/>{particle(300,120,'#fff',7)}{text(145,52,'Усилие привода',gold)}{text(455,52,'Нагрузка',cyan)}{text(300,240,'Длинное плечо проходит больший путь')}{wheel(105,185,t*(30+100*p(0)),22)}</>;
    caption='Повторное движение звена показано схематично; это не полный механизм шагающей машины.';
  }else if(scene==='wave'){
    const wave=(which:'first'|'second'|'sum',y:number,color:string)=>{const d=Array.from({length:181},(_,i)=>{const sample=noiseSample(i/180,t,a,b,c);return `${i?'L':'M'}${75+i*2.6},${y-sample[which]*8}`;}).join(' ');return <path d={d} fill="none" stroke={color} strokeWidth="2.5"/>;};
    body=<>{[65,135,205].map(y=><line key={y} x1="65" y1={y} x2="555" y2={y} stroke="#334155"/>)}{wave('first',65,cyan)}{wave('second',135,gold)}{wave('sum',205,result.meets?green:red)}{text(35,68,'Шум',cyan,10)}{text(35,138,'Анти',gold,10)}{text(35,208,'Сумма',green,10)}{text(300,255,c===180?'Противофаза: волны гасят друг друга в выбранной точке':'Меняйте фазу и наблюдайте сумму волн')}</>;
    caption='Частота визуально замедлена; фазовый сдвиг и сложение амплитуд сохранены.';
  }else if(scene==='ray'){
    const beamTir=a*Math.sin(c*Math.PI/180)>b;
    const beam=lightPacket(a,b,c,t*.7/(a+(beamTir?a:b)));
    body=<><rect x="45" y="135" width="510" height="92" fill="#164e63" opacity={.25+.5*p(1)}/>{line(45,135,555,135,'#64748b',2)}<line x1="300" y1="22" x2="300" y2="225" stroke="#475569" strokeDasharray="5 5"/><path d={path([beam.first,beam.middle,beam.last])} fill="none" stroke={gold} strokeWidth="2"/>{Array.from({length:5},(_,i)=>{const q=lightPacket(a,b,c,t*.7/(a+(beamTir?a:b))+i/5);return <circle key={i} cx={q.point[0]} cy={q.point[1]} r="5" fill={q.tir?gold:cyan}/>;})}{text(100,65,`n₁ = ${a}`,gold)}{text(100,205,`n₂ = ${b}`,cyan)}{text(445,60,beam.tir?'Полное отражение':'Преломление')}{text(300,255,'Световые импульсы следуют закону преломления')}</>;
    caption='Скорость света замедлена для наблюдения. При отражении импульс остаётся в первой среде.';
  }else if(scene==='echo'){
    const phase=cycle(t*(.18+.18*(1-p(1)))),outgoing=phase<.5,x=70+(outgoing?phase*2:(1-phase)*2)*460;
    const gate=clamp(c/result.readings[0].value/2),gateOpen=phase<=gate;
    const returnGlow=phase>.93&&gateOpen;
    body=<><rect x="85" y="227" width="430" height="7" rx="3" fill="#334155"/><rect x="85" y="227" width={430*gate} height="7" rx="3" fill={green}/><circle cx={85+430*phase} cy="230" r="5" fill={gateOpen?cyan:red}/><rect x="40" y="80" width="42" height="95" rx="8" fill={returnGlow?green:'#334155'} stroke={cyan}/><rect x="520" y="65" width="25" height="125" rx="6" fill="#475569" stroke={gold}/>{line(85,115,515,115,'#164e63',2)}{line(85,150,515,150,'#78350f',2)}{particle(x,outgoing?115:150,outgoing?cyan:gold,8)}{[0,1,2].map(i=><path key={i} d={`M${x+(outgoing?-1:1)*(8+i*(6+14*(1-p(0))))} ${outgoing?104:139}q${outgoing?-10:10} 11 0 22`} fill="none" stroke={outgoing?cyan:gold} opacity={.7-i*.2}/>)}{text(150,45,'Посылка сигнала →',cyan)}{text(425,215,'← Возвращение эха',gold)}{text(300,255,result.meets?'Эхо укладывается в окно приёма':'Эхо приходит после закрытия окна приёма',result.meets?green:red)}</>;
    caption='Время пролёта сильно увеличено. При большем расстоянии визуальный цикл становится медленнее.';
  }else if(scene==='spring'){
    const gain=3*soft(result.readings[0].value,3),x=315+Math.sin(t*(1+2*p(1)))*gain*28;
    const spring=Array.from({length:19},(_,i)=>[100+i*(x-130)/18,122+(i===0||i===18?0:i%2?12:-12)] as [number,number]);
    body=<><rect x="75" y="65" width="20" height="145" fill="#475569"/>{line(85,205,520,205,'#475569',4)}<path d={path(spring)} fill="none" stroke={cyan} strokeWidth="3"/><g data-moving-object="oscillator" transform={`translate(${x} 122)`}><rect x="-24" y="-30" width="48" height="60" rx="8" fill="#334155" stroke={gold} strokeWidth="3"/></g>{text(300,40,'Отклик инерционной массы')}{text(300,250,'Частота и затухание меняют амплитуду движения')}</>;
  }else if(scene==='gyro'){
    const angle=t*b*.6,precession=Math.sin(t*.3)*soft(result.readings[1].value,.8)*35;
    body=<><g transform={`rotate(${precession} 300 130)`}><ellipse cx="300" cy="130" rx="130" ry="75" fill="none" stroke="#475569" strokeWidth="5"/><g data-moving-object="rotor" transform={`translate(300 130) rotate(${angle})`}><circle r="56" fill="#172554" stroke={cyan} strokeWidth="4"/>{[0,60,120].map(deg=><g key={deg} transform={`rotate(${deg})`}>{line(-48,0,48,0,gold,4)}</g>)}</g>{line(300,25,300,235,'#94a3b8',6)}</g>{text(475,90,'L = Iω',cyan)}{text(300,257,'Быстрое вращение ротора и медленная прецессия')}</>;
    caption='Вращение и прецессия показаны с разными масштабами времени.';
  }else if(scene==='orbit'){
    const rx=95+100*p(1),ry=45+45*p(1),angle=t*(.3+.8*p(0)),x=300+rx*Math.cos(angle),y=125+ry*Math.sin(angle);
    body=<><ellipse cx="300" cy="125" rx={rx} ry={ry} fill="none" stroke="#475569" strokeDasharray="6 5"/><circle cx="300" cy="125" r="38" fill={`hsl(${215-180*p(2)} 70% 35%)`} stroke={cyan}/><path d="M280 107L299 95L321 121L300 155L280 139Z" fill="#0d9488"/><g data-moving-object="satellite" transform={`translate(${x} ${y}) rotate(${angle*180/Math.PI})`}><rect x="-13" y="-10" width="26" height="20" rx="4" fill={gold}/><rect x="-43" y="-10" width="25" height="20" fill="#0369a1"/><rect x="18" y="-10" width="25" height="20" fill="#0369a1"/></g>{text(300,245,'Спутник движется по условной орбите')}<g transform="translate(520 48)"><circle r="27" fill="#0f172a" stroke={gold}/><path d={`M0 0L${22*Math.sin(result.readings[2].value/80*grow)} ${-22*Math.cos(result.readings[2].value/80*grow)}`} stroke={gold} strokeWidth="3"/>{text(0,44,'Сдвиг часов',gold,10)}</g></>;
    caption='Орбита и движение схематичны. Точный сдвиг часов указан в расчёте ниже, а не в скорости анимации.';
  }else if(scene==='submarine'||scene==='balloon'){
    const force=scene==='submarine'?1025*10*b-a*10:result.readings[1].value-result.readings[2].value;
    const offset=soft(force,scene==='submarine'?a*10:c*10)*38*(1-Math.exp(-t/3));
    const y=110-offset;
    body=<><rect x="35" y="45" width="530" height="170" rx="12" fill={scene==='submarine'?`hsl(195 70% ${15-9*p(2)}%)`:'#0c2940'}/><path d={`M35 ${68+Math.sin(t)*2}Q170 ${60+Math.sin(t+1)*3}300 68T565 68`} fill="none" stroke={cyan}/><g data-moving-object="floating-body" transform={`translate(300 ${y}) scale(${.75+.35*p(scene==='submarine'?1:0)})`}>{scene==='submarine'?<><path d="M-78 -22H58Q100 0 58 28H-78Q-108 0 -78 -22" fill="#334155" stroke={cyan} strokeWidth="3"/>{[-40,0,40].map(x=><circle key={x} cx={x} r="9" fill="#0ea5e9"/>)}{wheel(95,4,t*180,13)}</>:<><ellipse cy="-20" rx="55" ry="65" fill="#164e63" stroke={gold} strokeWidth="3"/><path d="M-30 34L-20 70H20L30 34" fill="none" stroke={cyan}/><rect x="-20" y="65" width="40" height="24" rx="5" fill="#475569"/></>}</g>{text(115,185,Math.abs(force)<.01?'Равновесие':force>0?'Подъём':'Снижение',gold)}{text(300,250,'Балласт и объём меняют направление движения')}{scene==='submarine'&&<g><path d={`M65 95H${85+45*p(2)}M65 115H${85+45*p(2)}M65 135H${85+45*p(2)}`} stroke={gold} strokeWidth="3"/>{text(113,165,'Давление',gold,10)}</g>}</>;
    caption='Вертикальное смещение показывает знак результирующей силы; это не расчёт реальной траектории.';
  }else if(scene==='vehicle'||scene==='brake'){
    const enabled=scene==='brake'||result.readings[2].value>0;
    const duration=scene==='brake'?1+5*p(2):3/(.3+Math.max(0,result.readings[2].value)/a);
    const progress=enabled?cycle(t/(duration+1)):0,u=clamp(progress*(duration+1)/duration),distance=scene==='brake'?2*u-u*u:u;
    const travel=scene==='brake'?80+290*soft(b*c/2,model.parameters[1].value*model.parameters[2].value):370;
    const x=95+travel*distance,angle=distance*800;
    body=<>{line(35,200,565,200,'#64748b',4)}{scene==='brake'?<>{line(475,90,475-20-70*soft(result.readings[0].value,model.parameters[0].value*10),90,red,5)}{text(470,65,'Тормозная сила',red,10)}</>:<rect x="65" y="202" width={80+130*p(1)} height={5+15*soft(result.readings[0].value,model.spec?.limit??1)} rx="4" fill="#854d0e"/>}<g data-moving-object="vehicle" transform={`translate(${x} 150)`}><path d="M-55 15V-20H10L35 -3H55V15Z" fill={`hsl(215 30% ${25-10*p(0)}%)`} stroke={cyan} strokeWidth="3"/>{wheel(-32,30,angle,17)}{wheel(33,30,angle,17)}</g>{text(300,45,scene==='brake'?(u>=1?'Остановка':'Скорость уменьшается'):(enabled?'Тяга преодолевает сопротивление':'Тяги недостаточно'),enabled?cyan:red)}{text(300,253,scene==='brake'?'Торможение повторяется после короткой остановки':'Измените тягу, массу и площадь опоры')}</>;
  }else if(scene==='rocket'||scene==='drone'||scene==='lift'){
    const acceleration=scene==='rocket'?result.readings[2].value:result.readings[0].value;
    const displacement=35*soft(scene==='drone'?acceleration*c*c/2:acceleration,scene==='drone'?15:10)*grow,y=130-displacement;
    body=<>{scene==='lift'&&<>{line(235,35,235,215,'#475569',4)}{line(365,35,365,215,'#475569',4)}<rect x="405" y={100+displacement} width="35" height={25+30*p(1)} rx="4" fill="#475569" stroke={gold}/><path d={`M300 ${y-45}V25H422V${100+displacement}`} fill="none" stroke="#64748b"/>{text(445,205,'Противовес',gold,10)}</>}<g data-moving-object="aircraft" transform={`translate(300 ${y})`}>{scene==='rocket'?<><path d="M0 -65L27 -20V40H-27V-20Z" fill="#334155" stroke={cyan} strokeWidth="3"/><path d={`M-17 43L0 ${58+(12+12*p(1))*(.7+.3*Math.sin(t*8))}L17 43`} fill={gold}/></>:scene==='drone'?<><rect x="-26" y="-12" width="52" height="24" rx="7" fill="#334155" stroke={cyan}/>{line(-75,0,75,0,'#94a3b8',5)}{[-75,75].map(x=><g key={x} transform={`translate(${x} 0) rotate(${t*(120+300*p(1))})`}><ellipse rx="28" ry="5" fill={gold}/></g>)}</>:<><rect x="-50" y="-45" width="100" height="100" rx="8" fill="#172554" stroke={cyan} strokeWidth="3"/>{line(0,-45,0,55,'#64748b',2)}{line(0,-45,0,-100,'#94a3b8',3)}</>}</g>{scene==='rocket'&&packets([[300,y+45],[300,y+85]],t*(.1+.35*p(2)),5,gold)}{scene==='drone'&&<path d={`M85 180V${180-85*p(2)}`} stroke={gold} strokeWidth="7"/>}{text(115,65,scene==='drone'?'Время опыта':'Тяга / привод',cyan)}{text(480,190,'Вес',gold)}{text(300,255,Math.abs(acceleration)<.05?'Силы скомпенсированы':acceleration>0?'Результирующая сила направлена вверх':'Результирующая сила направлена вниз')}</>;
    caption='Движение показывает направление результирующей силы. Значения ускорения приведены под моделью.';
  }else if(scene==='loop'){
    const sufficient=result.meets,r=60+40*p(1),angle=sufficient?t*Math.sqrt(10/b)*(.5+p(2)) : cycle(t*.2)*Math.PI;
    const maxAngle=c<2*b?Math.acos(clamp(1-c/b,-1,1)):Math.acos(clamp((2-2*c/b)/3,-1,1));
    const theta=sufficient?angle:Math.min(angle,maxAngle),x=300+r*Math.sin(theta),y=133+r*Math.cos(theta)+(sufficient?0:Math.max(0,angle-maxAngle)*15);
    body=<><circle cx="300" cy="133" r={r} fill="none" stroke="#64748b" strokeWidth="7"/><g data-moving-object="loop-cart" transform={`translate(${x} ${y}) rotate(${-theta*180/Math.PI})`}><rect x="-22" y="-17" width="44" height="21" rx="5" fill={sufficient?cyan:red}/></g>{line(455,130,455,130-15-55*soft(a,500),gold,4)}{text(470,157,'mg',gold)}{text(300,28,sufficient?'Контакт сохраняется':'Недостаточно энергии для полного прохода',sufficient?green:red)}{text(300,258,'Контакт и скорость зависят от высоты старта')}</>;
    caption='Схематичный проход петли. При нарушении условия контакта полный оборот не показывается.';
  }else if(scene==='wing'){
    body=<><g transform={`translate(300 150) scale(${.65+.4*p(1)} 1) translate(-300 -150)`}><path d={`M100 150Q280 ${135-65*p(2)} 505 148Q300 175 100 150Z`} fill="#334155" stroke={cyan} strokeWidth="3"/></g>{[70,100,200].map((y,i)=>{const points:[number,number][]=[[45,y],[220,y-12],[420,y],[555,y+8+25*p(2)]];return <g key={y}><path d={path(points)} fill="none" stroke="#164e63" strokeWidth="2"/>{packets(points,t*(.12+.25*p(0))+i*.1,7,i===1?gold:cyan)}</g>;})}{line(300,123,300,115-75*soft(result.readings[0].value,40),gold,4)}{text(420,45,'Подъёмная сила',gold)}{text(300,257,'Поток воздуха отклоняется крылом')}</>;
  }else if(scene==='suction'){
    const points:[number,number][]=[[70,190],[210,170],[250,120],[395,120],[490,165]];
    const inlet=12+25*p(1);
    body=<><path d="M70 205H210V175H250V85H420V165H520" fill="none" stroke="#475569" strokeWidth="20"/><path d={path(points)} fill="none" stroke="#0e7490" strokeWidth={inlet}/>{packets(points,t*(.05+.25*soft(c/b,2)),12)}{wheel(340,119,t*(100+350*p(0)),28)}{text(120,75,'Воздух с пылью',gold)}{text(470,75,'Контейнер',cyan)}{text(300,255,'Перепад давления поддерживает поток воздуха')}</>;
  }else if(scene==='membrane'){
    const target=60*soft(result.readings[1].value,20),angle=target*(1-Math.exp(-t*2)),cx=290+target*.3;
    body=<><rect x="100" y="75" width="210" height="115" rx="35" fill="#172554" stroke={cyan} strokeWidth="3"/><path d={`M260 80Q${cx} 130 260 185`} fill="none" stroke={gold} strokeWidth={2+5*p(2)}/><circle cx="410" cy="130" r="65" fill="#0f172a" stroke="#475569" strokeWidth="4"/><g data-moving-object="needle" transform={`rotate(${angle} 410 130)`}>{line(410,130,410,78,gold,4)}</g>{particle(410,130,'#fff',6)}{text(180,220,'Мембрана')}{text(410,220,'Стрелка')}{text(300,255,'Изменение давления смещает мембрану и стрелку')}</>;
    caption='Переход стрелки к установившемуся показанию изображён схематично. Для повтора нажмите «Сначала».';
  }else if(scene==='gas'||scene==='heat'||scene==='melt'||scene==='hammer'||scene==='cycle'){
    const pulse=(1-Math.cos(t*(scene==='hammer'?2+5*p(2):scene==='cycle'&&!result.meets?0:1.7)))/2;
    const moving=scene==='hammer'||scene==='cycle';
    const top=moving?80+(scene==='hammer'?20+55*p(1):50*result.level)*pulse:70+45*(scene==='gas'?p(1):1-result.level);
    const heatState=scene==='heat'?soft(result.readings[2].value,100):scene==='melt'?soft(result.readings[2].value,100):scene==='cycle'?p(0):p(0);
    const count=scene==='gas'?8+Math.round(20*p(2)):15;
    const temperature=scene==='gas'?a:scene==='heat'?Math.max(100,result.readings[2].value+273):300+1000*result.level;
    body=<><rect x="80" y="40" width="200" height="185" rx="10" fill="#0c2940" stroke="#64748b" strokeWidth="3"/><rect x="86" y={top} width="188" height={218-top} fill={`hsl(${210-190*heatState} 70% 35%)`} opacity={scene==='gas'?.2+.5*p(2):.55}/>{line(85,top,275,top,gold,8)}{line(180,20,180,top-5,'#94a3b8',7)}{Array.from({length:count},(_,i)=>{const rate=(.4+Math.sqrt(temperature/300))*(i%3+1);const x=100+155*(.5+.5*Math.sin(t*rate+i*2.3));const y=top+15+(197-top)*(.5+.5*Math.sin(t*rate*.73+i*4.1));return <circle key={i} cx={x} cy={y} r="3.5" fill={i%3?cyan:gold}/>;})}<g opacity={scene==='cycle'?.3+.7*p(2):1}>{packets(model.spec?.direction===-1?[[280,145],[450,145]]:[[450,145],[280,145]],t*(.12+.2*p(0)),scene==='cycle'?4+Math.round(8*p(2)):7,gold)}</g><rect x="450" y="100" width="65" height="90" rx="9" fill={scene==='cycle'?`hsl(${210-180*p(1)} 70% 30%)`:'#334155'} stroke={gold}/>{scene==='heat'&&<rect x="315" y="177" width={100*soft(result.readings[0].value,model.parameters[0].value*model.parameters[2].value/1000)} height="9" rx="4" fill={gold}/>}{text(180,253,scene==='gas'?'Частицы рабочего газа':scene==='hammer'?'Рабочий ход поршня':'Рабочая среда')}{text(480,80,model.spec?.direction===-1?'Отвод тепла':'Энергия',gold)}{scene==='cycle'&&<><path d="M350 60Q400 30 430 60L430 95Q390 120 350 95Z" fill="none" stroke={cyan} strokeWidth="2"/>{particle(350+80*pulse,60+35*cycle(t*.25),cyan,5)}</>}</>;
    caption=scene==='gas'?'Объём задаётся ползунком; тепловое движение частиц ускоряется при нагреве.':scene==='heat'?'Показан перенос теплоты и движение частиц. Конечная температура рассчитывается по выбранному времени.':scene==='melt'?'Показана передача энергии порошку; анимация не заменяет расчёт плавления.':'Повторный рабочий цикл показан в условном масштабе времени.';
  }else if(scene==='window'||scene==='panel'||scene==='absorption'||scene==='radiation'||scene==='laser'){
    const fraction=scene==='window'?b/100:scene==='absorption'?result.readings[0].value/100:scene==='panel'?c/100:clamp(result.level);
    const reverse=scene==='radiation'&&result.readings[0].value<0;
    const phase=t*.22;
    const area=scene==='window'?p(2):scene==='panel'?p(1):scene==='radiation'?p(2):.5;
    const aperture=scene==='absorption'?15+60*p(0):22;
    const intensity=scene==='radiation'?(.15+.85*p(1)):(scene==='window'||scene==='panel'||scene==='laser')?.2+.8*p(0):1;
    body=<><rect x="55" y="70" width="58" height="110" rx="10" fill="#334155" stroke={gold}/><rect x={303-aperture/2} y={scene==='absorption'?40:130-(40+60*area)} width={aperture} height={scene==='absorption'?175:80+120*area} rx="5" fill="#164e63" stroke={cyan}/>{scene==='laser'&&<circle cx="490" cy="130" r={20+15*soft(a*b/c,2)*grow} fill="none" stroke={red} strokeWidth={2+4*soft(a*b/c,2)} opacity={.2+.7*soft(a*b/c,2)}/>}<rect x="495" y="70" width="55" height="110" rx="10" fill="#334155" stroke={cyan}/>{[90,130,170].map((y,row)=><g key={y}>{line(120,y,285,y,'#78350f',2)}{line(322,y,490,scene==='laser'?130+(y-130)*(.1+.6*p(2)):y,'#164e63',2)}{Array.from({length:8},(_,i)=>{let x=120+370*cycle(phase+i/8+row*.07);if(reverse)x=610-x;const after=x>317;const pass=scene==='absorption'?(row===0?result.readings[0].value:result.readings[1].value)/100:fraction;const opacity=after&&scene!=='laser'&&scene!=='radiation'?clamp(pass):1;const yy=scene==='laser'&&after?130+(y-130)*(1-(x-317)/173)*(.3+.7*p(2)):y;return <circle key={i} cx={x} cy={yy} r={scene==='laser'?2+2*p(0):scene==='radiation'?2+4*p(2):4} fill={scene==='radiation'?`hsl(${20+40*p(0)} 90% 65%)`:row===0?gold:cyan} opacity={opacity*intensity}/>;})}</g>)}{scene==='laser'&&<circle cx="490" cy="130" r={5+14*Math.sqrt(p(2))} fill={gold} opacity=".55"/>}{text(85,210,'Источник',gold)}{text(305,245,scene==='window'?'Тонировка регулирует прошедший поток':scene==='panel'?'Свет превращается в электрическую энергию':scene==='absorption'?'Красный и ИК-каналы поглощаются по-разному':scene==='laser'?'Фокусировка меняет плотность энергии':'Тепловое излучение и обмен со средой')}{text(520,210,'Приёмник',cyan)}</>;
    caption='Импульсы обозначают перенос энергии. Их скорость условная; интенсивность и геометрия зависят от параметров.';
  }else if(scene==='circuit'){
    const points:[number,number][]=[[110,115],[110,55],[490,55],[490,205],[110,205],[110,115]],rate=.06+.3*soft(result.readings[0].value,20);
    body=<><path d={path(points)} fill="none" stroke="#0e7490" strokeWidth="4"/>{packets(points,t*rate,12)}{line(90,105,130,105,gold,5)}{line(98,125,122,125,gold,3)}<circle cx="490" cy="130" r={38+20*soft(result.readings[2].value,100)*grow} fill={red} opacity={.05+.3*soft(result.readings[2].value,100)}/><rect x="462" y="100" width="56" height="60" rx="7" fill={`hsl(${35-30*result.level} 75% ${20+20*result.level}%)`} stroke={gold} strokeWidth="3"/>{text(155,125,'U',gold)}{text(490,135,'R','#fff')}{text(300,250,'Условные носители заряда движутся по замкнутой цепи')}</>;
  }else if(scene==='capacitor'){
    const gap=25+65*p(1),charge=(1-Math.cos(t*1.4))/2,plate=50+100*p(0);
    body=<><rect x={305-gap} y={132-plate/2} width={2*gap-10} height={plate} fill="#164e63" opacity={.15+.6*p(2)}/>{line(300-gap,132-plate/2,300-gap,132+plate/2,cyan,9)}{line(300+gap,132-plate/2,300+gap,132+plate/2,gold,9)}{Array.from({length:8},(_,i)=><g key={i} opacity={.1+.9*charge*soft(result.readings[0].value,15)}>{text(280-gap,70+i*18,'+',cyan)}{text(320+gap,70+i*18,'−',gold)}{line(310-gap,66+i*18,290+gap,66+i*18,'#164e63',1)}</g>)}{packets([[75,125],[280-gap,125]],t*.2,6,cyan)}{text(300,30,'Диэлектрик')}{text(300,250,'Повторный цикл накопления и снятия заряда')}</>;
    caption='Накопление заряда показано схематично; геометрия и ёмкость задаются ползунками.';
  }else if(scene==='humidity'){
    const dew=result.readings[0].value,condensing=c<=dew,count=5+Math.round(p(1)*16);
    body=<><rect x="460" y="40" width="25" height="180" rx="7" fill={`hsl(${215-180*p(2)} 70% 35%)`} stroke={cyan}/>{Array.from({length:count},(_,i)=>{const x=70+360*cycle(t*(.05+.05*p(0))+i*.173),y=65+130*(.5+.5*Math.sin(t*.5+i*1.7));return <circle key={i} cx={x} cy={y} r="4" fill={cyan} opacity=".55"/>;})}{condensing&&Array.from({length:8},(_,i)=><circle key={i} cx={470+Math.sin(i)*6} cy={65+145*cycle(t*(.1+.1*soft(dew-c,10))+i/8)} r={2+3*soft(dew-c,10)} fill="#bae6fd"/>)}{text(210,40,'Водяной пар')}{text(430,245,condensing?'На поверхности образуется конденсат':'Поверхность выше точки росы',condensing?gold:green)}</>;
  }else if(scene==='fission'){
    const phase=cycle(t*(.25+.3*p(1))),split=clamp((phase-.35)*3);
    body=<><rect x="95" y="40" width="180" height="180" rx="35" fill="#172554" stroke={cyan}/><circle cx={185-split*40} cy="125" r={20-4*split} fill={gold}/><circle cx={185+split*40} cy="125" r={20-4*split} fill={cyan}/>{particle(110+75*clamp(phase/.35),125,'#f8fafc',4)}{[0,1,2].map(i=><circle key={i} cx={185+split*(45+15*i)} cy={125+split*(i-1)*50} r="3" fill="#fff"/>)}{packets([[280,125],[430,125]],t*(.1+.3*p(0)),7,gold)}{wheel(485,125,t*(30+90*p(2)),42)}{text(185,250,'Один акт деления')}{text(480,250,'Преобразование энергии')}</>;
    caption='Повторяется схема отдельного деления и передачи теплоты. Развитие цепной реакции не моделируется.';
  }else if(scene==='induction'){
    const field=Math.sin(t*(1+3*p(2))),current=Math.cos(t*(1+3*p(2)));
    body=<>{[160,430].map((x,i)=><g key={x}>{Array.from({length:i?3+Math.round(12*p(0)):7},(_,j)=><ellipse key={j} cx={x+j*(i?3:6)} cy="130" rx="18" ry="68" fill="none" stroke={i?gold:cyan} strokeWidth="3"/>)}</g>)}{Array.from({length:6},(_,i)=><path key={i} d={`M200 ${65+i*24}Q305 ${45+i*30}430 ${65+i*24}`} fill="none" stroke={field>0?cyan:gold} strokeWidth="2" opacity={.15+(.2+.6*p(1))*Math.abs(field)}/>)}{packets([[450,60],[520,60],[520,205],[450,205],[450,60]],current*(.03+.2*soft(result.readings[0].value,20)),7,gold)}{text(180,30,'Передающая катушка',cyan)}{text(455,30,'Приёмная катушка',gold)}{text(300,255,'Меняющийся магнитный поток создаёт переменную ЭДС')}</>;
  }else if(scene==='resonance'){
    const angle=t*(.6+1.5*p(0)),response=result.level;
    body=<><rect x="100" y="45" width="55" height="170" rx="15" fill="#164e63"/><rect x="445" y="45" width="55" height="170" rx="15" fill="#164e63"/>{[75,105,135,165,195].map(y=><line key={y} x1="160" y1={y} x2="440" y2={y} stroke="#164e63" strokeWidth="2"/>)}<ellipse cx="300" cy="115" rx={30+response*45} ry={10+25*p(2)} fill="none" stroke="#475569"/><g data-moving-object="spin" transform={`translate(300 180)`}>{line(0,0,(30+response*45)*Math.cos(angle),-65+22*Math.sin(angle),gold,5)}</g>{packets([[80,125],[265,125]],t*(.08+.2*p(1)),5,cyan)}{text(300,28,'Резонансный отклик')}{text(300,252,'Совпадение частот усиливает отклик',response>.5?green:gold)}</>;
  }else if(scene==='electron'){
    const angle=1.8*soft(result.readings[2].value,1.8),radius=angle>0?Math.min(330/angle,125/(1-Math.cos(angle))):330;
    const theta=cycle(t*(.18+.2*p(0)))*angle;
    const curve=Array.from({length:81},(_,i)=>[100+radius*Math.sin(angle*i/80),80+radius*(1-Math.cos(angle*i/80))] as [number,number]);
    body=<><rect x="75" y="45" width="450" height="170" rx="12" fill="#172554" opacity=".7"/>{Array.from({length:18},(_,i)=><text key={i} x={105+(i%6)*75} y={75+Math.floor(i/6)*60} fill="#334155" fontSize="18">×</text>)}<path d={path(curve)} fill="none" stroke={cyan} strokeWidth="2"/>{particle(100+radius*Math.sin(theta),80+radius*(1-Math.cos(theta)),gold,7)}{text(300,28,'Электрон в поперечном магнитном поле')}{text(300,250,'Поле искривляет пучок; напряжение меняет импульс')}</>;
    caption='Скорость и кривизна визуально масштабированы. При сильном изгибе показан начальный участок траектории.';
  }else if(scene==='conductor'){
    const balance=result.readings[0].value-result.readings[1].value,y=140-soft(balance,10)*35*(1-Math.exp(-t));
    body=<>{Array.from({length:18},(_,i)=><text key={i} x={110+(i%6)*75} y={65+Math.floor(i/6)*65} fill="#164e63" fontSize="22">×</text>)}{line(300-(60+120*p(2)),y,300+(60+120*p(2)),y,gold,10)}{packets([[300-(55+120*p(2)),y],[300+(55+120*p(2)),y]],t*(.12+.25*p(1)),7,cyan)}{line(300,y-8,300,y-20-65*soft(result.readings[0].value,10),cyan,3)}{text(390,y-50,'Сила Ампера',cyan)}{text(300,250,'Ток и магнитное поле создают подъёмную силу')}</>;
  }else if(scene==='plasma'){
    const count=6+Math.round(p(2)*14),radius=4+20*soft(Math.sqrt(a)/b,3);
    body=<><ellipse cx="300" cy="130" rx="165" ry="82" fill="none" stroke="#164e63" strokeWidth="35"/><ellipse cx="300" cy="130" rx="165" ry="82" fill="none" stroke={cyan} strokeWidth="2"/>{Array.from({length:count},(_,i)=>{const angle=t*(.35+.5*Math.sqrt(a/25))+i*2*Math.PI/count,gyration=t*(2+3*p(1))+i;return <circle key={i} cx={300+165*Math.cos(angle)+radius*Math.cos(gyration)} cy={130+70*Math.sin(angle)+radius*Math.sin(gyration)} r={2.5+1.5*p(2)} opacity={.45+.5*p(2)} fill={i%2?gold:cyan}/>;})}{text(300,25,'Частицы в магнитном поле')}{text(300,255,'Поле меняет кривизну траекторий; плотность — число маркеров')}</>;
    caption='Схема движения заряженных частиц; не расчёт устойчивости плазмы или скорости термоядерной реакции.';
  }
  const specific=deviceScene(model,values,result,time);
  if(specific){body=specific.body;caption=specific.caption;}
  return <div className="space-y-2"><svg viewBox="0 0 600 275" className="w-full rounded-xl bg-slate-950 border border-slate-800" role="img" aria-label={`Анимированная модель: ${model.title}. ${result.explanation}`} data-animation-time={time.toFixed(3)} data-animation-scene={scene}><defs><pattern id={`eng-grid-${id}`} width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0V25" fill="none" stroke="#1e293b" strokeWidth=".6"/></pattern></defs><rect width="600" height="275" fill={`url(#eng-grid-${id})`}/>{body}</svg><p className="text-[11px] leading-relaxed text-slate-500">{caption}</p></div>;
}
