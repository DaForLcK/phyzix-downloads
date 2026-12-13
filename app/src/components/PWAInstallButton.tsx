import { useRef } from 'react';
import { Download } from 'lucide-react';
import type { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({ installation }: { installation: ReturnType<typeof usePWAInstall> }) {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = installation;
  const guide = useRef<HTMLDialogElement>(null);

  if (isInstalled) return null;

  async function showInstall() {
    if (isInstallable) {
      try {
        await install();
        return;
      } catch {
        // The browser may have already consumed the installation prompt.
      }
    }
    guide.current?.showModal();
  }

  return <>
    <button type="button" onClick={showInstall}
      className="phyzix-action inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-sky-600 px-2.5 text-sm font-semibold text-sky-300 focus-visible:outline-sky-400">
      <Download className="size-4 shrink-0" aria-hidden="true" />
      Установить
    </button>
    <dialog ref={guide} aria-labelledby="phyzix-install-title"
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-5 text-slate-200 shadow-xl backdrop:bg-black/60">
      <h2 id="phyzix-install-title" className="text-xl font-bold text-white">Установить PHYZIX</h2>
      <p className="my-4 text-base leading-relaxed">
        {isIOS ? 'Открой PHYZIX в Safari. Нажми «Поделиться» → «На экран Домой». Если появится переключатель «Открыть как веб-приложение», включи его и нажми «Добавить».'
          : isAndroid ? 'Открой PHYZIX в Chrome и выбери «Установить приложение» в меню браузера. Иногда этот пункт называется «Добавить на главный экран».'
          : 'Открой PHYZIX в Chrome или Edge. Нажми значок установки возле адреса сайта или найди команду установки приложения в меню браузера.'}
      </p>
      <form method="dialog">
        <button className="phyzix-action min-h-10 rounded-xl bg-sky-600 px-4 font-semibold text-white">Понятно</button>
      </form>
    </dialog>
  </>;
}
