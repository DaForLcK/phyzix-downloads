import type { ReactNode } from 'react';
import { GraduationCap } from 'lucide-react';

type Props = {
  title: string;
  actions?: ReactNode;
  grades?: { selected: number; onSelect: (grade: number) => void; anchorId?: string };
  children?: ReactNode;
};

export function StudyHeader({ title, actions, grades, children }: Props) {
  return (
    <header className="space-y-4 rounded-2xl border border-slate-800/90 bg-slate-900/95 p-4 shadow-2xl backdrop-blur-md lg:sticky lg:top-[68px] lg:z-30">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-white md:text-lg">
          <GraduationCap className="h-5 w-5 shrink-0 text-sky-400" aria-hidden="true" />
          {title}
        </h2>
        {actions}
      </div>
      {grades && (
        <div id={grades.anchorId} className="grid scroll-mt-44 grid-cols-5 gap-1.5 sm:gap-2 lg:scroll-mt-28" role="group" aria-label="Класс">
          {[7, 8, 9, 10, 11].map(grade => (
            <button type="button" key={grade} onClick={() => grades.onSelect(grade)}
              aria-pressed={grades.selected === grade}
              className={'whitespace-nowrap rounded-xl border px-1 py-2 text-center text-xs font-semibold transition-colors sm:px-3 ' + (
                grades.selected === grade
                  ? 'border-sky-400 bg-sky-500/20 text-sky-200 shadow-sm ring-1 ring-sky-500/40'
                  : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              )}
            >
              {grade} класс
            </button>
          ))}
        </div>
      )}
      {children}
    </header>
  );
}
