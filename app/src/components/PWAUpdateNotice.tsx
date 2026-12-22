import { useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { appBase } from '../utils/pageAddress';

const checkInterval = 30 * 60 * 1000;

export function PWAUpdateNotice() {
  const registration = useRef<ServiceWorkerRegistration | null>(null);
  const applying = useRef(false);
  const restartTimer = useRef<number | undefined>(undefined);
  const [available, setAvailable] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [status, setStatus] = useState<'idle' | 'applying' | 'failed'>('idle');

  useEffect(() => {
    if (!import.meta.env.PROD || import.meta.env.MODE === 'native' || !('serviceWorker' in navigator)) return;
    const workers = navigator.serviceWorker;
    const events = new AbortController();
    const { signal } = events;
    let controller = workers.controller;

    workers.addEventListener('controllerchange', () => {
      if (applying.current) {
        window.location.reload();
      } else if (controller && workers.controller !== controller) {
        setAvailable(true);
      }
      controller = workers.controller;
    }, { signal });

    const check = () => {
      const current = registration.current;
      if (current && !current.installing && navigator.onLine && document.visibilityState === 'visible') {
        void current.update().catch(() => undefined);
      }
    };

    void workers.register(appBase + 'sw.js', { updateViaCache: 'none' }).then(current => {
      if (signal.aborted) return;
      registration.current = current;

      const showWaiting = () => {
        if (current.waiting && (current.active || workers.controller)) {
          setDismissed(false);
          setAvailable(true);
        }
      };
      const watchInstall = () => current.installing?.addEventListener('statechange', showWaiting, { signal });
      current.addEventListener('updatefound', watchInstall, { signal });
      watchInstall();
      showWaiting();
    }).catch(() => undefined);

    document.addEventListener('visibilitychange', check, { signal });
    window.addEventListener('online', check, { signal });
    const interval = window.setInterval(check, checkInterval);
    return () => {
      events.abort();
      window.clearInterval(interval);
      window.clearTimeout(restartTimer.current);
    };
  }, []);

  function applyUpdate() {
    const waiting = registration.current?.waiting;
    if (!waiting) {
      window.location.reload();
      return;
    }

    setStatus('applying');
    applying.current = true;
    const fail = () => {
      applying.current = false;
      setStatus('failed');
    };
    try {
      waiting.postMessage({ type: 'SKIP_WAITING' });
      restartTimer.current = window.setTimeout(fail, 10000);
    } catch {
      fail();
    }
  }

  if (!available || dismissed) return null;

  return <aside aria-label="Обновление PHYZIX"
    className="phyzix-panel-enter fixed inset-x-4 bottom-4 z-40 ml-auto max-w-sm space-y-3 rounded-2xl border border-sky-500/40 bg-slate-900 p-4 text-slate-100 shadow-xl">
    <p role="status" className="text-sm font-semibold">
      {status === 'failed' ? 'Не удалось применить обновление. Попробуй ещё раз.'
        : status === 'applying' ? 'Применяем обновление…' : 'Новая версия PHYZIX готова'}
    </p>
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={applyUpdate} disabled={status === 'applying'}
        className="phyzix-action inline-flex min-h-10 items-center gap-2 rounded-xl bg-sky-600 px-3 text-sm font-semibold text-white disabled:opacity-50">
        <RefreshCw className="size-4" aria-hidden="true" />Обновить
      </button>
      <button type="button" onClick={() => setDismissed(true)} disabled={status === 'applying'}
        className="phyzix-action min-h-10 rounded-xl border border-slate-700 px-3 text-sm text-slate-300 disabled:opacity-50">
        Позже
      </button>
    </div>
  </aside>;
}
