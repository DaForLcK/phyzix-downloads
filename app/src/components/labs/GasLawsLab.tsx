import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Gauge, Sparkles, Thermometer, Layers } from 'lucide-react';

interface GasLawsLabProps {
  onAskAI: (prompt: string) => void;
}

type ProcessType = 'isothermal' | 'isobaric' | 'isochoric';

export const GasLawsLab: React.FC<GasLawsLabProps> = ({ onAskAI }) => {
  const [processType, setProcessType] = useState<ProcessType>('isothermal');
  const [temperature, setTemperature] = useState<number>(300); // Kelvin
  const [volumeLiters, setVolumeLiters] = useState<number>(10); // Liters
  const [gasMoles, setGasMoles] = useState<number>(1); // mol

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // R = 8.31 J/(mol·K)
  // p = (v * R * T) / V
  const pressureKPa = useMemo(() => {
    // Volume in m^3 = Liters / 1000
    const volM3 = Math.max(1, volumeLiters) / 1000;
    const pPa = (gasMoles * 8.314 * temperature) / volM3;
    return Math.round(pPa / 1000); // in kPa
  }, [temperature, volumeLiters, gasMoles]);

  // Handle process mode changes
  const handleProcessChange = (type: ProcessType) => {
    setProcessType(type);
    if (type === 'isothermal') {
      setTemperature(300);
    } else if (type === 'isochoric') {
      setVolumeLiters(10);
    }
  };

  // Draw piston & molecules
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);

    // Cylinder boundaries
    const cylX = 60;
    const cylY = 30;
    const cylW = 280;
    const cylH = 180;

    // Piston position depends on volume (2L to 20L)
    const pistonHeight = Math.min(cylH - 20, Math.max(30, (volumeLiters / 20) * (cylH - 30)));
    const pistonY = cylY + cylH - pistonHeight;

    // Draw Cylinder walls
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    // Left wall
    ctx.moveTo(cylX, cylY);
    ctx.lineTo(cylX, cylY + cylH);
    // Bottom wall
    ctx.lineTo(cylX + cylW, cylY + cylH);
    // Right wall
    ctx.lineTo(cylX + cylW, cylY);
    ctx.stroke();

    // Gas chamber background (glows warm when hot, cool when cold)
    const tempRatio = Math.min(1, Math.max(0, (temperature - 200) / 400));
    ctx.fillStyle = `rgba(${Math.floor(200 * tempRatio)}, ${Math.floor(100 * (1 - tempRatio))}, 250, 0.15)`;
    ctx.fillRect(cylX + 2, pistonY, cylW - 4, cylH - (pistonY - cylY) - 2);

    // Draw Piston
    ctx.fillStyle = '#475569';
    ctx.fillRect(cylX + 2, pistonY - 14, cylW - 4, 14);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.strokeRect(cylX + 2, pistonY - 14, cylW - 4, 14);

    // Piston rod
    ctx.fillStyle = '#64748b';
    ctx.fillRect(cylX + cylW / 2 - 8, cylY - 20, 16, pistonY - cylY + 6);

    // Molecules bouncing inside chamber
    const moleculeCount = 35;
    ctx.fillStyle = '#38bdf8';
    for (let i = 0; i < moleculeCount; i++) {
      const seedX = (i * 37) % (cylW - 20);
      const seedY = (i * 23) % Math.max(10, pistonHeight - 15);
      const mx = cylX + 10 + seedX;
      const my = pistonY + 10 + seedY;

      ctx.beginPath();
      ctx.arc(mx, my, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Flame / Burner at bottom if temperature > 350K
    if (temperature > 350) {
      ctx.fillStyle = '#f97316';
      for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.arc(cylX + 35 + i * 35, cylY + cylH + 10, 8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, [temperature, volumeLiters]);

  const handleAskAI = () => {
    const prompt = `Объясни газовые законы и уравнение Менделеева-Клапейрона: p·V = (m/M)·R·T для 10 класса.
Текущий процесс: ${
      processType === 'isothermal'
        ? 'Изотермический (T = const)'
        : processType === 'isobaric'
        ? 'Изобарный (p = const)'
        : 'Изохорный (V = const)'
    }.
Параметры газа: Давление p = ${pressureKPa} кПа, Объем V = ${volumeLiters} л, Температура T = ${temperature} К (${temperature - 273}°C).
Объясни работу дизельного двигателя или компрессора, выдели формулы жирным и добавь практический бытовой лайфхак.`;
    onAskAI(prompt);
  };

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xl backdrop-blur-sm">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-3 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Gauge className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              Идеальный газ, уравнение Менделеева-Клапейрона и изопроцессы
              <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-medium">10 класс</span>
            </h3>
            <p className="text-xs text-slate-400">
              Поведение газа под поршнем: изотерма Бойля-Мариотта, изобара Гей-Люссака, изохора Шарля
            </p>
          </div>
        </div>

        <button
          onClick={handleAskAI}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-600 hover:bg-amber-500 text-white transition-all shadow-sm"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Разобрать изопроцесс с помощником
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Visual Cylinder with Piston */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center bg-slate-950/60 rounded-xl border border-slate-800/80 p-3 relative overflow-hidden">
          {/* Key formula badge */}
          <div className="w-full flex items-center justify-between text-xs mb-2">
            <span className="font-mono text-amber-300 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
              <strong>p · V = ν · R · T</strong>
            </span>
            <span className="text-[11px] text-slate-400">
              {processType === 'isothermal' && 'T = const (Бойль-Мариотт: pV = const)'}
              {processType === 'isobaric' && 'p = const (Гей-Люссак: V/T = const)'}
              {processType === 'isochoric' && 'V = const (Шарль: p/T = const)'}
            </span>
          </div>

          <canvas ref={canvasRef} width={400} height={230} className="w-full max-w-[400px] h-auto" />

          {/* Real-time gauges */}
          <div className="w-full grid grid-cols-3 gap-2 mt-3 text-center">
            <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Давление (p)</span>
              <strong className="text-sm font-mono text-amber-400">{pressureKPa} кПа</strong>
            </div>
            <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Объем (V)</span>
              <strong className="text-sm font-mono text-sky-400">{volumeLiters} л</strong>
            </div>
            <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Температура (T)</span>
              <strong className="text-sm font-mono text-rose-400">{temperature} К</strong>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="lg:col-span-5 space-y-4">
          {/* Process Type Selector */}
          <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800">
            <label className="text-xs font-semibold text-slate-300 block mb-2">Выберите изопроцесс:</label>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'isothermal', label: 'Изотермический', note: 'T = const' },
                { id: 'isobaric', label: 'Изобарный', note: 'p = const' },
                { id: 'isochoric', label: 'Изохорный', note: 'V = const' },
              ].map((proc) => (
                <button
                  key={proc.id}
                  onClick={() => handleProcessChange(proc.id as ProcessType)}
                  className={`p-2 rounded-lg text-left border transition-all ${
                    processType === proc.id
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200 font-semibold'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="text-[11px] leading-tight">{proc.label}</div>
                  <div className="text-[9px] text-slate-500 font-mono mt-0.5">{proc.note}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Volume Slider (if not isochoric) */}
          <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800 space-y-1.5">
            <div className="flex justify-between text-xs text-slate-300">
              <span>Объем газа (V):</span>
              <span className="font-mono font-bold text-sky-400">{volumeLiters} литров</span>
            </div>
            <input
              type="range"
              aria-label="Объём газа"
              min="3"
              max="18"
              step="1"
              disabled={processType === 'isochoric'}
              value={volumeLiters}
              onChange={(e) => setVolumeLiters(Number(e.target.value))}
              className="w-full accent-sky-500 cursor-pointer disabled:opacity-40"
            />
          </div>

          {/* Temperature Slider (if not isothermal) */}
          <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800 space-y-1.5">
            <div className="flex justify-between text-xs text-slate-300">
              <span>Температура газа (T):</span>
              <span className="font-mono font-bold text-rose-400">{temperature} К ({temperature - 273}°C)</span>
            </div>
            <input
              type="range"
              aria-label="Температура"
              min="150"
              max="600"
              step="10"
              disabled={processType === 'isothermal'}
              value={temperature}
              onChange={(e) => setTemperature(Number(e.target.value))}
              className="w-full accent-rose-500 cursor-pointer disabled:opacity-40"
            />
          </div>

          {/* Practical insight box */}
          <div className="p-3.5 rounded-xl bg-amber-950/20 border border-amber-900/40 text-xs text-slate-300 space-y-1">
            <strong className="text-amber-300 block">🚗 Практический инсайт (автомобильные шины):</strong>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Объем шины колеса почти постоянен (V ≈ const, изохорный процесс). Летом при скоростной езде по трассе резина нагревается трением об асфальт от 20°C (293 К) до 70°C (343 К). По закону Шарля p/T = const давление воздуха в колесах подскакивает на 0.4–0.5 атм!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
