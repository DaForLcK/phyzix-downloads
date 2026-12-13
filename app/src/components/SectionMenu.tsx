import { ArrowLeft, ChevronRight } from 'lucide-react';

export function BackButton({ children, onClick, href }: {
  children: string;
  onClick?: () => void;
  href?: string;
}) {
  const style = 'inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-700 px-3 text-sm font-semibold text-sky-300 hover:border-sky-500 focus-visible:outline-sky-400';
  const content = <><ArrowLeft className="size-4 shrink-0" aria-hidden="true" />{children}</>;
  return href ? <a href={href} className={style}>{content}</a>
    : <button type="button" onClick={onClick} className={style}>{content}</button>;
}

export function SectionMenu<Id extends string>({ label, items, onSelect }: {
  label: string;
  items: ReadonlyArray<{ id: Id; title: string }>;
  onSelect: (id: Id) => void;
}) {
  return <nav aria-label={label} className="grid gap-2 lg:grid-cols-2">
    {items.map(({ id, title }) => <button key={id} type="button" onClick={() => onSelect(id)}
      className="phyzix-action flex min-h-14 w-full items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2 text-left text-base font-semibold text-white hover:border-sky-500 hover:bg-slate-800 focus-visible:outline-sky-400">
      {title}
      <ChevronRight className="phyzix-action-end ml-auto size-4 shrink-0 text-slate-400" aria-hidden="true" />
    </button>)}
  </nav>;
}
