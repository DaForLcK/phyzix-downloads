import { useState } from 'react';
import { Lightbulb } from 'lucide-react';

export interface HelpOption {
  id: string;
  label: string;
  content: string;
}

export function ContextHelper({ options, title = 'Помощник', action, onOpenOption }: {
  options: readonly HelpOption[];
  title?: string;
  action?: { optionId: string; label: string; onClick: () => void };
  onOpenOption?: (id: string) => void;
}) {
  const [activeId, setActiveId] = useState<string>();
  const active = options.find(option => option.id === activeId);

  return (
    <details className="rounded-xl border border-sky-500/25 bg-sky-500/5 px-3 py-2.5">
      <summary className="cursor-pointer text-sm font-semibold text-sky-300">
        <Lightbulb aria-hidden="true" className="mr-1.5 inline-block h-4 w-4" />
        {title}
      </summary>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Вопросы помощнику">
        {options.map(option => (
          <button key={option.id} type="button" aria-pressed={option.id === activeId}
            onClick={() => { setActiveId(option.id); onOpenOption?.(option.id); }}
            className="rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-200 hover:border-sky-500 aria-pressed:border-sky-500 aria-pressed:bg-sky-600 aria-pressed:text-white">
            {option.label}
          </button>
        ))}
      </div>
      {active && <p role="status" className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-200">{active.content}</p>}
      {active && action?.optionId === active.id && (
        <button type="button" onClick={action.onClick}
          className="mt-3 rounded-lg border border-sky-500/50 px-3 py-2 text-xs font-semibold text-sky-300 hover:bg-sky-500/15">
          {action.label}
        </button>
      )}
    </details>
  );
}
