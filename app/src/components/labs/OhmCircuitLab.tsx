import React, { useEffect, useState, useMemo } from 'react';
import { Zap, Sparkles, AlertTriangle, ShieldCheck, Power } from 'lucide-react';

interface OhmCircuitLabProps {
  onAskAI: (prompt: string) => void;
}

function readCircuitSettings() {
  try { return JSON.parse(sessionStorage.getItem('phyzix_ohm_experiment') ?? '{}') ?? {}; }
  catch { return {}; }
}

export const OhmCircuitLab: React.FC<OhmCircuitLabProps> = ({ onAskAI }) => {
  const [voltage, setVoltage] = useState<number>(() => readCircuitSettings().voltage ?? 12); // Volts
  const [resistance, setResistance] = useState<number>(() => readCircuitSettings().resistance ?? 6); // Ohms
  const [isSwitchClosed, setIsSwitchClosed] = useState<boolean>(() => readCircuitSettings().isSwitchClosed ?? true);
  useEffect(() => {
    try {
      sessionStorage.setItem('phyzix_ohm_experiment', JSON.stringify({ voltage, resistance, isSwitchClosed }));
    } catch {}
  }, [voltage, resistance, isSwitchClosed]);

  // Ohm's Law and Power calculations
  const { current, power, heatJoules, isOverload, isShortCircuit } = useMemo(() => {
    if (!isSwitchClosed) {
      return { current: 0, power: 0, heatJoules: 0, isOverload: false, isShortCircuit: false };
    }

    const currentVal = voltage / Math.max(0.2, resistance); // I = U / R
    const powerVal = voltage * currentVal; // P = U * I = I^2 * R
    const heatVal = currentVal * currentVal * resistance; // Q/t

    const shortCircuit = resistance <= 1.0;
    const overload = currentVal > 5 && !shortCircuit;

    return {
      current: currentVal,
      power: powerVal,
      heatJoules: heatVal,
      isOverload: overload,
      isShortCircuit: shortCircuit,
    };
  }, [voltage, resistance, isSwitchClosed]);

  // Bulb brightness calculation (0 to 1)
  const bulbBrightness = Math.min(1, power / 40);

  const handleAskAI = () => {
    const prompt = `Объясни закон Ома и закон Джоуля-Ленца на примере электрической цепи: напряжение U = ${voltage} В, сопротивление R = ${resistance} Ом. Сила тока в цепи I = ${current.toFixed(2)} А, выделяемая мощность P = ${power.toFixed(1)} Вт.
${isShortCircuit ? 'Внимание, в цепи режим короткого замыкания!' : ''}
Объясни физику через бытовую технику (почему горят проводки или как работает быстрый нагрев чайника), выдели формулы жирным и добавь практический бытовой лайфхак по электробезопасности.`;
    onAskAI(prompt);
  };

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xl backdrop-blur-sm">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              Закон Ома и тепловое действие тока
              <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-medium">8 класс</span>
            </h3>
            <p className="text-xs text-slate-400">
              Интерактивная электрическая цепь: источник ЭДС, реостат, лампа накаливания и амперметр
            </p>
          </div>
        </div>

        <button
          onClick={handleAskAI}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-600 hover:bg-amber-500 text-white transition-all shadow-sm"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Разобрать с помощником
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Circuit Diagram Visual */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center bg-slate-950/60 rounded-xl border border-slate-800/80 p-5 relative overflow-hidden min-h-[340px]">
          {/* Key formula badge */}
          <div className="absolute top-3 left-3 bg-slate-900/90 border border-slate-700/80 px-2.5 py-1 rounded-md text-xs font-mono text-amber-300 z-10 shadow">
            <strong>I = U / R</strong> &nbsp;|&nbsp; <strong>P = U · I</strong>
          </div>

          {/* Circuit State Status */}
          <div className="absolute top-3 right-3 z-10">
            {!isSwitchClosed ? (
              <span className="px-2.5 py-1 text-xs font-medium rounded-md bg-slate-800 text-slate-400 border border-slate-700">
                Цепь разомкнута (I = 0)
              </span>
            ) : isShortCircuit ? (
              <span className="px-2.5 py-1 text-xs font-bold rounded-md bg-rose-500/20 border border-rose-500 text-rose-300 animate-pulse flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" /> Короткое замыкание!
              </span>
            ) : isOverload ? (
              <span className="px-2.5 py-1 text-xs font-semibold rounded-md bg-amber-500/20 border border-amber-500 text-amber-300 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" /> Высокая нагрузка
              </span>
            ) : (
              <span className="px-2.5 py-1 text-xs font-medium rounded-md bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" /> Штатный режим работы
              </span>
            )}
          </div>

          {/* SVG Schematic Circuit */}
          <div className="relative w-full max-w-[420px] h-[240px] flex items-center justify-center my-4">
            <svg viewBox="0 0 400 220" className="w-full h-full">
              {/* Circuit wire path */}
              <rect
                x="40"
                y="30"
                width="320"
                height="160"
                rx="14"
                fill="none"
                stroke={isSwitchClosed ? (isShortCircuit ? '#f43f5e' : '#38bdf8') : '#475569'}
                strokeWidth={isShortCircuit ? 4 : 3}
                strokeDasharray={isSwitchClosed && current > 0 ? '8 6' : undefined}
                className={isSwitchClosed && current > 0 ? 'animate-[dash_1s_linear_infinite]' : ''}
              />

              {/* Battery Symbol (Top side) */}
              <g transform="translate(160, 15)">
                <rect x="0" y="5" width="80" height="20" fill="#0f172a" stroke="#64748b" strokeWidth="1" rx="4" />
                <line x1="25" y1="2" x2="25" y2="28" stroke="#38bdf8" strokeWidth="3" />
                <line x1="38" y1="8" x2="38" y2="22" stroke="#64748b" strokeWidth="4" />
                <line x1="48" y1="2" x2="48" y2="28" stroke="#38bdf8" strokeWidth="3" />
                <line x1="61" y1="8" x2="61" y2="22" stroke="#64748b" strokeWidth="4" />
                <text x="40" y="-2" fill="#38bdf8" fontSize="11" textAnchor="middle" fontFamily="monospace" fontWeight="bold">
                  {voltage} В
                </text>
                <text x="12" y="19" fill="#38bdf8" fontSize="12" fontWeight="bold">+</text>
                <text x="68" y="19" fill="#94a3b8" fontSize="12" fontWeight="bold">-</text>
              </g>

              {/* Rheostat / Resistor Symbol (Right side) */}
              <g transform="translate(340, 75)">
                <rect x="-14" y="0" width="28" height="60" fill="#1e293b" stroke="#eab308" strokeWidth="2" rx="3" />
                <line x1="-14" y1="12" x2="14" y2="12" stroke="#64748b" strokeWidth="1" />
                <line x1="-14" y1="24" x2="14" y2="24" stroke="#64748b" strokeWidth="1" />
                <line x1="-14" y1="36" x2="14" y2="36" stroke="#64748b" strokeWidth="1" />
                <line x1="-14" y1="48" x2="14" y2="48" stroke="#64748b" strokeWidth="1" />
                <text x="22" y="35" fill="#eab308" fontSize="11" fontFamily="monospace" fontWeight="bold">
                  R={resistance} Ом
                </text>
              </g>

              {/* Light Bulb (Bottom side) */}
              <g transform="translate(190, 190)">
                <circle
                  cx="0"
                  cy="0"
                  r="24"
                  fill={isSwitchClosed ? `rgba(251, 191, 36, ${Math.min(0.9, bulbBrightness + 0.15)})` : '#1e293b'}
                  stroke="#cbd5e1"
                  strokeWidth="2"
                  filter={isSwitchClosed && bulbBrightness > 0.2 ? 'drop-shadow(0 0 16px rgba(251, 191, 36, 0.8))' : ''}
                />
                {/* Filament */}
                <path
                  d="M -8 10 L -4 -6 L 4 -6 L 8 10"
                  fill="none"
                  stroke={isSwitchClosed && current > 0 ? '#ffedd5' : '#94a3b8'}
                  strokeWidth="2"
                />
                <text x="0" y="38" fill="#fef08a" fontSize="10" textAnchor="middle" fontFamily="monospace">
                  {power.toFixed(1)} Вт
                </text>
              </g>

              {/* Switch (Left side) */}
              <g transform="translate(40, 110)">
                <circle cx="0" cy="-20" r="4" fill="#38bdf8" />
                <circle cx="0" cy="20" r="4" fill="#38bdf8" />
                {isSwitchClosed ? (
                  <line x1="0" y1="-20" x2="0" y2="20" stroke="#38bdf8" strokeWidth="3" />
                ) : (
                  <line x1="0" y1="20" x2="-18" y2="-12" stroke="#f43f5e" strokeWidth="3" />
                )}
                <text x="-12" y="4" fill="#94a3b8" fontSize="10" textAnchor="end">
                  {isSwitchClosed ? 'ВКЛ' : 'ВЫКЛ'}
                </text>
              </g>
            </svg>
          </div>

          {/* Toggle Switch Button */}
          <button
            onClick={() => setIsSwitchClosed(!isSwitchClosed)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-md ${
              isSwitchClosed
                ? 'bg-rose-600/90 hover:bg-rose-500 text-white'
                : 'bg-emerald-600/90 hover:bg-emerald-500 text-white'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            {isSwitchClosed ? 'Разомкнуть ключ (Выключить)' : 'Замкнуть ключ (Подать ток)'}
          </button>
        </div>

        {/* Controls & Meters */}
        <div className="lg:col-span-5 space-y-4">
          {/* Ammeter & Voltmeter Readouts */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 text-center">
              <span className="text-[10px] text-slate-400 block uppercase font-mono">Амперметр (ток I)</span>
              <span className={`text-2xl font-bold font-mono ${isShortCircuit ? 'text-rose-400' : 'text-sky-400'}`}>
                {current.toFixed(2)} <span className="text-sm font-normal">А</span>
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 text-center">
              <span className="text-[10px] text-slate-400 block uppercase font-mono">Вольтметр (напр. U)</span>
              <span className="text-2xl font-bold font-mono text-amber-400">
                {voltage} <span className="text-sm font-normal">В</span>
              </span>
            </div>
          </div>

          {/* Voltage slider */}
          <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800 space-y-1.5">
            <div className="flex justify-between text-xs text-slate-300">
              <span>Напряжение источника (U):</span>
              <span className="font-mono font-bold text-amber-400">{voltage} В</span>
            </div>
            <input
              type="range"
              aria-label="Напряжение источника"
              min="1"
              max="24"
              step="0.5"
              value={voltage}
              onChange={(e) => setVoltage(Number(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>1.5 В (батарейка АА)</span>
              <span>12 В (автомобиль)</span>
              <span>24 В (грузовик)</span>
            </div>
          </div>

          {/* Rheostat Resistance slider */}
          <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800 space-y-1.5">
            <div className="flex justify-between text-xs text-slate-300">
              <span>Сопротивление реостата (R):</span>
              <span className="font-mono font-bold text-sky-400">{resistance} Ом</span>
            </div>
            <input
              type="range"
              aria-label="Сопротивление реостата"
              min="0.5"
              max="30"
              step="0.5"
              value={resistance}
              onChange={(e) => setResistance(Number(e.target.value))}
              className="w-full accent-sky-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500">
              <span className="text-rose-400">0.5 Ом (КЗ!)</span>
              <span>10 Ом</span>
              <span>30 Ом (малый ток)</span>
            </div>
          </div>

          {/* Joule-Lenz heat & Power panel */}
          <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 text-xs space-y-1.5">
            <div className="flex justify-between text-slate-300">
              <span>Выделяемая мощность (P = U·I):</span>
              <span className="font-mono font-bold text-yellow-400">{power.toFixed(1)} Вт</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Тепло за секунду (Q = I²·R·t):</span>
              <span className="font-mono font-bold text-orange-400">{heatJoules.toFixed(1)} Дж/с</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
