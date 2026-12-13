import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Activity, Play, Pause, RotateCcw, Sparkles } from 'lucide-react';

interface PendulumLabProps {
  onAskAI: (prompt: string) => void;
}

export const PendulumLab: React.FC<PendulumLabProps> = ({ onAskAI }) => {
  const [lengthM, setLengthM] = useState(1.0); // meters
  const [massKg, setMassKg] = useState(0.5); // kg
  const [gravity, setGravity] = useState(9.8); // m/s^2
  const [maxAngleDeg, setMaxAngleDeg] = useState(10); // degrees
  const [isPlaying, setIsPlaying] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const timeRef = useRef<number>(0);

  // Period T = 2 * pi * sqrt(l / g)
  const period = useMemo(() => {
    return 2 * Math.PI * Math.sqrt(lengthM / gravity);
  }, [lengthM, gravity]);

  // Current physics state
  const [currentTheta, setCurrentTheta] = useState(0);

  useEffect(() => {
    let lastTime = performance.now();

    const loop = (timestamp: number) => {
      if (isPlaying) {
        const dt = (timestamp - lastTime) / 1000;
        timeRef.current += dt;

        // Angular frequency omega = sqrt(g / l)
        const omega = Math.sqrt(gravity / lengthM);
        const theta0Rad = (maxAngleDeg * Math.PI) / 180;
        const theta = theta0Rad * Math.cos(omega * timeRef.current);
        setCurrentTheta(theta);
      }
      lastTime = timestamp;
      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isPlaying, gravity, lengthM, maxAngleDeg]);

  // Energy calculations
  const { potentialEnergy, kineticEnergy, totalEnergy } = useMemo(() => {
    const theta0Rad = (maxAngleDeg * Math.PI) / 180;
    // max height h_max = l * (1 - cos(theta_0))
    const hMax = lengthM * (1 - Math.cos(theta0Rad));
    const eTotal = massKg * gravity * hMax;

    // current height h = l * (1 - cos(currentTheta))
    const hCurrent = lengthM * (1 - Math.cos(currentTheta));
    const ePot = massKg * gravity * hCurrent;
    const eKin = Math.max(0, eTotal - ePot);

    return {
      potentialEnergy: ePot,
      kineticEnergy: eKin,
      totalEnergy: eTotal,
    };
  }, [lengthM, massKg, gravity, maxAngleDeg, currentTheta]);

  // Canvas Drawing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);

    // Anchor point
    const originX = width / 2;
    const originY = 30;

    // Scale length to canvas pixels (max length 3.5m -> ~200px)
    const pixelLength = 40 + (lengthM / 3.5) * 160;

    const bobX = originX + pixelLength * Math.sin(currentTheta);
    const bobY = originY + pixelLength * Math.cos(currentTheta);

    // Ceiling support
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(originX - 40, originY);
    ctx.lineTo(originX + 40, originY);
    ctx.stroke();

    // Pivot pin
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(originX, originY, 5, 0, Math.PI * 2);
    ctx.fill();

    // String
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(bobX, bobY);
    ctx.stroke();

    // Motion arc trajectory
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.15)';
    ctx.setLineDash([3, 3]);
    const maxRad = (maxAngleDeg * Math.PI) / 180;
    ctx.arc(originX, originY, pixelLength, Math.PI / 2 - maxRad, Math.PI / 2 + maxRad);
    ctx.stroke();
    ctx.setLineDash([]);

    // Bob glow
    const bobRadius = 10 + massKg * 3;
    const grad = ctx.createRadialGradient(bobX, bobY, 2, bobX, bobY, bobRadius * 1.5);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.9)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0.1)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(bobX, bobY, bobRadius * 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Bob sphere
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.arc(bobX, bobY, bobRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2;
    ctx.stroke();
  }, [lengthM, massKg, currentTheta, maxAngleDeg]);

  const handleAskAI = () => {
    const prompt = `Объясни закон колебаний математического маятника: формула Гюйгенса T = 2π√(l / g).
У нас длина нити l = ${lengthM} м, масса груза m = ${massKg} кг, период T = ${period.toFixed(2)} с.
Объясни, почему период НЕ зависит от массы груза (опыт Галилея с качающейся люстрой), как этот закон работает в детских качелях и маятниковых часах, выдели формулы жирным и добавь бытовой лайфхак.`;
    onAskAI(prompt);
  };

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xl backdrop-blur-sm">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              Математический маятник и закон сохранения энергии
              <span className="text-xs px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 font-medium">9 класс</span>
            </h3>
            <p className="text-xs text-slate-400">
              Гармонические колебания, период, взаимопревращение потенциальной и кинетической энергии
            </p>
          </div>
        </div>

        <button
          onClick={handleAskAI}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white transition-all shadow-sm"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Спросить помощника про маятник
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Visual Animation & Energy Bars */}
        <div className="lg:col-span-7 flex flex-col items-center justify-between bg-slate-950/60 rounded-xl border border-slate-800/80 p-4 relative min-h-[350px]">
          {/* Key Formula */}
          <div className="w-full flex items-center justify-between mb-2">
            <span className="bg-slate-900/90 border border-slate-700/80 px-2.5 py-1 rounded-md text-xs font-mono text-cyan-300 shadow">
              <strong>T = 2π · √(l / g)</strong>
            </span>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white transition-all"
              >
                {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                {isPlaying ? 'Пауза' : 'Пуск'}
              </button>
              <button
                onClick={() => {
                  timeRef.current = 0;
                  setCurrentTheta((maxAngleDeg * Math.PI) / 180);
                }}
                className="p-1 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-800"
                title="Сбросить фазу"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <canvas ref={canvasRef} width={380} height={230} className="w-full max-w-[380px] h-[230px]" />

          {/* Energy Bars: Kinetic vs Potential */}
          <div className="w-full bg-slate-900/90 p-3 rounded-xl border border-slate-800 text-xs space-y-2 mt-2">
            <div className="flex justify-between items-center text-[11px] text-slate-300">
              <span className="text-emerald-400 font-semibold">Кинетическая энергия (E_k):</span>
              <span className="font-mono">{kineticEnergy.toFixed(2)} Дж</span>
            </div>
            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-400 transition-all duration-75"
                style={{
                  width: `${Math.min(100, (kineticEnergy / Math.max(0.01, totalEnergy)) * 100)}%`,
                }}
              />
            </div>

            <div className="flex justify-between items-center text-[11px] text-slate-300">
              <span className="text-sky-400 font-semibold">Потенциальная энергия (E_p):</span>
              <span className="font-mono">{potentialEnergy.toFixed(2)} Дж</span>
            </div>
            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-400 transition-all duration-75"
                style={{
                  width: `${Math.min(100, (potentialEnergy / Math.max(0.01, totalEnergy)) * 100)}%`,
                }}
              />
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="lg:col-span-5 space-y-4">
          {/* Period metric card */}
          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-center">
            <span className="text-xs text-slate-400 block uppercase font-mono">Период одного колебания (T)</span>
            <span className="text-3xl font-extrabold font-mono text-cyan-400">
              {period.toFixed(2)} <span className="text-lg font-normal">сек</span>
            </span>
            <span className="block text-[11px] text-slate-400 mt-1">
              Частота: <strong>{(1 / period).toFixed(2)} Гц</strong> (колебаний в секунду)
            </span>
          </div>

          {/* Length slider */}
          <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800 space-y-1.5">
            <div className="flex justify-between text-xs text-slate-300">
              <span>Длина подвеса (l):</span>
              <span className="font-mono font-bold text-cyan-400">{lengthM.toFixed(2)} м</span>
            </div>
            <input
              type="range"
              min="0.2"
              max="3.0"
              step="0.05"
              aria-label="Длина подвеса"
              value={lengthM}
              onChange={(e) => setLengthM(Number(e.target.value))}
              className="w-full accent-cyan-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>0.2 м</span>
              <span>1.0 м (секундный маятник)</span>
              <span>3.0 м</span>
            </div>
          </div>

          {/* Mass slider */}
          <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800 space-y-1.5">
            <div className="flex justify-between text-xs text-slate-300">
              <span>Масса груза (m):</span>
              <span className="font-mono font-bold text-slate-200">{massKg.toFixed(1)} кг</span>
            </div>
            <input
              type="range"
              min="0.1"
              max="3.0"
              step="0.1"
              aria-label="Масса груза"
              value={massKg}
              onChange={(e) => setMassKg(Number(e.target.value))}
              className="w-full accent-slate-400 cursor-pointer"
            />
            <div className="text-[10px] text-amber-400/90 italic">
              💡 Обратите внимание: изменение массы никак не влияет на период T!
            </div>
          </div>

          {/* Amplitude angle slider */}
          <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800 space-y-1.5">
            <div className="flex justify-between text-xs text-slate-300">
              <span>Угол θ₀ в приближении малых колебаний:</span>
              <span className="font-mono font-bold text-slate-200">{maxAngleDeg}°</span>
            </div>
            <input
              type="range"
              min="5"
              max="15"
              step="1"
              aria-label="Угол начального отклонения"
              value={maxAngleDeg}
              onChange={(e) => setMaxAngleDeg(Number(e.target.value))}
              className="w-full accent-cyan-500 cursor-pointer"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
