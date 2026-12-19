import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Target, Play, RotateCcw, Sparkles } from 'lucide-react';

interface BallisticsLabProps {
  onAskAI: (prompt: string) => void;
}

const CELESTIAL_BODIES = [
  { name: 'Земля', g: 9.8, icon: '🌍' },
  { name: 'Луна', g: 1.62, icon: '🌕' },
  { name: 'Марс', g: 3.72, icon: '🔴' },
  { name: 'Юпитер', g: 24.79, icon: '🪐' },
];

export const BallisticsLab: React.FC<BallisticsLabProps> = ({ onAskAI }) => {
  const [angleDeg, setAngleDeg] = useState(45);
  const [v0, setV0] = useState(25); // m/s
  const [planetIdx, setPlanetIdx] = useState(0); // Earth
  const [isPlaying, setIsPlaying] = useState(false);
  const [animTime, setAnimTime] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const g = CELESTIAL_BODIES[planetIdx].g;

  // Real-time ballistics formulas
  const stats = useMemo(() => {
    const angleRad = (angleDeg * Math.PI) / 180;
    const v0x = v0 * Math.cos(angleRad);
    const v0y = v0 * Math.sin(angleRad);

    const totalTime = (2 * v0y) / g;
    const maxHeight = (v0y * v0y) / (2 * g);
    const maxRange = (v0 * v0 * Math.sin(2 * angleRad)) / g;

    return {
      angleRad,
      v0x,
      v0y,
      totalTime,
      maxHeight,
      maxRange,
    };
  }, [angleDeg, v0, g]);

  // Animation loop
  useEffect(() => {
    if (!isPlaying) return;

    let lastTimestamp = performance.now();

    const loop = (timestamp: number) => {
      const dt = (timestamp - lastTimestamp) / 1000;
      lastTimestamp = timestamp;

      setAnimTime((prev) => Math.min(prev + dt * 1.2, stats.totalTime));
      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isPlaying, stats.totalTime]);

  useEffect(() => {
    if (isPlaying && animTime >= stats.totalTime) setIsPlaying(false);
  }, [isPlaying, animTime, stats.totalTime]);

  const handleReset = () => {
    setIsPlaying(false);
    setAnimTime(0);
  };

  const handleLaunch = () => {
    setAnimTime(0);
    setIsPlaying(true);
  };

  // Draw trajectory on Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);

    // Padding
    const padX = 40;
    const padY = 35;
    const drawW = width - padX * 2;
    const drawH = height - padY * 2;

    // Scale calculation: allow maxRange and maxHeight to fit comfortably
    const maxViewRange = Math.max(stats.maxRange * 1.15, 40);
    const maxViewHeight = Math.max(stats.maxHeight * 1.3, 15);

    const scaleX = drawW / maxViewRange;
    const scaleY = drawH / maxViewHeight;

    // Draw Grid & Axes
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.3)';
    ctx.lineWidth = 1;

    // Ground line
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padX, height - padY);
    ctx.lineTo(width - padX, height - padY);
    ctx.stroke();

    // Vertical axis
    ctx.beginPath();
    ctx.moveTo(padX, padY);
    ctx.lineTo(padX, height - padY);
    ctx.stroke();

    // Full theoretical trajectory (dashed curve)
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);

    const numPoints = 80;
    for (let i = 0; i <= numPoints; i++) {
      const t = (i / numPoints) * stats.totalTime;
      const px = stats.v0x * t;
      const py = stats.v0y * t - 0.5 * g * t * t;

      const screenX = padX + px * scaleX;
      const screenY = height - padY - py * scaleY;

      if (i === 0) ctx.moveTo(screenX, screenY);
      else ctx.lineTo(screenX, screenY);
    }
    ctx.stroke();
    ctx.setLineDash([]); // reset

    // Animated trajectory trace
    if (animTime > 0) {
      ctx.beginPath();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;

      const steps = Math.min(100, Math.floor((animTime / stats.totalTime) * 100));
      for (let i = 0; i <= steps; i++) {
        const t = (i / 100) * stats.totalTime;
        if (t > animTime) break;
        const px = stats.v0x * t;
        const py = stats.v0y * t - 0.5 * g * t * t;

        const screenX = padX + px * scaleX;
        const screenY = height - padY - Math.max(0, py) * scaleY;

        if (i === 0) ctx.moveTo(screenX, screenY);
        else ctx.lineTo(screenX, screenY);
      }
      ctx.stroke();

      // Current ball position
      const curX = stats.v0x * animTime;
      const curY = Math.max(0, stats.v0y * animTime - 0.5 * g * animTime * animTime);

      const ballScreenX = padX + curX * scaleX;
      const ballScreenY = height - padY - curY * scaleY;

      // Glow behind ball
      const radGrad = ctx.createRadialGradient(
        ballScreenX,
        ballScreenY,
        2,
        ballScreenX,
        ballScreenY,
        14
      );
      radGrad.addColorStop(0, 'rgba(251, 146, 60, 0.9)');
      radGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = radGrad;
      ctx.beginPath();
      ctx.arc(ballScreenX, ballScreenY, 14, 0, Math.PI * 2);
      ctx.fill();

      // Ball
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.arc(ballScreenX, ballScreenY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Apex marker (Max Height)
    const apexX = padX + (stats.maxRange / 2) * scaleX;
    const apexY = height - padY - stats.maxHeight * scaleY;
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(apexX, apexY, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fda4af';
    ctx.font = '10px monospace';
    ctx.fillText(`H_max = ${stats.maxHeight.toFixed(1)} м`, apexX - 25, apexY - 8);

    // Range marker
    const endX = padX + stats.maxRange * scaleX;
    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.arc(endX, height - padY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillText(`L = ${stats.maxRange.toFixed(1)} м`, endX - 20, height - padY + 16);

    // Origin cannon indicator
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(padX, height - padY, 6, 0, Math.PI * 2);
    ctx.fill();
  }, [stats, g, animTime]);

  const handleAskAI = () => {
    const prompt = `Объясни баллистику и кинематику движения тела под углом к горизонту на примере: угол ${angleDeg}°, начальная скорость v₀ = ${v0} м/с на планете ${CELESTIAL_BODIES[planetIdx].name} (g = ${g} м/с²). Дальность полета L = ${stats.maxRange.toFixed(1)} м, максимальная высота H = ${stats.maxHeight.toFixed(1)} м, время полета t = ${stats.totalTime.toFixed(2)} с.
Объясни, почему в баскетболе или футболе важен угол броска, выдели формулы жирным и добавь практический бытовой лайфхак.`;
    onAskAI(prompt);
  };

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xl backdrop-blur-sm">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/30 flex items-center justify-center text-orange-400">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              Баллистика и полет под углом к горизонту
              <span className="text-xs px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-300 font-medium">9-10 класс</span>
            </h3>
            <p className="text-xs text-slate-400">
              Движение тела в поле тяжести, расчет дальности полета, высоты подъема и времени
            </p>
          </div>
        </div>

        <button
          onClick={handleAskAI}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-orange-600 hover:bg-orange-500 text-white transition-all shadow-sm"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Разобрать полет с помощником
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Canvas visualizer */}
        <div className="lg:col-span-8 flex flex-col bg-slate-950/60 rounded-xl border border-slate-800/80 p-3 relative overflow-hidden">
          {/* Header metrics overlay */}
          <div className="flex items-center justify-between mb-2 text-xs">
            <div className="flex items-center gap-3">
              <span className="text-slate-400">
                Дальность: <strong className="text-emerald-400 font-mono">{stats.maxRange.toFixed(1)} м</strong>
              </span>
              <span className="text-slate-400">
                Высота: <strong className="text-rose-400 font-mono">{stats.maxHeight.toFixed(1)} м</strong>
              </span>
              <span className="text-slate-400">
                Время: <strong className="text-sky-400 font-mono">{stats.totalTime.toFixed(2)} с</strong>
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={handleLaunch}
                disabled={isPlaying}
                className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white transition-all"
              >
                <Play className="w-3 h-3" /> Пуск
              </button>
              <button
                onClick={handleReset}
                className="p-1 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-800 transition-all"
                title="Сброс анимации"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <canvas
            ref={canvasRef}
            width={640}
            height={320}
            className="w-full h-auto bg-slate-950 rounded-lg border border-slate-800"
          />

          {/* Formulas strip */}
          <div className="mt-2.5 grid grid-cols-3 gap-2 text-center text-[11px] font-mono bg-slate-900/60 p-2 rounded-lg border border-slate-800/80">
            <div>
              <span className="text-slate-400 block text-[9px] font-sans">Дальность</span>
              <strong className="text-emerald-300">L = (v₀²·sin 2α) / g</strong>
            </div>
            <div>
              <span className="text-slate-400 block text-[9px] font-sans">Макс. высота</span>
              <strong className="text-rose-300">H = (v₀²·sin²α) / (2g)</strong>
            </div>
            <div>
              <span className="text-slate-400 block text-[9px] font-sans">Время полета</span>
              <strong className="text-sky-300">t = (2v₀·sin α) / g</strong>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="lg:col-span-4 space-y-4">
          {/* Planet gravity */}
          <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800">
            <label className="text-xs font-semibold text-slate-300 block mb-2">Гравитация (ускорение g)</label>
            <div className="grid grid-cols-2 gap-1.5">
              {CELESTIAL_BODIES.map((planet, idx) => (
                <button
                  key={planet.name}
                  onClick={() => {
                    setPlanetIdx(idx);
                    setAnimTime(0);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs text-left transition-all border ${
                    planetIdx === idx
                      ? 'bg-orange-500/20 border-orange-500 text-orange-200 font-semibold'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div>
                    {planet.icon} {planet.name}
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono">{planet.g} м/с²</div>
                </button>
              ))}
            </div>
          </div>

          {/* Angle slider */}
          <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800 space-y-1.5">
            <div className="flex justify-between text-xs text-slate-300">
              <span>Угол броска (α):</span>
              <span className="font-mono font-bold text-orange-400">{angleDeg}°</span>
            </div>
            <input
              type="range"
              aria-label="Угол броска"
              min="5"
              max="85"
              step="1"
              value={angleDeg}
              onChange={(e) => {
                setAngleDeg(Number(e.target.value));
                setAnimTime(0);
              }}
              className="w-full accent-orange-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>5° (настильный)</span>
              <span className="text-orange-400 font-medium">45° (макс. дальность)</span>
              <span>85° (навесной)</span>
            </div>
          </div>

          {/* Velocity slider */}
          <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800 space-y-1.5">
            <div className="flex justify-between text-xs text-slate-300">
              <span>Начальная скорость (v₀):</span>
              <span className="font-mono font-bold text-sky-400">{v0} м/с</span>
            </div>
            <input
              type="range"
              aria-label="Начальная скорость"
              min="5"
              max="50"
              step="1"
              value={v0}
              onChange={(e) => {
                setV0(Number(e.target.value));
                setAnimTime(0);
              }}
              className="w-full accent-sky-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>5 м/с (бросок рукой)</span>
              <span>{(v0 * 3.6).toFixed(0)} км/ч</span>
              <span>50 м/с (футбольный удар)</span>
            </div>
          </div>

          {/* Real-world Sports note */}
          <div className="p-3 rounded-xl bg-orange-950/20 border border-orange-900/40 text-xs text-slate-300 space-y-1">
            <div className="font-semibold text-orange-300 flex items-center gap-1.5">
              <span>🏀 Спортивный инсайт:</span>
            </div>
            <p className="text-slate-400 leading-relaxed text-[11px]">
              В баскетболе броски выполняют под углом <strong>50°–55°</strong>. При пологой траектории мяч "видит" овал кольца в проекции, а при навесной дуге кольцо для мяча становится максимально широким!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
