import React, { useState, useMemo } from 'react';
import { Waves, Sparkles, Scale, Info, HelpCircle } from 'lucide-react';

interface ArchimedesLabProps {
  onAskAI: (prompt: string) => void;
}

const LIQUIDS = [
  { name: 'Вода (чистая)', density: 1000, color: 'rgba(56, 189, 248, 0.45)', border: '#38bdf8' },
  { name: 'Морская соленая вода', density: 1030, color: 'rgba(14, 165, 233, 0.55)', border: '#0284c7' },
  { name: 'Мертвое море (рапа)', density: 1240, color: 'rgba(6, 182, 212, 0.65)', border: '#0891b2' },
  { name: 'Растительное масло', density: 920, color: 'rgba(234, 179, 8, 0.45)', border: '#eab308' },
  { name: 'Бензин', density: 710, color: 'rgba(249, 115, 22, 0.4)', border: '#f97316' },
  { name: 'Ртуть (тяжелая)', density: 13600, color: 'rgba(148, 163, 184, 0.85)', border: '#94a3b8' },
];

const PRESET_SOLIDS = [
  { name: 'Пенопласт', density: 25, color: '#f8fafc' },
  { name: 'Сосна (дерево)', density: 500, color: '#d97706' },
  { name: 'Дуб (плотное дерево)', density: 800, color: '#92400e' },
  { name: 'Лёд', density: 900, color: '#93c5fd' },
  { name: 'Человек (легкие с воздухом)', density: 980, color: '#f43f5e' },
  { name: 'Алюминий', density: 2700, color: '#cbd5e1' },
  { name: 'Сталь / железо', density: 7800, color: '#475569' },
  { name: 'Золото', density: 19300, color: '#fbbf24' },
];

export const ArchimedesLab: React.FC<ArchimedesLabProps> = ({ onAskAI }) => {
  const [selectedLiquidIdx, setSelectedLiquidIdx] = useState(0);
  const [solidDensity, setSolidDensity] = useState(500); // kg/m^3
  const [solidVolume, setSolidVolume] = useState(0.002); // 2 liters = 0.002 m^3
  const g = 9.8; // m/s^2

  const liquid = LIQUIDS[selectedLiquidIdx];

  // Calculations
  const calculations = useMemo(() => {
    const mass = solidDensity * solidVolume; // kg
    const fGravity = mass * g; // N

    // Maximum possible buoyant force if fully submerged
    const maxArchimedes = liquid.density * g * solidVolume;

    let submergedRatio = 0;
    let state: 'floats' | 'suspended' | 'sinks' = 'floats';
    let fArchimedesActual = 0;

    if (solidDensity < liquid.density) {
      // Body floats partially submerged: F_A = F_gravity
      submergedRatio = solidDensity / liquid.density;
      fArchimedesActual = fGravity;
      state = 'floats';
    } else if (Math.abs(solidDensity - liquid.density) < 1) {
      // Neutral buoyancy
      submergedRatio = 1;
      fArchimedesActual = fGravity;
      state = 'suspended';
    } else {
      // Body sinks to the bottom: submerged 100%, F_A < F_gravity
      submergedRatio = 1;
      fArchimedesActual = maxArchimedes;
      state = 'sinks';
    }

    const netForce = fGravity - fArchimedesActual; // Apparent weight on bottom scale

    return {
      mass,
      fGravity,
      fArchimedesActual,
      submergedRatio,
      state,
      netForce,
    };
  }, [solidDensity, solidVolume, liquid.density]);

  const handleQuickExplain = () => {
    const prompt = `Объясни закон Архимеда на примере опыта: брусок плотностью ${solidDensity} кг/м³ и объемом ${(solidVolume * 1000).toFixed(1)} л погружен в жидкость "${liquid.name}" (плотность ${liquid.density} кг/м³). Сейчас тело ${
      calculations.state === 'floats'
        ? `плавает (погружено на ${(calculations.submergedRatio * 100).toFixed(0)}%)`
        : calculations.state === 'suspended'
        ? 'находится во взвешенном состоянии'
        : 'утонуло на дно'
    }. Приведи формулу F_A = ρ_ж · g · V_погр, объясни поведение через плавание кораблей и добавь бытовой лайфхак.`;
    onAskAI(prompt);
  };

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xl backdrop-blur-sm">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
            <Waves className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              Закон Архимеда и условия плавания тел
              <span className="text-xs px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 font-medium">7 класс</span>
            </h3>
            <p className="text-xs text-slate-400">
              Визуальный симулятор выталкивающей силы жидкости и гидростатического равновесия
            </p>
          </div>
        </div>

        <button
          onClick={handleQuickExplain}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-sky-600 hover:bg-sky-500 text-white transition-all shadow-sm"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Спросить помощника про этот опыт
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Visual Tank Simulation */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center bg-slate-950/60 rounded-xl border border-slate-800/80 p-4 relative min-h-[380px] overflow-hidden">
          {/* Formula floating badge */}
          <div className="absolute top-3 left-3 bg-slate-900/90 border border-slate-700/80 px-3 py-1.5 rounded-lg text-xs font-mono text-sky-300 z-10 shadow">
            <strong>F_A = ρ_ж · g · V_погр</strong>
          </div>

          {/* Condition status badge */}
          <div className="absolute top-3 right-3 z-10">
            {calculations.state === 'floats' && (
              <span className="px-2.5 py-1 text-xs font-semibold rounded-md bg-emerald-500/20 border border-emerald-500/40 text-emerald-300">
                ⛵ Тело плавает (погружено на {(calculations.submergedRatio * 100).toFixed(0)}%)
              </span>
            )}
            {calculations.state === 'suspended' && (
              <span className="px-2.5 py-1 text-xs font-semibold rounded-md bg-amber-500/20 border border-amber-500/40 text-amber-300">
                ⚖️ Тело взвешено (нейтральная плавучесть)
              </span>
            )}
            {calculations.state === 'sinks' && (
              <span className="px-2.5 py-1 text-xs font-semibold rounded-md bg-rose-500/20 border border-rose-500/40 text-rose-300">
                ⚓ Тело тонет (F_тяж &gt; F_A)
              </span>
            )}
          </div>

          {/* Beaker Container */}
          <div className="relative w-64 h-72 border-x-4 border-b-4 border-slate-600 rounded-b-xl overflow-hidden bg-slate-950/40 flex flex-col justify-end mt-4">
            {/* Measuring ticks */}
            <div className="absolute left-1 top-2 bottom-2 w-4 flex flex-col justify-between text-[9px] text-slate-500 font-mono select-none pointer-events-none">
              <span>3.0 л</span>
              <span>2.5 л</span>
              <span>2.0 л</span>
              <span>1.5 л</span>
              <span>1.0 л</span>
              <span>0.5 л</span>
            </div>

            {/* Liquid Fill */}
            <div
              className="w-full relative transition-all duration-500 ease-out flex items-center justify-center"
              style={{
                height: '75%',
                backgroundColor: liquid.color,
                borderTop: `2px solid ${liquid.border}`,
              }}
            >
              {/* Animated wave line */}
              <div
                className="absolute top-0 left-0 right-0 h-1 bg-white/20 animate-pulse"
                style={{ filter: 'blur(1px)' }}
              />

              {/* Submerged / Floating Object */}
              <div
                className="relative transition-all duration-700 ease-out shadow-2xl rounded-md border border-white/20 flex flex-col items-center justify-center text-center p-1"
                style={{
                  width: '84px',
                  height: '84px',
                  backgroundColor:
                    PRESET_SOLIDS.find((s) => Math.abs(s.density - solidDensity) < 50)?.color || '#64748b',
                  color: solidDensity < 1000 ? '#0f172a' : '#f8fafc',
                  // Vertical position calculation based on buoyancy
                  transform:
                    calculations.state === 'floats'
                      ? `translateY(-${(1 - calculations.submergedRatio) * 60 + 10}px)`
                      : calculations.state === 'suspended'
                      ? 'translateY(0px)'
                      : 'translateY(70px)',
                }}
              >
                <div className="text-[10px] font-bold tracking-tight leading-none mb-0.5">Тело</div>
                <div className="text-[9px] font-mono opacity-85 leading-none">
                  {calculations.mass.toFixed(2)} кг
                </div>

                {/* Force vectors overlay */}
                {/* Archimedes vector (Upwards green) */}
                <div
                  className="absolute -top-12 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none"
                  style={{
                    height: `${Math.min(48, Math.max(20, calculations.fArchimedesActual * 1.5))}px`,
                  }}
                >
                  <span className="text-[9px] font-bold text-emerald-400 bg-slate-900/90 px-1 rounded shadow whitespace-nowrap">
                    F_A = {calculations.fArchimedesActual.toFixed(1)} Н
                  </span>
                  <div className="w-0.5 flex-1 bg-emerald-400" />
                  <div className="w-0 h-0 border-x-4 border-x-transparent border-t-6 border-t-emerald-400 rotate-180" />
                </div>

                {/* Gravity vector (Downwards red) */}
                <div
                  className="absolute -bottom-12 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none"
                  style={{
                    height: `${Math.min(48, Math.max(20, calculations.fGravity * 1.5))}px`,
                  }}
                >
                  <div className="w-0 h-0 border-x-4 border-x-transparent border-t-6 border-t-rose-400" />
                  <div className="w-0.5 flex-1 bg-rose-400" />
                  <span className="text-[9px] font-bold text-rose-400 bg-slate-900/90 px-1 rounded shadow whitespace-nowrap">
                    F_т = {calculations.fGravity.toFixed(1)} Н
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom scale platform */}
            <div className="h-3 bg-slate-700 w-full border-t border-slate-600 flex items-center justify-center">
              <span className="text-[8px] text-slate-300 font-mono">
                {calculations.state === 'sinks'
                  ? `Вес на дне: ${calculations.netForce.toFixed(1)} Н`
                  : calculations.state === 'suspended'
                  ? 'Вес на дне: 0.0 Н (взвешено)'
                  : 'Вес на дне: 0.0 Н (плавает)'}
              </span>
            </div>
          </div>

          {/* Quick takeaway note */}
          <div className="mt-4 text-xs text-slate-400 text-center max-w-sm">
            {calculations.state === 'floats' && (
              <p>
                Плотность тела ({solidDensity} кг/м³) <strong>меньше</strong> плотности жидкости ({liquid.density} кг/м³). Тело вытесняет объем жидкости, вес которого в точности равен весу самого тела!
              </p>
            )}
            {calculations.state === 'sinks' && (
              <p>
                Плотность тела ({solidDensity} кг/м³) <strong>больше</strong> плотности жидкости ({liquid.density} кг/м³). Архимедовой силы недостаточно, чтобы удержать тело, и оно тонет.
              </p>
            )}
            {calculations.state === 'suspended' && (
              <p>
                Плотности равны! Тело находится в состоянии безразличного равновесия на любой глубине (принцип подводной лодки).
              </p>
            )}
          </div>
        </div>

        {/* Controls & Metrics */}
        <div className="lg:col-span-5 space-y-4">
          {/* Liquid Selection */}
          <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800">
            <label className="text-xs font-semibold text-slate-300 block mb-2 flex items-center justify-between">
              <span>1. Выберите жидкость в сосуде</span>
              <span className="text-sky-400 font-mono text-xs">{liquid.density} кг/м³</span>
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {LIQUIDS.map((liq, idx) => (
                <button
                  key={liq.name}
                  onClick={() => setSelectedLiquidIdx(idx)}
                  className={`text-left px-2.5 py-1.5 rounded-lg text-xs transition-all border ${
                    selectedLiquidIdx === idx
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200 font-semibold'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-850'
                  }`}
                >
                  <div className="truncate">{liq.name}</div>
                  <div className="text-[10px] text-slate-500 font-mono">{liq.density} кг/м³</div>
                </button>
              ))}
            </div>
          </div>

          {/* Solid Presets */}
          <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800">
            <label className="text-xs font-semibold text-slate-300 block mb-2 flex items-center justify-between">
              <span>2. Материал погружаемого тела</span>
              <span className="text-amber-400 font-mono text-xs">{solidDensity} кг/м³</span>
            </label>
            <div className="grid grid-cols-4 gap-1.5 mb-3">
              {PRESET_SOLIDS.map((mat) => (
                <button
                  key={mat.name}
                  onClick={() => setSolidDensity(mat.density)}
                  className={`px-2 py-1.5 rounded-lg text-center text-xs transition-all border ${
                    solidDensity === mat.density
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200 font-semibold'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="truncate text-[11px]">{mat.name}</div>
                  <div className="text-[9px] text-slate-500 font-mono">{mat.density}</div>
                </button>
              ))}
            </div>

            {/* Custom density slider */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>Плотность тела:</span>
                <span className="font-mono text-slate-200">{solidDensity} кг/м³</span>
              </div>
              <input
                type="range"
                aria-label="Плотность тела"
                min="50"
                max="10000"
                step="50"
                value={solidDensity}
                onChange={(e) => setSolidDensity(Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>

            {/* Volume slider */}
            <div className="space-y-1 mt-3">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>Объем тела:</span>
                <span className="font-mono text-slate-200">{(solidVolume * 1000).toFixed(1)} литра</span>
              </div>
              <input
                type="range"
                aria-label="Объём тела"
                min="0.0005"
                max="0.005"
                step="0.0005"
                value={solidVolume}
                onChange={(e) => setSolidVolume(Number(e.target.value))}
                className="w-full accent-sky-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Computed Forces Card */}
          <div className="bg-slate-900/90 border border-slate-700/80 p-3.5 rounded-xl space-y-2 text-xs">
            <div className="flex justify-between items-center text-slate-300 pb-1.5 border-b border-slate-800">
              <span className="flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5 text-slate-400" /> Сила тяжести (F_т = mg):
              </span>
              <span className="font-mono font-bold text-rose-400">{calculations.fGravity.toFixed(2)} Н</span>
            </div>
            <div className="flex justify-between items-center text-slate-300 pb-1.5 border-b border-slate-800">
              <span className="flex items-center gap-1.5">
                <Waves className="w-3.5 h-3.5 text-emerald-400" /> Выталкивающая сила (F_A):
              </span>
              <span className="font-mono font-bold text-emerald-400">
                {calculations.fArchimedesActual.toFixed(2)} Н
              </span>
            </div>
            <div className="flex justify-between items-center text-slate-300">
              <span>Доля погружения тела:</span>
              <span className="font-mono font-bold text-sky-400">
                {(calculations.submergedRatio * 100).toFixed(1)}%
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
