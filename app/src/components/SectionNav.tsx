type SectionNavProps<Id extends string> = {
  label: string;
  items: ReadonlyArray<{ id: Id; title: string }>;
  current: Id;
  onSelect: (id: Id) => void;
};

export function SectionNav<Id extends string>({ label, items, current, onSelect }: SectionNavProps<Id>) {
  return <nav aria-label={label} className="flex flex-wrap gap-2">
    {items.map(({ id, title }) => <button key={id} type="button" aria-current={current === id ? 'page' : undefined}
      onClick={() => onSelect(id)}
      className={'phyzix-action min-h-11 rounded-xl border px-3 py-2 text-sm font-semibold focus-visible:outline-sky-400 ' +
        (current === id ? 'border-sky-400 bg-sky-500/20 text-sky-300' : 'border-slate-700 text-slate-300 hover:border-sky-500')}>
      {title}
    </button>)}
  </nav>;
}
