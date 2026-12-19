import { useState } from 'react';
import { RefreshCw } from 'lucide-react';

type AndroidUpdate = {
  installUpdate(): Promise<{ status: 'current' | 'installer'; version: string }>;
};

export default function AndroidUpdateButton() {
  const update = (window as Window & { Capacitor?: { Plugins?: { PhyzixUpdate?: AndroidUpdate } } })
    .Capacitor?.Plugins?.PhyzixUpdate;
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  if (!update) return null;

  async function installUpdate(plugin: AndroidUpdate) {
    setBusy(true);
    setMessage('Проверяем обновление. Если оно доступно, приложение скачает его.');
    try {
      const result = await plugin.installUpdate();
      setMessage(result.status === 'current' ? `Установлена актуальная версия ${result.version}.`
        : `Подтверди установку версии ${result.version} в окне Android.`);
    } catch (error) {
      const detail = (error as { message?: string } | null)?.message;
      setMessage(detail || 'Не удалось обновить приложение. Попробуй ещё раз.');
    } finally {
      setBusy(false);
    }
  }

  return <div className="space-y-2 border-t border-slate-800 pt-3">
    <button type="button" className="flex items-center gap-2 text-left font-semibold text-sky-300 hover:underline disabled:opacity-50"
      disabled={busy} onClick={() => { void installUpdate(update); }}>
      <RefreshCw className="size-5" aria-hidden="true" />Обновить приложение
    </button>
    {message && <p role="status" className="text-sm text-slate-300">{message}</p>}
  </div>;
}
