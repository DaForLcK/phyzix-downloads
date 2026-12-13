import React, { useState, useRef, useEffect } from 'react';
import { Waves, Sparkles } from 'lucide-react';

interface WaveInterferenceLabProps {
  onAskAI: (prompt: string) => void;
}

export const WaveInterferenceLab: React.FC<WaveInterferenceLabProps> = ({ onAskAI }) => {
  const [wavelength, setWavelength] = useState<number>(20); // wave period in pixels
  const [slitDistance, setSlitDistance] = useState<number>(60); // distance between sources
  const [timeOffset, setTimeOffset] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);

  useEffect(() => {
    let t = 0;
    const loop = () => {
      t += 0.15;
      setTimeOffset(t);
      animFrameRef.current = requestAnimationFrame(loop);
    };
    animFrameRef.current = requestAnimationFrame(loop);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    const imgData = ctx.createImageData(width, height);
    const data = imgData.data;

    const s1x = 40;
    const s1y = height / 2 - slitDistance / 2;

    const s2x = 40;
    const s2y = height / 2 + slitDistance / 2;

    const k = (2 * Math.PI) / wavelength;

    for (let x = 0; x < width; x += 2) {
      for (let y = 0; y < height; y += 2) {
        const d1 = Math.hypot(x - s1x, y - s1y);
        const d2 = Math.hypot(x - s2x, y - s2y);

        // Wave superposition: A = sin(k*d1 - wt) + sin(k*d2 - wt)
        const wave1 = Math.sin(k * d1 - timeOffset);
        const wave2 = Math.sin(k * d2 - timeOffset);
        const total = (wave1 + wave2) / 2; // -1 to 1

        const intensity = Math.floor((total + 1) * 127);

        // Fill 2x2 block
        for (let dx = 0; dx < 2 && x + dx < width; dx++) {
          for (let dy = 0; dy < 2 && y + dy < height; dy++) {
            const idx = ((y + dy) * width + (x + dx)) * 4;
            data[idx] = Math.floor(intensity * 0.2); // R
            data[idx + 1] = Math.floor(intensity * 0.7); // G (emerald/cyan wave)
            data[idx + 2] = intensity; // B
            data[idx + 3] = 255;
          }
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);

    // Draw Source Dots
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(s1x, s1y, 5, 0, Math.PI * 2);
    ctx.arc(s2x, s2y, 5, 0, Math.PI * 2);
    ctx.fill();

    // Screen line on right
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(width - 10, 10);
    ctx.lineTo(width - 10, height - 10);
    ctx.stroke();
  }, [wavelength, slitDistance, timeOffset]);

  const handleAskAI = () => {
    const prompt = `Объясни волновую оптику и интерференцию света для 11 класса: опыт Юнга, условие максимумов d · sin θ = k · λ.
Сейчас в симуляторе расстояние между щелями d = ${slitDistance} пикс, длина волны λ = ${wavelength} пикс.
Объясни, как на интерференции работает просветление оптики очков и объективов камер (четвертьволновая пленка), выдели формулы жирным и добавь бытовой лайфхак.`;
    onAskAI(prompt);
  };

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xl backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-3 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-500/10 border border-violet-500/30 flex items-center justify-center text-violet-400">
            <Waves className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              Волновая оптика: интерференция и дифракция света
              <span className="text-xs px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300 font-medium">11 класс</span>
            </h3>
            <p className="text-xs text-slate-400">
              Опыт Юнга, наложение когерентных световых волн, полосы максимумов и просветляющие покрытия
            </p>
          </div>
        </div>

        <button
          onClick={handleAskAI}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-violet-600 hover:bg-violet-500 text-white transition-all shadow-sm"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Спросить помощника про интерференцию
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Canvas Visualizer */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center bg-slate-950/60 rounded-xl border border-slate-800/80 p-3 relative overflow-hidden">
          <div className="w-full flex items-center justify-between text-xs mb-2">
            <span className="font-mono text-violet-300 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
              <strong>Δd = k · λ (максимум)</strong>
            </span>
            <span className="text-slate-400 text-[11px]">
              Светлые полосы: гребень + гребень | Темные: узел (гашение)
            </span>
          </div>

          <canvas ref={canvasRef} width={400} height={220} className="w-full max-w-[400px] h-auto rounded border border-slate-800" />
        </div>

        {/* Controls */}
        <div className="lg:col-span-5 space-y-4">
          {/* Wavelength Slider */}
          <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800 space-y-1">
            <div className="flex justify-between text-xs text-slate-300">
              <span>Длина волны (λ):</span>
              <span className="font-mono font-bold text-violet-400">{wavelength} пкс</span>
            </div>
            <input
              type="range"
              min="10"
              max="35"
              step="1"
              aria-label="Длина волны"
              value={wavelength}
              onChange={(e) => setWavelength(Number(e.target.value))}
              className="w-full accent-violet-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>Фиолетовый (короткая λ)</span>
              <span>Красный (длинная λ)</span>
            </div>
          </div>

          {/* Slit Distance Slider */}
          <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800 space-y-1">
            <div className="flex justify-between text-xs text-slate-300">
              <span>Расстояние между источниками (d):</span>
              <span className="font-mono font-bold text-sky-400">{slitDistance} пкс</span>
            </div>
            <input
              type="range"
              min="30"
              max="100"
              step="5"
              aria-label="Расстояние между щелями"
              value={slitDistance}
              onChange={(e) => setSlitDistance(Number(e.target.value))}
              className="w-full accent-sky-500 cursor-pointer"
            />
          </div>

          {/* Lifehack */}
          <div className="p-3.5 rounded-xl bg-violet-950/20 border border-violet-900/40 text-xs text-slate-300 space-y-1">
            <strong className="text-violet-300 block">💡 Оптика в быту (просветление очков):</strong>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Почему дорогие очки и объективы фотоаппаратов отливают зеленовато-сиреневым оттенком? На линзу наносят тончайшую прозрачную пленку толщиной d = λ / (4n). Волна, отраженная от верха пленки, и волна от стекла встречаются в противофазе и гасят друг друга интерференцией. Блики исчезают, а 99.8% света проходит сквозь линзу!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
