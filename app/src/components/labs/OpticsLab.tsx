import React, { useState, useMemo } from 'react';
import { Compass, Sparkles, Eye } from 'lucide-react';

interface OpticsLabProps {
  onAskAI: (prompt: string) => void;
}

const MEDIA = [
  { name: 'Воздух (вакуум)', n: 1.0, color: 'rgba(15, 23, 42, 0.4)' },
  { name: 'Вода', n: 1.333, color: 'rgba(56, 189, 248, 0.25)' },
  { name: 'Кронгласс (стекло)', n: 1.52, color: 'rgba(148, 163, 184, 0.35)' },
  { name: 'Тяжелый флинт (хрусталь)', n: 1.66, color: 'rgba(168, 85, 247, 0.25)' },
  { name: 'Алмаз', n: 2.42, color: 'rgba(236, 72, 153, 0.25)' },
];

export const OpticsLab: React.FC<OpticsLabProps> = ({ onAskAI }) => {
  const [medium1Idx, setMedium1Idx] = useState(0); // Air
  const [medium2Idx, setMedium2Idx] = useState(1); // Water
  const [incidentAngleDeg, setIncidentAngleDeg] = useState(45);

  const m1 = MEDIA[medium1Idx];
  const m2 = MEDIA[medium2Idx];

  // Snell's Law calculations
  const opticsData = useMemo(() => {
    const alphaRad = (incidentAngleDeg * Math.PI) / 180;
    const sinAlpha = Math.sin(alphaRad);

    // n1 * sin(alpha) = n2 * sin(beta)
    // sin(beta) = (n1 / n2) * sin(alpha)
    const sinBeta = (m1.n / m2.n) * sinAlpha;

    let isTotalInternalReflection = false;
    let betaDeg = 0;
    let criticalAngleDeg = null;

    if (m1.n > m2.n) {
      criticalAngleDeg = (Math.asin(m2.n / m1.n) * 180) / Math.PI;
    }

    if (sinBeta > 1.0) {
      isTotalInternalReflection = true;
    } else {
      betaDeg = (Math.asin(sinBeta) * 180) / Math.PI;
    }

    return {
      alphaRad,
      sinAlpha,
      sinBeta,
      betaDeg,
      isTotalInternalReflection,
      criticalAngleDeg,
    };
  }, [incidentAngleDeg, m1.n, m2.n]);

  const handleAskAI = () => {
    const prompt = `Объясни закон преломления света (закон Снеллиуса): n₁ · sin α = n₂ · sin β.
Сейчас свет переходит из среды "${m1.name}" (n₁ = ${m1.n}) в среду "${m2.name}" (n₂ = ${m2.n}).
Угол падения α = ${incidentAngleDeg}°.
${
  opticsData.isTotalInternalReflection
    ? `Произошло ПОЛНОЕ ВНУТРЕННЕЕ ОТРАЖЕНИЕ (угол падения превысил критический ${opticsData.criticalAngleDeg?.toFixed(1)}°)!`
    : `Угол преломления β = ${opticsData.betaDeg.toFixed(1)}°.`
}
Объясни, как на этом эффекте работает высокоскоростной оптоволоконный интернет или огранка алмазов, выдели формулы жирным и добавь практический бытовой лайфхак.`;
    onAskAI(prompt);
  };

  // SVG Ray coordinates
  const svgCenter = { x: 200, y: 150 };
  const rayLength = 130;

  // Incident ray comes from top-left (angle relative to vertical normal)
  const incRad = (incidentAngleDeg * Math.PI) / 180;
  const incStartX = svgCenter.x - rayLength * Math.sin(incRad);
  const incStartY = svgCenter.y - rayLength * Math.cos(incRad);

  // Reflected ray goes top-right (angle equal to incident)
  const reflEndX = svgCenter.x + rayLength * Math.sin(incRad);
  const reflEndY = svgCenter.y - rayLength * Math.cos(incRad);

  // Refracted ray goes bottom-right (angle beta relative to normal)
  const refrRad = (opticsData.betaDeg * Math.PI) / 180;
  const refrEndX = svgCenter.x + rayLength * Math.sin(refrRad);
  const refrEndY = svgCenter.y + rayLength * Math.cos(refrRad);

  // Keep the reflected-ray label inside the 400px-wide viewBox at steep angles.
  const reflLabelOnLeft = reflEndX > 255;

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xl backdrop-blur-sm">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-500/10 border border-violet-500/30 flex items-center justify-center text-violet-400">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              Закон преломления света и полное внутреннее отражение
              <span className="text-xs px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300 font-medium">8, 11 класс</span>
            </h3>
            <p className="text-xs text-slate-400">
              Закон Снеллиуса, оптическая плотность среды, оптоволокно и сверкание драгоценных камней
            </p>
          </div>
        </div>

        <button
          onClick={handleAskAI}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-violet-600 hover:bg-violet-500 text-white transition-all shadow-sm"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Спросить помощника про оптику
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Visual Ray Optics Diagram */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center bg-slate-950/60 rounded-xl border border-slate-800/80 p-4 relative min-h-[350px]">
          {/* Key formula */}
          <div className="absolute top-3 left-3 bg-slate-900/90 border border-slate-700/80 px-2.5 py-1 rounded-md text-xs font-mono text-violet-300 shadow">
            <strong>n₁ · sin α = n₂ · sin β</strong>
          </div>

          {/* Status Indicator */}
          <div className="absolute top-3 right-3">
            {opticsData.isTotalInternalReflection ? (
              <span className="px-2.5 py-1 text-xs font-bold rounded-md bg-pink-500/20 border border-pink-500 text-pink-300 animate-pulse">
                ⚡ Полное внутреннее отражение!
              </span>
            ) : (
              <span className="px-2.5 py-1 text-xs font-semibold rounded-md bg-emerald-500/20 border border-emerald-500/40 text-emerald-300">
                Свет преломляется (β = {opticsData.betaDeg.toFixed(1)}°)
              </span>
            )}
          </div>

          {/* SVG Diagram */}
          <div className="w-full max-w-[420px] h-[280px]">
            <svg viewBox="0 0 400 300" className="w-full h-full">
              {/* Top Medium background */}
              <rect x="0" y="0" width="400" height="150" fill={m1.color} />
              <text x="10" y="24" fill="#94a3b8" fontSize="12" fontWeight="bold">
                Среда 1: {m1.name} (n₁ = {m1.n})
              </text>

              {/* Bottom Medium background */}
              <rect x="0" y="150" width="400" height="150" fill={m2.color} />
              <text x="10" y="285" fill="#94a3b8" fontSize="12" fontWeight="bold">
                Среда 2: {m2.name} (n₂ = {m2.n})
              </text>

              {/* Interface boundary line */}
              <line x1="0" y1="150" x2="400" y2="150" stroke="#64748b" strokeWidth="2" />

              {/* Normal line */}
              <line
                x1={svgCenter.x}
                y1="10"
                x2={svgCenter.x}
                y2="290"
                stroke="#475569"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              <text x={svgCenter.x + 6} y="25" fill="#64748b" fontSize="10">
                Нормаль
              </text>

              {/* Incident Ray (Green Laser) */}
              <line
                x1={incStartX}
                y1={incStartY}
                x2={svgCenter.x}
                y2={svgCenter.y}
                stroke="#10b981"
                strokeWidth="3"
                filter="drop-shadow(0 0 4px rgba(16, 185, 129, 0.8))"
              />
              <text x={incStartX - 5} y={incStartY - 5} fill="#34d399" fontSize="11" fontWeight="bold">
                α = {incidentAngleDeg}°
              </text>

              {/* Reflected Ray */}
              <line
                x1={svgCenter.x}
                y1={svgCenter.y}
                x2={reflEndX}
                y2={reflEndY}
                stroke="#f43f5e"
                strokeWidth={opticsData.isTotalInternalReflection ? 3.5 : 1.5}
                strokeDasharray={opticsData.isTotalInternalReflection ? undefined : '3 3'}
                filter={opticsData.isTotalInternalReflection ? 'drop-shadow(0 0 6px rgba(244, 63, 94, 0.9))' : undefined}
              />
              <text
                x={reflLabelOnLeft ? reflEndX - 6 : reflEndX + 4}
                y={reflEndY - (reflLabelOnLeft ? 6 : 0)}
                fill="#f43f5e"
                fontSize="10"
                textAnchor={reflLabelOnLeft ? 'end' : 'start'}
              >
                Отраженный ({incidentAngleDeg}°)
              </text>

              {/* Refracted Ray (if not total reflection) */}
              {!opticsData.isTotalInternalReflection && (
                <line
                  x1={svgCenter.x}
                  y1={svgCenter.y}
                  x2={refrEndX}
                  y2={refrEndY}
                  stroke="#38bdf8"
                  strokeWidth="3"
                  filter="drop-shadow(0 0 4px rgba(56, 189, 248, 0.8))"
                />
              )}

              {/* Center point */}
              <circle cx={svgCenter.x} cy={svgCenter.y} r="4" fill="#fbbf24" />
            </svg>
          </div>
        </div>

        {/* Controls */}
        <div className="lg:col-span-5 space-y-4">
          {/* Medium 1 selector */}
          <div className="bg-slate-950/40 p-3 rounded-xl border border-slate-800">
            <label className="text-xs font-semibold text-slate-300 block mb-1.5">
              Среда 1 (откуда падает луч)
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {MEDIA.map((med, idx) => (
                <button
                  key={`m1-${med.name}`}
                  onClick={() => setMedium1Idx(idx)}
                  className={`text-left px-2 py-1.5 rounded-lg text-xs border ${
                    medium1Idx === idx
                      ? 'bg-violet-500/20 border-violet-400 text-violet-200 font-semibold'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="truncate text-[11px]">{med.name}</div>
                  <div className="text-[10px] text-slate-500 font-mono">n = {med.n}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Medium 2 selector */}
          <div className="bg-slate-950/40 p-3 rounded-xl border border-slate-800">
            <label className="text-xs font-semibold text-slate-300 block mb-1.5">
              Среда 2 (куда проходит луч)
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {MEDIA.map((med, idx) => (
                <button
                  key={`m2-${med.name}`}
                  onClick={() => setMedium2Idx(idx)}
                  className={`text-left px-2 py-1.5 rounded-lg text-xs border ${
                    medium2Idx === idx
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200 font-semibold'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="truncate text-[11px]">{med.name}</div>
                  <div className="text-[10px] text-slate-500 font-mono">n = {med.n}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Angle slider */}
          <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800 space-y-1.5">
            <div className="flex justify-between text-xs text-slate-300">
              <span>Угол падения (α):</span>
              <span className="font-mono font-bold text-emerald-400">{incidentAngleDeg}°</span>
            </div>
            <input
              type="range"
              aria-label="Угол падения"
              min="0"
              max="85"
              step="1"
              value={incidentAngleDeg}
              onChange={(e) => setIncidentAngleDeg(Number(e.target.value))}
              className="w-full accent-emerald-500 cursor-pointer"
            />
            {opticsData.criticalAngleDeg && (
              <div className="text-[11px] text-pink-400 font-mono">
                Критический угол полного отражения: <strong>{opticsData.criticalAngleDeg.toFixed(1)}°</strong>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
