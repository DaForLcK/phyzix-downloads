import { useRef } from 'react';
import { ExternalLink } from 'lucide-react';
import type { PracticeTask } from '../data/practiceTaskBank';

type Reference = NonNullable<PracticeTask['reference']>;
const openedPdfs = new Map<string, string>();

export function PracticeSource({ reference, showSource = true }: { reference: Reference; showSource?: boolean }) {
  const picker = useRef<HTMLInputElement>(null);
  const openPage = (url: string) => window.open(`${url}#page=${reference.page}`, '_blank', 'noopener,noreferrer');

  if (reference.onlineUrl) return (
    <div className="space-y-1 text-xs text-slate-400">
      {showSource && <p>{reference.title}, стр. {reference.page}, PDF</p>}
      <a href={`${reference.onlineUrl}#page=${reference.page}`} target="_blank" rel="noopener noreferrer"
        className="inline-flex items-center gap-1 rounded py-1 text-sky-400 hover:underline">
        <ExternalLink className="h-3 w-3" aria-hidden="true" />
        Открыть условие в PDF
      </a>
    </div>
  );

  return (
    <div className="space-y-1 text-xs text-slate-400">
      {showSource && <p>{reference.title}, стр. {reference.page}, PDF</p>}
      <button type="button"
        className="inline-flex items-center gap-1 rounded py-1 text-sky-400 hover:underline"
        onClick={() => {
          const url = openedPdfs.get(reference.title);
          if (url) openPage(url);
          else picker.current?.click();
        }}>
        <ExternalLink className="h-3 w-3" aria-hidden="true" />
        Открыть страницу из своего PDF
      </button>
      <input ref={picker} type="file" accept="application/pdf,.pdf" hidden
        aria-label={`Выбрать PDF: ${reference.title}`}
        onChange={event => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (!file || !file.name.toLowerCase().endsWith('.pdf')) return;
          const url = URL.createObjectURL(file);
          openedPdfs.set(reference.title, url);
          openPage(url);
        }}
      />
    </div>
  );
}
