import React, { useState, useEffect, useRef } from 'react';
import { Atom, Play, Pause, RotateCcw, Sparkles, Thermometer } from 'lucide-react';

interface DiffusionLabProps {
  onAskAI: (prompt: string) => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  type: 'solvent' | 'solute';
  radius: number;
}

export const DiffusionLab: React.FC<DiffusionLabProps> = ({ onAskAI }) => {
  const [temperature, setTemperature] = useState<number>(300); // Kelvin (273K to 373K)
  const [particleCount, setParticleCount] = useState<number>(100);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [medium, setMedium] = useState<'gas' | 'liquid'>('liquid');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const animFrameRef = useRef<number | null>(null);

  // Initialize particles: blue solvent on left/everywhere, red dye in a concentrated drop
  const initParticles = () => {
    const particles: Particle[] = [];
    const width = 420;
    const height = 260;

    // Red solute particles in the center drop
    const soluteCount = Math.floor(particleCount * 0.4);
    for (let i = 0; i < soluteCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * 25;
      particles.push({
        x: width / 2 + Math.cos(angle) * dist,
        y: height / 2 + Math.sin(angle) * dist,
        vx: (Math.random() - 0.5) * 1.5,
        vy: (Math.random() - 0.5) * 1.5,
        type: 'solute',
        radius: 4.5,
      });
    }

    // Blue solvent particles
    const solventCount = particleCount - soluteCount;
    for (let i = 0; i < solventCount; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 1.5,
        vy: (Math.random() - 0.5) * 1.5,
        type: 'solvent',
        radius: 3,
      });
    }

    particlesRef.current = particles;
  };

  useEffect(() => {
    initParticles();
  }, [particleCount]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    const loop = () => {
      if (isPlaying) {
        // Temperature speed multiplier: v ~ sqrt(T)
        const speedScale = (Math.sqrt(temperature / 300) * (medium === 'gas' ? 2.5 : 1.2));

        for (const p of particlesRef.current) {
          p.x += p.vx * speedScale;
          p.y += p.vy * speedScale;

          // Bounce off container walls
          if (p.x - p.radius < 0) {
            p.x = p.radius;
            p.vx = -p.vx;
          } else if (p.x + p.radius > width) {
            p.x = width - p.radius;
            p.vx = -p.vx;
          }
          if (p.y - p.radius < 0) {
            p.y = p.radius;
            p.vy = -p.vy;
          } else if (p.y + p.radius > height) {
            p.y = height - p.radius;
            p.vy = -p.vy;
          }

          // Random thermal perturbations (Brownian collisions)
          p.vx += (Math.random() - 0.5) * 0.2;
          p.vy += (Math.random() - 0.5) * 0.2;

          // Damp velocity
          const maxSpeed = 3;
          const currentSpeed = Math.hypot(p.vx, p.vy);
          if (currentSpeed > maxSpeed) {
            p.vx = (p.vx / currentSpeed) * maxSpeed;
            p.vy = (p.vy / currentSpeed) * maxSpeed;
          }
        }
      }

      // Draw
      ctx.clearRect(0, 0, width, height);

      // Background grid
      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, width, height);

      // Draw solvent particles (blue/cyan)
      ctx.fillStyle = 'rgba(56, 189, 248, 0.4)';
      for (const p of particlesRef.current) {
        if (p.type === 'solvent') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw solute dye particles (bright rose/red with glow)
      for (const p of particlesRef.current) {
        if (p.type === 'solute') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fillStyle = '#f43f5e';
          ctx.shadowColor = '#f43f5e';
          ctx.shadowBlur = 8;
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      }

      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isPlaying, temperature, medium]);

  const handleAskAI = () => {
    const prompt = `Объясни диффузию и броуновское движение для 7 класса.
Сейчас в симуляторе температура T = ${temperature} К, среда: ${medium === 'gas' ? 'газ' : 'жидкость'}.
Объясни, что показывает этот опыт и как влияет изменение температуры.`;
    onAskAI(prompt);
  };

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xl backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-3 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
            <Atom className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              Диффузия и тепловое движение молекул
              <span className="text-xs px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 font-medium">7 класс</span>
            </h3>
            <p className="text-xs text-slate-400">
              Самопроизвольное перемешивание веществ, броуновское движение и зависимость скорости от температуры
            </p>
          </div>
        </div>

        <button
          onClick={handleAskAI}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-sky-600 hover:bg-sky-500 text-white transition-all shadow-sm"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Спросить помощника про диффузию
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Canvas Visualizer */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center bg-slate-950/60 rounded-xl border border-slate-800/80 p-3 relative overflow-hidden">
          <div className="w-full flex items-center justify-between text-xs mb-2">
            <span className="text-slate-400 font-mono">
              🔴 Капля красителя &nbsp;|&nbsp; 🔵 Молекулы среды
            </span>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className="px-3 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium transition-all flex items-center gap-1"
              >
                {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                {isPlaying ? 'Пауза' : 'Пуск'}
              </button>
              <button
                onClick={initParticles}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-all"
                title="Сбросить каплю в центр"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <canvas
            ref={canvasRef}
            width={420}
            height={260}
            className="w-full h-auto bg-slate-950 rounded-lg border border-slate-800"
          />

          <div className="mt-2 text-center text-[11px] text-slate-400">
            {temperature > 340 ? (
              <span className="text-amber-300 font-medium">
                При высокой температуре частицы в модели движутся быстрее.
              </span>
            ) : temperature < 285 ? (
              <span className="text-sky-300 font-medium">
                ❄️ Низкая температура: скорость молекул минимальна, процесс перемешивания сильно замедлен.
              </span>
            ) : (
              <span>Комнатная температура: плавное взаимное проникновение веществ.</span>
            )}
          </div>
        </div>

        {/* Controls */}
        <div className="lg:col-span-5 space-y-4">
          {/* Temperature Slider */}
          <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800 space-y-2">
            <div className="flex justify-between text-xs text-slate-300">
              <span className="flex items-center gap-1.5 font-semibold">
                <Thermometer className="w-4 h-4 text-rose-400" /> Температура среды:
              </span>
              <span className="font-mono font-bold text-amber-400">
                {temperature} К ({temperature - 273}°C)
              </span>
            </div>
            <input
              type="range"
              aria-label="Температура"
              min="273"
              max="373"
              step="1"
              value={temperature}
              onChange={(e) => setTemperature(Number(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>0°C (холодная вода)</span>
              <span>20°C (комната)</span>
              <span>100°C (кипяток)</span>
            </div>
          </div>

          {/* Medium Selector */}
          <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800">
            <label className="text-xs font-semibold text-slate-300 block mb-2">Агрегатное состояние среды:</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setMedium('liquid')}
                className={`p-2.5 rounded-lg text-xs font-semibold border transition-all ${
                  medium === 'liquid'
                    ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                💧 Жидкость (вода)
              </button>
              <button
                onClick={() => setMedium('gas')}
                className={`p-2.5 rounded-lg text-xs font-semibold border transition-all ${
                  medium === 'gas'
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                💨 Газ (воздух)
              </button>
            </div>
          </div>

          {/* Real-world lifehack box */}
          <div className="p-3.5 rounded-xl bg-amber-950/20 border border-amber-900/40 text-xs text-slate-300 space-y-1">
            <strong className="text-amber-300 block">💡 Бытовой лайфхак по диффузии:</strong>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Краситель постепенно распространяется в воде. При сравнении двух температур учитывайте, что течение воды тоже переносит краситель.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
