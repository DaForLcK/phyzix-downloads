import { useEffect, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';

type DesktopStatus = {
  status: 'idle' | 'checking' | 'available' | 'current' | 'downloading' | 'installing' | 'error';
  version?: string;
  percent?: number;
  message?: string;
  manual?: boolean;
};

type DesktopBridge = {
  updateStatus(): Promise<DesktopStatus>;
  installUpdate(): Promise<DesktopStatus>;
  onUpdateStatus(callback: (status: DesktopStatus) => void): () => void;
};

type AndroidUpdate = {
  checkUpdate?(): Promise<{ available: boolean; version: string; currentVersion?: string }>;
  installUpdate(): Promise<{ status: 'current' | 'installer'; version: string }>;
};

type Notice = {
  state: 'available' | 'downloading' | 'installing' | 'error';
  version?: string;
  percent?: number;
  message?: string;
  manual?: boolean;
};

function fromDesktopStatus(status: DesktopStatus): Notice | undefined {
  if (status.status === 'available') return { state: 'available', version: status.version, manual: status.manual };
  if (status.status === 'downloading') return { state: 'downloading', version: status.version, percent: status.percent ?? 0, manual: status.manual };
  if (status.status === 'installing') return { state: 'installing', version: status.version, manual: status.manual };
  if (status.status === 'error') return { state: 'error', version: status.version, message: status.message, manual: status.manual };
  return undefined;
}

export function AppUpdateNotice() {
  const [desktop] = useState<DesktopBridge | undefined>(() => (window as Window & { phyzixDesktop?: DesktopBridge }).phyzixDesktop);
  const [android] = useState<AndroidUpdate | undefined>(() => {
    const plugin = (window as Window & { Capacitor?: { Plugins?: { PhyzixUpdate?: AndroidUpdate } } }).Capacitor?.Plugins?.PhyzixUpdate;
    return plugin?.checkUpdate ? plugin : undefined;
  });
  const [notice, setNotice] = useState<Notice>();
  const [dismissedVersion, setDismissedVersion] = useState<string>();

  useEffect(() => {
    if (!desktop) return;
    let active = true;
    const apply = (status: DesktopStatus) => {
      if (!active) return;
      const next = fromDesktopStatus(status);
      if (next) setNotice(previous => next.state === 'error' && !previous ? previous : next);
    };
    const unsubscribe = desktop.onUpdateStatus(apply);
    void desktop.updateStatus().then(apply).catch(() => undefined);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [desktop]);

  useEffect(() => {
    if (!android?.checkUpdate) return;
    let active = true;
    void android.checkUpdate().then(result => {
      if (active && result.available) setNotice({ state: 'available', version: result.version });
    }).catch(() => undefined);
    return () => { active = false; };
  }, [android]);

  if (!notice) return null;
  if (notice.state === 'available' && dismissedVersion === (notice.version ?? '')) return null;

  const busy = notice.state === 'downloading' || notice.state === 'installing';
  const title = notice.state === 'downloading'
    ? `Скачиваем обновление${notice.percent != null ? ` — ${notice.percent}%` : '…'}`
    : notice.state === 'installing'
      ? `Устанавливаем обновление${notice.version ? ' ' + notice.version : ''}…`
      : notice.state === 'error'
        ? (notice.message || 'Не удалось обновить приложение.')
        : `Доступно обновление PHYZIX${notice.version ? ' ' + notice.version : ''}`;

  async function install() {
    if (!notice || busy) return;
    if (desktop) {
      const previous = notice;
      setNotice({ ...previous, state: 'downloading', percent: previous.percent ?? 0 });
      try {
        const result = await desktop.installUpdate();
        if (previous.manual) {
          setDismissedVersion(previous.version ?? '');
          setNotice(undefined);
          return;
        }
        const next = fromDesktopStatus(result);
        if (next) setNotice(next);
        else if (result.status === 'current') setNotice(undefined);
      } catch {
        setNotice({ ...previous, state: 'error', message: 'Не удалось запустить обновление. Попробуй ещё раз.' });
      }
      return;
    }
    if (android) {
      const previous = notice;
      setNotice({ ...previous, state: 'downloading', percent: 0 });
      try {
        const result = await android.installUpdate();
        if (result.status === 'installer') setNotice({ state: 'installing', version: result.version });
        else setNotice(undefined);
      } catch (error) {
        setNotice({
          ...previous,
          state: 'error',
          message: (error as { message?: string } | null)?.message || 'Не удалось скачать обновление. Попробуй ещё раз.',
        });
      }
    }
  }

  const actionLabel = notice.manual ? 'Скачать' : 'Обновить';
  const Icon = notice.manual ? Download : RefreshCw;

  return <aside aria-label="Обновление PHYZIX"
    className="phyzix-panel-enter fixed inset-x-4 bottom-4 z-40 ml-auto max-w-sm space-y-3 rounded-2xl border border-sky-500/40 bg-slate-900 p-4 text-slate-100 shadow-xl">
    <p role="status" className="text-sm font-semibold">{title}</p>
    {notice.state === 'available' && <p className="text-xs text-slate-400">
      {notice.manual ? 'Открой страницу загрузки и установи новую версию.' : 'Новая версия уже готова к установке.'}
    </p>}
    {notice.state === 'downloading' && notice.percent != null && <div className="h-1.5 overflow-hidden rounded-full bg-slate-800" aria-hidden="true">
      <div className="h-full rounded-full bg-sky-400 transition-[width]" style={{ width: `${Math.max(2, notice.percent)}%` }} />
    </div>}
    <div className="flex flex-wrap gap-2">
      {notice.state !== 'error' && <button type="button" onClick={() => { void install(); }} disabled={busy}
        className="phyzix-action inline-flex min-h-10 items-center gap-2 rounded-xl bg-sky-600 px-3 text-sm font-semibold text-white disabled:opacity-50">
        <Icon className={'size-4' + (busy && !notice.manual ? ' animate-spin' : '')} aria-hidden="true" />
        {notice.state === 'downloading' ? 'Скачиваем…' : notice.state === 'installing' ? 'Устанавливаем…' : actionLabel}
      </button>}
      {notice.state === 'available' && <button type="button" onClick={() => setDismissedVersion(notice.version ?? '')}
        className="phyzix-action min-h-10 rounded-xl border border-slate-700 px-3 text-sm text-slate-300">
        Позже
      </button>}
      {notice.state === 'error' && <button type="button" onClick={() => setNotice(undefined)}
        className="phyzix-action min-h-10 rounded-xl border border-slate-700 px-3 text-sm text-slate-300">
        Закрыть
      </button>}
    </div>
  </aside>;
}
