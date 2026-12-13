import React, { useState } from 'react';
import { RotateCcw, Scale, Sparkles } from 'lucide-react';
import { calculateLever } from '../../utils/leverPhysics';

const format = (n: number) => n.toLocaleString('ru-RU', { maximumFractionDigits: 2 });
const initial = { leftMass: 2, leftArm: 40, rightMass: 1, rightArm: 40 };
export const LeverLab: React.FC<{ onAskAI: (prompt: string) => void }> = ({ onAskAI }) => {
  const [values, setValues] = useState(initial);
  const { leftMass, leftArm, rightMass, rightArm } = values;
  const physics = calculateLever(leftMass, leftArm, rightMass, rightArm);
  const { leftForce, rightForce, leftMoment, rightMoment, balanced, direction, tiltDeg } = physics;
  const status = balanced ? 'Рычаг в равновесии' : direction === 'left' ? 'Левая сторона опускается' : 'Правая сторона опускается';
  const rad = tiltDeg * Math.PI / 180;
  const position = (distance: number) => ({ x: 350 + distance * 2.2 * Math.cos(rad), y: 145 + distance * 2.2 * Math.sin(rad) });
  const left = position(-leftArm), right = position(rightArm);
  const control = (key: keyof typeof initial, label: string, unit: string, min: number, max: number, step: number, color: string) => (
    <div className="space-y-2">
      <label htmlFor={`lever-${key}`} className="flex justify-between gap-2 text-sm text-slate-300"><span>{label}</span><output className={`font-mono font-bold ${color}`}>{format(values[key])} {unit}</output></label>
      <input id={`lever-${key}`} type="range" min={min} max={max} step={step} value={values[key]} onChange={e => setValues(prev => ({...prev, [key]: Number(e.target.value)}))} className="w-full accent-sky-400" />
      <div className="flex justify-between text-[10px] text-slate-500"><span>{min} {unit}</span><span>{max} {unit}</span></div>
    </div>
  );
  return (
    <section aria-label="Виртуальная модель рычага" className="rounded-2xl border border-slate-700 bg-slate-900/90 p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap justify-between items-start gap-3">
        <div><h3 className="flex items-center gap-2 font-bold text-white text-lg"><Scale className="w-5 h-5 text-sky-400" />Виртуальный практикум: правило рычага</h3><p className="text-xs text-slate-400 mt-1">Меняйте грузы и плечи. Найдите положение, при котором моменты сил равны.</p></div>
        <button onClick={() => setValues(initial)} className="flex items-center gap-1 text-xs text-slate-300 border border-slate-700 rounded-lg px-3 py-2"><RotateCcw className="w-3 h-3" />Сбросить модель</button>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="text-xs px-3 py-2 rounded-lg bg-slate-800 text-sky-300" onClick={() => setValues({leftMass:2,leftArm:40,rightMass:2,rightArm:40})}>Равные плечи</button>
        <button className="text-xs px-3 py-2 rounded-lg bg-slate-800 text-amber-300" onClick={() => setValues({leftMass:4,leftArm:20,rightMass:1,rightArm:80})}>Выигрыш в силе ×4</button>
        <button className="text-xs px-3 py-2 rounded-lg bg-slate-800 text-rose-300" onClick={() => setValues({leftMass:1,leftArm:30,rightMass:3,rightArm:60})}>Нарушить равновесие</button>
      </div>
      <div className="bg-slate-950 rounded-xl border border-slate-800 overflow-hidden">
        <svg viewBox="0 0 700 340" className="w-full" role="img" aria-label={`Модель рычага. ${status}. Слева ${format(leftMass)} кг на расстоянии ${leftArm} см, справа ${format(rightMass)} кг на расстоянии ${rightArm} см.`}>
          <defs><pattern id="lever-grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M 25 0 L 0 0 0 25" fill="none" stroke="#1e293b" strokeWidth="0.6" /></pattern></defs>
          <rect width="700" height="340" fill="url(#lever-grid)" />
          <text x="350" y="30" textAnchor="middle" fill={balanced ? '#34d399' : '#cbd5e1'} fontSize="15" fontWeight="700">{status}</text>
          <line x1="95" y1="145" x2="605" y2="145" stroke="#475569" strokeDasharray="5 6" />
          <path d="M350 151 L318 260 L382 260 Z" fill="#334155" stroke="#64748b" strokeWidth="2" />
          <rect x="300" y="260" width="100" height="10" rx="4" fill="#475569" />
          <g transform={`rotate(${tiltDeg} 350 145)`} style={{transition:'transform 300ms ease'}}>
            <rect x="110" y="137" width="480" height="16" rx="5" fill="#64748b" stroke="#94a3b8" />
            {Array.from({length:21},(_,i) => <line key={i} x1={130+i*22} x2={130+i*22} y1="138" y2={i%5===0?152:145} stroke="#e2e8f0" strokeWidth="1" />)}
          </g>
          <circle cx="350" cy="145" r="7" fill="#f8fafc" stroke="#0f172a" strokeWidth="3" />
          <text x="350" y="292" textAnchor="middle" fill="#94a3b8" fontSize="12">Опора</text>
          {[{point:left,mass:leftMass,force:leftForce,color:'#38bdf8',name:'m₁'}, {point:right,mass:rightMass,force:rightForce,color:'#fbbf24',name:'m₂'}].map(({point,mass,force,color,name}) => <g key={name}>
            <line x1={point.x} x2={point.x} y1={point.y} y2={point.y+24} stroke={color} strokeWidth="2" />
            <rect x={point.x-36} y={point.y+24} width="72" height="40" rx="7" fill={color} />
            <text x={point.x} y={point.y+49} textAnchor="middle" fill="#0f172a" fontWeight="700" fontSize="14">{format(mass)} кг</text>
            <line x1={point.x} x2={point.x} y1={point.y+69} y2={point.y+96} stroke={color} strokeWidth="2" />
            <path d={`M${point.x-5} ${point.y+89} L${point.x} ${point.y+96} L${point.x+5} ${point.y+89}`} fill="none" stroke={color} strokeWidth="2" />
            <text x={point.x+12} y={point.y+88} fill={color} fontSize="12">{format(force)} Н</text>
          </g>)}
          <text x="180" y="70" textAnchor="middle" fill="#38bdf8" fontSize="14">l₁ = {leftArm} см</text>
          <text x="520" y="70" textAnchor="middle" fill="#fbbf24" fontSize="14">l₂ = {rightArm} см</text>
          <text x="350" y="325" textAnchor="middle" fill="#94a3b8" fontSize="11">Наклон схематичный; расчёты — для горизонтального положения.</text>
        </svg>
      </div>
      <div className="grid md:grid-cols-2 gap-5">
        <div className="rounded-xl border border-sky-500/30 p-4 space-y-4"><h4 className="font-bold text-sky-300 text-sm">Левая сторона</h4>{control('leftMass','Масса левого груза','кг',0.5,10,0.5,'text-sky-300')}{control('leftArm','Расстояние слева до опоры','см',10,100,10,'text-sky-300')}</div>
        <div className="rounded-xl border border-amber-500/30 p-4 space-y-4"><h4 className="font-bold text-amber-300 text-sm">Правая сторона</h4>{control('rightMass','Масса правого груза','кг',0.5,10,0.5,'text-amber-300')}{control('rightArm','Расстояние справа до опоры','см',10,100,10,'text-amber-300')}</div>
      </div>
      <div className="grid sm:grid-cols-3 gap-3 text-sm">
        <div className="rounded-xl bg-sky-500/10 border border-sky-500/20 p-3"><p className="text-sky-300 text-xs">Момент слева M₁</p><p className="text-white font-mono text-lg mt-1">{format(leftMoment)} Н·м</p><p className="text-slate-400 text-xs">{format(leftForce)} Н × {format(leftArm/100)} м</p></div>
        <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-3"><p className="text-amber-300 text-xs">Момент справа M₂</p><p className="text-white font-mono text-lg mt-1">{format(rightMoment)} Н·м</p><p className="text-slate-400 text-xs">{format(rightForce)} Н × {format(rightArm/100)} м</p></div>
        <div className="rounded-xl bg-slate-800 border border-slate-700 p-3" role="status"><p className="text-slate-300 text-xs">Сравнение моментов</p><p className={`font-mono text-lg mt-1 ${balanced?'text-emerald-300':'text-white'}`}>M₁ {balanced?'=':direction==='left'?'>':'<'} M₂</p><p className="text-slate-400 text-xs">{balanced?'Вращения нет':direction==='left'?'Слева момент больше':'Справа момент больше'}</p></div>
      </div>
      <div className="rounded-xl bg-slate-950/60 p-4 text-sm text-slate-300 space-y-2"><p className="font-bold text-white">Правило рычага: F₁ · l₁ = F₂ · l₂</p><p>Сила тяжести F = m · g. Для равновесия m₁ · l₁ = m₂ · l₂. При заданных плечах справа нужен груз {format(physics.requiredRightMass)} кг.</p><p className="text-xs text-slate-400">Идеальный невесомый рычаг без трения. Используем g = 10 Н/кг. Плечи в расчётах переведены из сантиметров в метры.</p></div>
      <button onClick={() => onAskAI(`Объясни правило рычага для 7 класса: слева ${leftMass} кг на плече ${leftArm} см, справа ${rightMass} кг на плече ${rightArm} см. Моменты ${leftMoment} и ${rightMoment} Н·м. Почему ${balanced?'рычаг в равновесии':direction==='left'?'левая сторона опускается':'правая сторона опускается'}?`)} className="inline-flex items-center gap-2 text-sm text-indigo-300"><Sparkles className="w-4 h-4" />Разобрать опыт с помощником</button>
    </section>
  );
};
