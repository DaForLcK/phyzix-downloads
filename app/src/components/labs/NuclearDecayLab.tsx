import React, { useState, useMemo } from 'react';
import { ShieldAlert, Sparkles, Activity, Timer } from 'lucide-react';

interface NuclearDecayLabProps {
  onAskAI: (prompt: string) => void;
}

const ISOTOPES = [
  { name: 'Углерод-14 (¹⁴C)', halfLife: '5 730 лет', app: 'Радиоуглеродный анализ древних артефактов' },
  { name: 'Йод-131 (¹³¹I)', halfLife: '8 суток', app: 'Медицинская радиотерапия щитовидной железы' },
  { name: 'Радон-222 (²²²Rn)', halfLife: '3.8 суток', app: 'Природный газ в подвалах и шахтах' },
  { name: 'Уран-238 (²³⁸U)', halfLife: '4.5 млрд лет', app: 'Определение возраста Земли и метеоритов' },
];

export const NuclearDecayLab: React.FC<NuclearDecayLabProps> = ({ onAskAI }) => {
  const [isotopeIdx, setIsotopeIdx] = useState<number>(0);
  const [halfLivesPassed, setHalfLivesPassed] = useState<number>(1); // 0 to 5 half-lives
  const [initialAtoms, setInitialAtoms] = useState<number>(100);

  const selectedIsotope = ISOTOPES[isotopeIdx];

  // N(t) = N0 * 2^(-t/T) — keep the exact value for readouts.
  const remainingAtoms = useMemo(() => initialAtoms * Math.pow(0.5, halfLivesPassed), [initialAtoms, halfLivesPassed]);
  const gridRemainingAtoms = Math.round(remainingAtoms);
  const decayedAtoms = initialAtoms - remainingAtoms;
  const remainingPercent = ((remainingAtoms / initialAtoms) * 100).toFixed(1);
  const decayedPercent = ((decayedAtoms / initialAtoms) * 100).toFixed(1);
  const formatAtoms = (value: number) => (Number.isInteger(value) ? String(value) : value.toFixed(1));

  const handleAskAI = () => {
    const prompt = `Объясни закон радиоактивного распада для 9 и 11 классов: N = N₀ · 2^(-t/T).
Изотоп: ${selectedIsotope.name}, период полураспада T = ${selectedIsotope.halfLife}.
Прошло периодов полураспада: ${halfLivesPassed}. Осталось нераспавшихся ядер: ${remainingPercent}%.
Объясни, как работает радиоуглеродное датирование или датчики дыма с америцием-241, выдели формулы жирным и добавь бытовой лайфхак по безопасности.`;
    onAskAI(prompt);
  };

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xl backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-3 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              Закон радиоактивного распада и ядерная физика
              <span className="text-xs px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-medium">9, 11 класс</span>
            </h3>
            <p className="text-xs text-slate-400">
              Период полураспада T₁/₂, экспоненциальный распад ядер и радиоуглеродное датирование
            </p>
          </div>
        </div>

        <button
          onClick={handleAskAI}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-500 text-white transition-all shadow-sm"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Спросить помощника про полураспад
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Visual Grid of Atoms */}
        <div className="lg:col-span-7 flex flex-col bg-slate-950/60 rounded-xl border border-slate-800/80 p-4">
          <div className="flex items-center justify-between text-xs mb-3">
            <span className="font-mono text-rose-300 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
              <strong>N = N₀ · 2^(-t / T)</strong>
            </span>
            <span className="text-slate-400">
              Прошло времени: <strong>{halfLivesPassed} T₁/₂</strong>
            </span>
          </div>

          {/* Visual Matrix of 100 Atoms */}
          <div className="grid grid-cols-10 gap-1.5 p-3 rounded-xl bg-slate-950 border border-slate-800 mb-4 justify-items-center">
            {Array.from({ length: 100 }).map((_, i) => {
              const isAlive = i < gridRemainingAtoms;
              return (
                <div
                  key={i}
                  className={`w-4 h-4 rounded-full transition-all duration-300 flex items-center justify-center text-[7px] font-bold ${
                    isAlive
                      ? 'bg-rose-500 text-white shadow-[0_0_8px_rgba(244,63,94,0.6)] animate-pulse'
                      : 'bg-slate-800 text-slate-500 border border-slate-700'
                  }`}
                  title={isAlive ? 'Радиоактивное материнское ядро' : 'Стабильное дочернее ядро (распалось)'}
                >
                  {isAlive ? '●' : '○'}
                </div>
              );
            })}
          </div>

          {/* Readout statistics */}
          <div className="grid grid-cols-2 gap-3 text-center text-xs">
            <div className="p-2.5 rounded-lg bg-rose-950/20 border border-rose-900/40">
              <span className="text-[10px] text-slate-400 block">Осталось активных ядер:</span>
              <strong className="text-lg font-bold text-rose-400 font-mono">
                {remainingPercent}% ({formatAtoms(remainingAtoms)} из {initialAtoms})
              </strong>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Распалось ядер:</span>
              <strong className="text-lg font-bold text-slate-300 font-mono">
                {decayedPercent}% ({formatAtoms(decayedAtoms)} из {initialAtoms})
              </strong>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="lg:col-span-5 space-y-4">
          {/* Isotope picker */}
          <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800">
            <label className="text-xs font-semibold text-slate-300 block mb-2">Выберите радиоактивный изотоп:</label>
            <div className="grid grid-cols-2 gap-1.5">
              {ISOTOPES.map((iso, idx) => (
                <button
                  key={iso.name}
                  onClick={() => setIsotopeIdx(idx)}
                  className={`p-2 rounded-lg text-left border transition-all ${
                    isotopeIdx === idx
                      ? 'bg-rose-500/20 border-rose-400 text-rose-200 font-semibold'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="text-[11px] font-bold truncate">{iso.name}</div>
                  <div className="text-[9px] text-slate-400 font-mono mt-0.5">T = {iso.halfLife}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Half Lives Slider */}
          <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800 space-y-2">
            <div className="flex justify-between text-xs text-slate-300">
              <span className="flex items-center gap-1">
                <Timer className="w-3.5 h-3.5 text-amber-400" /> Число полураспадов (t/T):
              </span>
              <span className="font-mono font-bold text-rose-400">{halfLivesPassed}T</span>
            </div>
            <input
              type="range"
              aria-label="Число прошедших периодов полураспада"
              min="0"
              max="5"
              step="1"
              value={halfLivesPassed}
              onChange={(e) => setHalfLivesPassed(Number(e.target.value))}
              className="w-full accent-rose-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>0 (100%)</span>
              <span>1T (50%)</span>
              <span>2T (25%)</span>
              <span>3T (12.5%)</span>
              <span>5T (3.1%)</span>
            </div>
          </div>

          {/* Lifehack */}
          <div className="p-3.5 rounded-xl bg-rose-950/20 border border-rose-900/40 text-xs text-slate-300 space-y-1">
            <strong className="text-rose-300 block">🛡️ Радиационная безопасность дома:</strong>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Радон-222 — тяжелый радиоактивный газ без цвета и запаха, который просачивается из гранитных пластов почвы в подвалы и цокольные этажи домов. Регулярное проветривание или приточная вентиляция подвала снижает концентрацию радона в 10 раз, защищая легкие от альфа-излучения.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
