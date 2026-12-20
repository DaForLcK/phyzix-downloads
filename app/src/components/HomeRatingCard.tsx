import { useState } from 'react';
import { ChevronRight, Trophy } from 'lucide-react';
import { readContestRatingSummary } from '../utils/homeOverview';
import { secondary } from './LearningActivities';

export default function HomeRatingCard({ onOpenContest }: { onOpenContest: () => void }) {
  const [summary] = useState(() => readContestRatingSummary());

  return <section aria-labelledby="home-rating-title" className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6">
    <div className="flex items-center justify-between gap-2">
      <h2 id="home-rating-title" className="flex items-center gap-2 text-sm font-semibold text-sky-300">
        <Trophy className="size-5" aria-hidden="true" />Ваш рейтинг
      </h2>
      <span className="rounded-full border border-slate-700 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Соло</span>
    </div>
    <div className="mt-3 flex flex-wrap items-end gap-x-3 gap-y-1">
      <p className="text-4xl font-extrabold leading-none tabular-nums text-white sm:text-5xl">{summary.rating}</p>
      <p className="pb-0.5 text-xs text-slate-400">{summary.played ? `Раундов: ${summary.rounds}` : 'Стартовый рейтинг'}</p>
    </div>
    <p className="mt-2 text-sm text-slate-400">{summary.label}</p>
    <dl className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-center">
      <div>
        <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Верных</dt>
        <dd className="mt-0.5 text-lg font-bold tabular-nums text-white">{summary.solved}</dd>
      </div>
      <div>
        <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Попыток</dt>
        <dd className="mt-0.5 text-lg font-bold tabular-nums text-white">{summary.attempts}</dd>
      </div>
      <div>
        <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Серия</dt>
        <dd className="mt-0.5 text-lg font-bold tabular-nums text-white">{summary.bestStreak}</dd>
      </div>
    </dl>
    <button type="button" onClick={onOpenContest}
      className={secondary + ' mt-4 inline-flex w-full items-center justify-between gap-2'}>
      Перейти к соревнованиям<ChevronRight className="size-4 shrink-0" aria-hidden="true" />
    </button>
  </section>;
}
