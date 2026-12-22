import { Download } from 'lucide-react';
import { appDownloadFor } from '../utils/appDownload';

export function DownloadAppButton() {
  if (import.meta.env.MODE === 'native') return null;
  const platform = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform || navigator.platform || '';
  const download = appDownloadFor(navigator.userAgent, platform);

  return <a href={download.href} download={download.file ? '' : undefined} rel="noopener"
    className="phyzix-action inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-sky-600 px-2.5 text-sm font-semibold text-sky-300 focus-visible:outline-sky-400">
    <Download className="size-4 shrink-0" aria-hidden="true" />
    {download.label}
  </a>;
}
