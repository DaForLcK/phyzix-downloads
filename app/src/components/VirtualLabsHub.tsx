import React, { useState } from 'react';
import { Waves, Zap, Target, Activity, Compass, FlaskConical } from 'lucide-react';
import { ArchimedesLab } from './labs/ArchimedesLab';
import { OhmCircuitLab } from './labs/OhmCircuitLab';
import { BallisticsLab } from './labs/BallisticsLab';
import { PendulumLab } from './labs/PendulumLab';
import { OpticsLab } from './labs/OpticsLab';

interface VirtualLabsHubProps {
  onAskAI: (prompt: string) => void;
}

const LABS = [
  {
    id: 'archimedes',
    title: 'Закон Архимеда',
    subtitle: 'Плавание тел и выталкивающая сила',
    grade: '7 класс',
    icon: Waves,
    color: 'text-sky-400',
    bg: 'bg-sky-500/10 border-sky-500/30',
  },
  {
    id: 'ohm',
    title: 'Закон Ома',
    subtitle: 'Электрическая цепь, реостат и КЗ',
    grade: '8 класс',
    icon: Zap,
    color: 'text-amber-400',
    bg: 'bg-amber-500/10 border-amber-500/30',
  },
  {
    id: 'ballistics',
    title: 'Баллистика',
    subtitle: 'Движение под углом, спорт и планеты',
    grade: '9-10 класс',
    icon: Target,
    color: 'text-orange-400',
    bg: 'bg-orange-500/10 border-orange-500/30',
  },
  {
    id: 'pendulum',
    title: 'Маятник и энергия',
    subtitle: 'Гармонические колебания и E_k / E_p',
    grade: '9 класс',
    icon: Activity,
    color: 'text-cyan-400',
    bg: 'bg-cyan-500/10 border-cyan-500/30',
  },
  {
    id: 'optics',
    title: 'Оптика Снеллиуса',
    subtitle: 'Преломление света и оптоволокно',
    grade: '8, 11 класс',
    icon: Compass,
    color: 'text-violet-400',
    bg: 'bg-violet-500/10 border-violet-500/30',
  },
];

export const VirtualLabsHub: React.FC<VirtualLabsHubProps> = ({ onAskAI }) => {
  const [activeLabId, setActiveLabId] = useState('archimedes');

  return (
    <div className="space-y-6">
      {/* Lab Selector Navigation */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl backdrop-blur-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
            <FlaskConical className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Виртуальная лаборатория (Практикум)</h2>
            <p className="text-xs text-slate-400">
              Интерактивные симуляторы физических законов с изменяемыми параметрами
            </p>
          </div>
        </div>

        {/* Labs buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {LABS.map((lab) => {
            const Icon = lab.icon;
            const isActive = activeLabId === lab.id;

            return (
              <button
                key={lab.id}
                onClick={() => setActiveLabId(lab.id)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  isActive
                    ? 'bg-slate-800 border-sky-400 shadow-md ring-1 ring-sky-500'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-850'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <Icon className={`w-4 h-4 ${lab.color}`} />
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 font-mono">
                    {lab.grade}
                  </span>
                </div>
                <div className="text-xs font-bold text-white truncate">{lab.title}</div>
                <div className="text-[10px] text-slate-400 truncate mt-0.5">{lab.subtitle}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Render Active Lab */}
      <div>
        {activeLabId === 'archimedes' && <ArchimedesLab onAskAI={onAskAI} />}
        {activeLabId === 'ohm' && <OhmCircuitLab onAskAI={onAskAI} />}
        {activeLabId === 'ballistics' && <BallisticsLab onAskAI={onAskAI} />}
        {activeLabId === 'pendulum' && <PendulumLab onAskAI={onAskAI} />}
        {activeLabId === 'optics' && <OpticsLab onAskAI={onAskAI} />}
      </div>
    </div>
  );
};
