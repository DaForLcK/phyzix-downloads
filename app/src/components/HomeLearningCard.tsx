import { BookOpen, CheckCircle2, Clock3, Play, Plus } from 'lucide-react';
import { learningOverview } from '../utils/homeOverview';
import { useLearningProgress } from './useLearningProgress';
import { primary } from './LearningActivities';

export default function HomeLearningCard({ onOpenLearning }: { onOpenLearning: (openLesson: boolean) => void }) {
  const { program, ready } = useLearningProgress();
  const overview = learningOverview(program);
  const icon = overview.kind === 'empty' ? <Plus className="size-4" aria-hidden="true" />
    : overview.kind === 'waiting' ? <Clock3 className="size-4" aria-hidden="true" />
    : overview.kind === 'finished' ? <CheckCircle2 className="size-4" aria-hidden="true" />
    : <Play className="size-4" aria-hidden="true" />;

  return <section aria-labelledby="home-learning-title" className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6">
    <h2 id="home-learning-title" className="flex items-center gap-2 text-sm font-semibold text-sky-300">
      <BookOpen className="size-5" aria-hidden="true" />Учебная программа
    </h2>
    {!ready ? <p role="status" className="mt-3 text-sm text-slate-400">Загружаем программу…</p> : <>
      <h3 className="mt-3 text-xl font-bold text-white sm:text-2xl">{overview.title}</h3>
      <p className="mt-2 flex-1 text-sm text-slate-300 sm:text-base">{overview.description}</p>
      {overview.stepLabel && overview.progress !== undefined && <div className="mt-4">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>{overview.stepLabel}</span><span>{overview.progress}%</span>
        </div>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-800">
          <span className="block h-full rounded-full bg-sky-400" style={{ width: `${overview.progress}%` }} />
        </div>
      </div>}
      {overview.grade && <p className="mt-3 text-xs text-slate-500">{overview.grade} класс · {overview.meta}</p>}
      <div className="mt-5">
        <button type="button" className={primary + ' inline-flex items-center gap-2'} onClick={() => onOpenLearning(overview.openLesson)}>
          {icon}{overview.actionLabel}
        </button>
      </div>
    </>}
  </section>;
}
