import { useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { smartGlassMechanism } from '../data/smartGlass';

const modes = [
  { id: 'clear', label: 'Осветлить' },
  { id: 'tinted', label: 'Затемнить' },
] as const;

export function SmartGlassMechanism() {
  const [mode, setMode] = useState<'clear' | 'tinted'>('clear');
  const tinted = mode === 'tinted';
  const Direction = tinted ? ArrowRight : ArrowLeft;

  return <section aria-labelledby="smart-glass-mechanism" className="space-y-4 rounded-2xl border border-sky-500/25 bg-slate-900/70 p-5 sm:p-6">
    <h3 id="smart-glass-mechanism" className="text-lg font-bold text-white">Почему стекло темнеет</h3>
    <p className="text-sm leading-relaxed text-slate-300">
      Между стёклами находятся прозрачные электроды и тонкие слои. Ионы — заряженные частицы — проходят через электролит между слоем-накопителем и активным покрытием.
    </p>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Полярность управляющего напряжения">
      {modes.map(({ id, label }) => <button key={id} type="button" aria-pressed={mode === id} onClick={() => setMode(id)}
        className={'rounded-lg border px-3 py-2 text-sm font-semibold focus-visible:outline-sky-400 ' +
          (mode === id ? 'border-sky-400 bg-sky-600 text-white' : 'border-slate-700 text-sky-300')}>
        {label}
      </button>)}
    </div>
    <div className="grid grid-cols-3 gap-1 text-center text-xs font-semibold text-slate-300 sm:text-sm">
      <span>Слой-накопитель</span>
      <span>Электролит</span>
      <span>Слой оксида вольфрама</span>
    </div>
    <div className="relative grid h-20 grid-cols-3 overflow-hidden rounded-xl border border-slate-600" aria-hidden="true">
      <div className="border-r border-slate-600 bg-sky-500/20" />
      <div className="flex items-center justify-center bg-slate-500/20"><Direction className="size-7 text-sky-300" /></div>
      <div className={'border-l border-slate-600 motion-safe:transition-colors motion-safe:duration-500 ' +
        (tinted ? 'bg-[#123960]' : 'bg-sky-500/10')} />
      <div className={'absolute top-1/2 flex -translate-x-1/2 -translate-y-1/2 gap-1 motion-safe:transition-[left] motion-safe:duration-500 ' +
        (tinted ? 'left-5/6' : 'left-1/6')}>
        {[0, 1, 2].map(ion => <span key={ion} className="grid size-5 place-items-center rounded-full bg-amber-300 text-xs font-bold text-slate-950">+</span>)}
      </div>
    </div>
    <p role="status" className="text-sm leading-relaxed text-slate-200">{smartGlassMechanism[mode]}</p>
    <p className="text-xs text-slate-400">Схема условная. Кнопки переключают полярность, а стрелка показывает направление переноса ионов.</p>
  </section>;
}
