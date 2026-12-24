import { Download } from 'lucide-react';
import { appBase } from '../utils/pageAddress';

export function DownloadAppButton() {
  if (import.meta.env.MODE === 'native') return null;

  return <a href={appBase + 'download/'} data-install-link
    className="phyzix-action inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-sky-600 px-2.5 text-sm font-semibold text-sky-300 focus-visible:outline-sky-400">
    <Download className="size-4 shrink-0" aria-hidden="true" />
    Установить
  </a>;
}
