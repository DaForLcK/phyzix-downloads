import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Zap, Sparkles, Activity } from 'lucide-react';

interface CoulombLabProps {
  onAskAI: (prompt: string) => void;
}

export const CoulombLab: React.FC<CoulombLabProps> = ({ onAskAI }) => {
  const [q1Micro, setQ1Micro] = useState<number>(4); // in microCoulombs (μC)
  const [q2Micro, setQ2Micro] = useState<number>(-4); // in microCoulombs (μC)
  const [distanceCm, setDistanceCm] = useState<number>(5); // in cm

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // k = 9 * 10^9 N·m²/C²
  // F = k * |q1 * q2| / r^2
  const { forceNewtons, isAttraction, hasInteraction } = useMemo(() => {
    const q1 = q1Micro * 1e-6;
    const q2 = q2Micro * 1e-6;
    const r = distanceCm * 1e-2;
    const k = 9e9;

    const f = (k * Math.abs(q1 * q2)) / (r * r);
    const attraction = (q1 > 0 && q2 < 0) || (q1 < 0 && q2 > 0);

    return {
      forceNewtons: Number(f.toFixed(2)),
      isAttraction: attraction,
      hasInteraction: q1Micro !== 0 && q2Micro !== 0,
    };
  }, [q1Micro, q2Micro, distanceCm]);

  // Canvas drawing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);

    const centerY = height / 2;
    const centerMargin = (distanceCm / 10) * 120 + 40;

    const x1 = width / 2 - centerMargin;
    const x2 = width / 2 + centerMargin;

    // Distance ruler line
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(x1, centerY + 50);
    ctx.lineTo(x2, centerY + 50);
    ctx.stroke();
    ctx.setLineDash([]);

    // Ruler text
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`r = ${distanceCm} см`, width / 2, centerY + 68);

    // Force vectors (only when the charges actually interact)
    if (hasInteraction) {
      const vectorLen = Math.min(60, Math.max(15, Math.sqrt(forceNewtons) * 8));
      ctx.lineWidth = 3;

      // Vector on charge 1
      ctx.strokeStyle = isAttraction ? '#38bdf8' : '#f43f5e';
      ctx.beginPath();
      ctx.moveTo(x1, centerY);
      const v1End = isAttraction ? x1 + vectorLen : x1 - vectorLen;
      ctx.lineTo(v1End, centerY);
      ctx.stroke();

      // Arrowhead 1
      ctx.fillStyle = isAttraction ? '#38bdf8' : '#f43f5e';
      ctx.beginPath();
      ctx.arc(v1End, centerY, 4, 0, Math.PI * 2);
      ctx.fill();

      // Vector on charge 2
      ctx.beginPath();
      ctx.moveTo(x2, centerY);
      const v2End = isAttraction ? x2 - vectorLen : x2 + vectorLen;
      ctx.lineTo(v2End, centerY);
      ctx.stroke();

      // Arrowhead 2
      ctx.beginPath();
      ctx.arc(v2End, centerY, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw Charge 1
    const r1 = 16 + Math.abs(q1Micro);
    ctx.fillStyle = q1Micro > 0 ? '#f43f5e' : q1Micro < 0 ? '#0284c7' : '#64748b';
    ctx.beginPath();
    ctx.arc(x1, centerY, r1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(q1Micro > 0 ? `+${q1Micro} μC` : `${q1Micro} μC`, x1, centerY - r1 - 6);
    ctx.fillText(q1Micro > 0 ? '+' : q1Micro < 0 ? '-' : '0', x1, centerY + 4);

    // Draw Charge 2
    const r2 = 16 + Math.abs(q2Micro);
    ctx.fillStyle = q2Micro > 0 ? '#f43f5e' : q2Micro < 0 ? '#0284c7' : '#64748b';
    ctx.beginPath();
    ctx.arc(x2, centerY, r2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.fillText(q2Micro > 0 ? `+${q2Micro} μC` : `${q2Micro} μC`, x2, centerY - r2 - 6);
    ctx.fillText(q2Micro > 0 ? '+' : q2Micro < 0 ? '-' : '0', x2, centerY + 4);
  }, [q1Micro, q2Micro, distanceCm, forceNewtons, isAttraction, hasInteraction]);

  const handleAskAI = () => {
    const interactionText = !hasInteraction
      ? 'один из зарядов равен нулю, поэтому заряды не взаимодействуют (F = 0)'
      : isAttraction
      ? 'притяжение разноименных зарядов'
      : 'отталкивание одноименных зарядов';
    const prompt = `Объясни закон Кулона для 10 класса: F = k · (|q₁ · q₂|) / r².
Сейчас в опыте: заряд q₁ = ${q1Micro} мкКл, q₂ = ${q2Micro} мкКл, расстояние r = ${distanceCm} см. Сила взаимодействия F = ${forceNewtons} Н (${interactionText}).
Объясни, как на этом эффекте работает электростатическая покраска автомобилей или емкостной сенсорный экран смартфона, выдели формулы жирным и добавь бытовой лайфхак.`;
    onAskAI(prompt);
  };

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xl backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-3 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              Закон Кулона и электростатическое взаимодействие
              <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-medium">10 класс</span>
            </h3>
            <p className="text-xs text-slate-400">
              Взаимодействие точечных электрических зарядов в вакууме и закон обратных квадратов
            </p>
          </div>
        </div>

        <button
          onClick={handleAskAI}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-sm"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Спросить помощника про закон Кулона
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Canvas Visualizer */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center bg-slate-950/60 rounded-xl border border-slate-800/80 p-3 relative overflow-hidden">
          <div className="w-full flex items-center justify-between text-xs mb-2">
            <span className="font-mono text-indigo-300 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
              <strong>F = k · (|q₁ · q₂|) / r²</strong>
            </span>
            <span
              className={`text-xs font-bold px-2 py-0.5 rounded-md ${
                !hasInteraction
                  ? 'bg-slate-700/40 text-slate-300 border border-slate-600/50'
                  : isAttraction
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                  : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
              }`}
            >
              {!hasInteraction
                ? '⚪ Заряды не взаимодействуют (F = 0)'
                : isAttraction
                ? '🧲 Притяжение (+ и -)'
                : '⚡ Отталкивание'}
            </span>
          </div>

          <canvas ref={canvasRef} width={420} height={220} className="w-full max-w-[420px] h-auto" />

          <div className="w-full p-2.5 mt-2 rounded-xl bg-slate-900/90 border border-slate-800 text-center">
            <span className="text-[11px] text-slate-400">Сила взаимодействия по закону Кулона:</span>
            <div className="text-xl font-bold font-mono text-indigo-300">
              F = {forceNewtons} Ньютонов
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="lg:col-span-5 space-y-4">
          {/* Charge 1 Slider */}
          <div className="bg-slate-950/40 p-3 rounded-xl border border-slate-800 space-y-1">
            <div className="flex justify-between text-xs text-slate-300">
              <span>Заряд q₁:</span>
              <span className="font-mono font-bold text-rose-400">{q1Micro > 0 ? `+${q1Micro}` : q1Micro} мкКл</span>
            </div>
            <input
              type="range"
              aria-label="Первый заряд"
              min="-10"
              max="10"
              step="1"
              value={q1Micro}
              onChange={(e) => setQ1Micro(Number(e.target.value))}
              className="w-full accent-rose-500 cursor-pointer"
            />
          </div>

          {/* Charge 2 Slider */}
          <div className="bg-slate-950/40 p-3 rounded-xl border border-slate-800 space-y-1">
            <div className="flex justify-between text-xs text-slate-300">
              <span>Заряд q₂:</span>
              <span className="font-mono font-bold text-sky-400">{q2Micro > 0 ? `+${q2Micro}` : q2Micro} мкКл</span>
            </div>
            <input
              type="range"
              aria-label="Второй заряд"
              min="-10"
              max="10"
              step="1"
              value={q2Micro}
              onChange={(e) => setQ2Micro(Number(e.target.value))}
              className="w-full accent-sky-500 cursor-pointer"
            />
          </div>

          {/* Distance Slider */}
          <div className="bg-slate-950/40 p-3 rounded-xl border border-slate-800 space-y-1">
            <div className="flex justify-between text-xs text-slate-300">
              <span>Расстояние (r):</span>
              <span className="font-mono font-bold text-amber-400">{distanceCm} см</span>
            </div>
            <input
              type="range"
              aria-label="Расстояние между зарядами"
              min="2"
              max="10"
              step="1"
              value={distanceCm}
              onChange={(e) => setDistanceCm(Number(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer"
            />
            <div className="text-[10px] text-slate-500">
              Уменьшение расстояния в 2 раза увеличивает силу F в 4 раза (r²)!
            </div>
          </div>

          {/* Lifehack */}
          <div className="p-3 rounded-xl bg-indigo-950/20 border border-indigo-900/40 text-xs text-slate-300 space-y-1">
            <strong className="text-indigo-300 block">💡 Бытовой лайфхак по статике:</strong>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Чтобы шерстяной свитер не «стрелял» искрами и не прилипал к телу, распылите на изнанку немного обычной воды с кондиционером для белья: тонкая пленка влаги проводит заряды и стекает в воздух, нейтрализуя закон Кулона.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
