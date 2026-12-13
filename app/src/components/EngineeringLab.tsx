import { ContextHelper } from './ContextHelper';
import { modelHelp } from '../utils/contextHelp';
import { EngineeringIndicators } from './EngineeringIndicators';
import { engineeringNumber } from '../utils/engineeringNumber';
import {ENGINEERING_ANIMATION_EFFECTS} from '../data/engineeringAnimationEffects';
import {EngineeringAnimation} from './EngineeringAnimation';
import {useEngineeringAnimation} from '../hooks/useEngineeringAnimation';
import React, { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { RotateCcw, SlidersHorizontal, CheckCircle2, AlertCircle, Pause, Play, SkipBack } from 'lucide-react';
import type { EngineeringModel } from '../data/engineeringModels';
import { evaluateEngineeringModel } from '../utils/engineeringPhysics';
const EngineeringModel3D = lazy(() => import('./EngineeringModel3D'));


export function EngineeringLab({ model, modelViewRequest = 0 }: { model: EngineeringModel; modelViewRequest?: number }) {
  const [values,setValues]=useState(model.parameters.map(p=>p.value));
  const [view, setView] = useState<'diagram' | '3d'>(modelViewRequest ? '3d' : 'diagram');
  useEffect(() => {
    if (modelViewRequest) setView('3d');
  }, [modelViewRequest]);
  const has3D = /^g(?:[789]|1[01])-/.test(model.deviceId ?? '');
  const [changedIndex, setChangedIndex] = useState<number | null>(null);
  const result = useMemo(() => evaluateEngineeringModel(model, values), [model, values]);
  const animation=useEngineeringAnimation();
  return <div ref={animation.rootRef} className="space-y-5 rounded-2xl border border-sky-500/25 bg-slate-900/80 p-4 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><h4 className="flex items-center gap-2 font-bold text-white"><SlidersHorizontal className="w-4 h-4 text-sky-400"/>{model.title}</h4><button onClick={()=>{setValues(model.parameters.map(p=>p.value));setChangedIndex(null);animation.restart();}} className="flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300"><RotateCcw className="w-3 h-3"/>Вернуть настройки</button></div>
    <div className="flex flex-wrap gap-2 items-center rounded-xl border border-slate-800 bg-slate-950/40 p-3">
      <button onClick={()=>animation.setPlaying(!animation.playing)} aria-pressed={animation.playing} className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 px-3 py-2 text-xs font-bold text-white">{animation.playing?<Pause className="w-3.5 h-3.5"/>:<Play className="w-3.5 h-3.5"/>}{animation.playing?'Пауза':'Запустить анимацию'}</button>
      <button onClick={animation.restart} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300"><SkipBack className="w-3.5 h-3.5"/>Сначала</button>
      <label className="flex items-center gap-2 text-xs text-slate-400">Скорость анимации<select value={animation.speed} onChange={e=>animation.setSpeed(Number(e.target.value))} className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-slate-200"><option value={.5}>0,5×</option><option value={1}>1×</option><option value={2}>2×</option></select></label>
      <span className="text-[10px] text-slate-500">{animation.playing?'Условный масштаб времени':'Анимация приостановлена'}</span>
    </div>
    {has3D && (
      <div role="group" aria-label="Вид модели" className="section-switch inline-flex gap-1 rounded-xl border border-slate-800 bg-slate-950 p-1">
        {(['diagram', '3d'] as const).map(mode => (
          <button key={mode} aria-pressed={view === mode} onClick={() => setView(mode)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${view === mode ? 'bg-sky-600 text-white' : 'text-slate-400'}`}>
            {mode === 'diagram' ? 'Схема' : '3D'}
          </button>
        ))}
      </div>
    )}
    <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(220px,28%)]">
      <div className="min-w-0">
        {has3D && view === '3d' ? (
          <Suspense fallback={<p role="status" className="text-sm text-slate-400">Загружается 3D-модель…</p>}>
            <EngineeringModel3D model={model} values={values} result={result} time={animation.time} />
          </Suspense>
        ) : (
          <EngineeringAnimation model={model} values={values} result={result} time={animation.time}/>
        )}
      </div>
      <EngineeringIndicators model={model} values={values} result={result} changedIndex={changedIndex} />
    </div>
    <div className="grid gap-4 sm:grid-cols-3">{model.parameters.map((p,i)=><div key={p.label} className="space-y-2"><label htmlFor={`engineering-param-${i}`} className="block text-xs text-slate-300 min-h-8">{p.label}</label><output htmlFor={`engineering-param-${i}`} className="block font-mono text-base font-bold text-sky-300">{engineeringNumber(values[i])} {p.unit}</output><input id={`engineering-param-${i}`} type="range" min={p.min} max={p.max} step={p.step} value={values[i]} onChange={event=>{const next=Number(event.target.value);setChangedIndex(i);setValues(old=>old.map((value,index)=>index===i?next:value));}} className="w-full accent-sky-400"/><div className="flex justify-between text-[10px] text-slate-500"><span>{engineeringNumber(p.min)}</span><span>{engineeringNumber(p.max)}</span></div><p className="text-[11px] leading-relaxed text-slate-400">{ENGINEERING_ANIMATION_EFFECTS[model.kind][i]}</p></div>)}</div>
    <div role="status" className={`flex gap-2 rounded-xl border p-3 text-sm ${result.meets?'border-emerald-500/30 bg-emerald-500/10 text-emerald-300':'border-amber-500/30 bg-amber-500/10 text-amber-300'}`}>{result.meets?<CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5"/>:<AlertCircle className="w-4 h-4 shrink-0 mt-0.5"/>}<div>
      <strong>{result.meets?'Условие учебного опыта выполнено':'Измените настройки для выполнения условия'}</strong>
      <p className="mt-1 text-xs">{model.condition}</p>
      <p className="sr-only">{model.parameters.map((param, index) => param.label + ': ' + engineeringNumber(values[index]) + ' ' + param.unit).join('. ')}. {result.explanation}</p>
    </div></div>
    <ContextHelper title="Помощник по модели" options={modelHelp(model, values, result)} />
    <p className="text-sm text-slate-300">{result.explanation}</p><p className="rounded-lg bg-slate-950/70 p-3 font-mono text-xs text-sky-300">{result.formula}</p><p className="text-xs leading-relaxed text-slate-400">{model.note}</p>
  </div>;
}
