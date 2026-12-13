import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { CircleUserRound, GraduationCap } from 'lucide-react';
import AndroidUpdateButton from './AndroidUpdateButton';
import { isAccountIdentity, isTemporaryAccountFailure, readAccountJson, type AccountIdentity } from '../utils/accountRequest';
const LearningAccount = lazy(() => import('./LearningAccount'));

export default function AccountProfile({ openProgram }: { openProgram: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [identity, setIdentity] = useState<AccountIdentity | null>(null);
  const [error, setError] = useState<'temporary' | 'other'>();
  const [retry, setRetry] = useState(0);
  const [online, setOnline] = useState(() => navigator.onLine);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const dismissOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !panel.current?.contains(event.target)) setOpen(false);
    };
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('keydown', dismissOnEscape);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('keydown', dismissOnEscape);
    };
  }, [open]);

  useEffect(() => {
    if (!open || !online) return;
    const controller = new AbortController();
    setError(undefined);
    readAccountJson('/api/account', controller.signal, isAccountIdentity)
      .then(value => { if (!controller.signal.aborted) setIdentity(value); })
      .catch(reason => {
        if (!controller.signal.aborted) setError(isTemporaryAccountFailure(reason) ? 'temporary' : 'other');
      });
    return () => controller.abort();
  }, [open, online, retry]);

  useEffect(() => {
    // Some WebViews keep reporting online while their connection has dropped.
    if (!open || !online || error !== 'temporary') return;
    const retry = window.setTimeout(() => setRetry(value => value + 1), 8000);
    return () => window.clearTimeout(retry);
  }, [open, online, error]);

  return <div ref={panel} className="relative col-start-2 row-start-1 justify-self-end md:col-start-3">
    <button ref={trigger} type="button" aria-expanded={open} aria-controls={open ? 'phyzix-profile' : undefined}
      aria-label="Профиль" title="Профиль"
      className={'grid size-10 shrink-0 place-items-center rounded-xl border focus-visible:outline-2 focus-visible:outline-sky-400 ' +
        (open ? 'border-sky-500 bg-sky-500/10 text-sky-300' : 'border-slate-700 bg-slate-900 text-slate-300 hover:text-sky-300')}
      onClick={() => {
        if (!open) { setIdentity(null); setError(undefined); }
        setOpen(!open);
      }}>
      <CircleUserRound className="size-5" aria-hidden="true" />
    </button>
    {open && <section id="phyzix-profile" aria-labelledby="phyzix-profile-title"
      className="absolute right-0 top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-5rem)] space-y-3 overflow-y-auto overscroll-contain rounded-2xl border border-slate-700 bg-slate-900 p-4 shadow-xl">
      <div>
        <h2 id="phyzix-profile-title" className="text-lg font-bold text-white">Профиль</h2>
        {identity && <p className="mt-1 break-all text-sm text-slate-300">{identity.account ?? 'Гость'}</p>}
      </div>
      {identity && <p className="text-sm text-slate-400">
        {identity.account
          ? 'Учебная программа и каталог идей доступны на других устройствах после входа. Избранное, история помощника и прогресс задачника хранятся в этом браузере.'
          : 'Гостевая программа, избранное, история помощника и прогресс задачника сохраняются в этом браузере. После входа гостевую программу можно перенести в аккаунт.'}
      </p>}
      {!online ? <p role="status" className="text-sm text-slate-300">Нет подключения. Профиль загрузится, когда связь восстановится.</p>
      : error ? <div>
        <p role="alert" className="text-sm text-slate-300">{error === 'temporary' ? 'Связь с сервером профиля прервалась. Скоро попробуем снова.' : 'Не удалось загрузить профиль. Попробуй ещё раз.'}</p>
        <button type="button" className="mt-1 font-semibold text-sky-300 underline" onClick={() => {
          setError(undefined);
          setRetry(value => value + 1);
        }}>Повторить</button>
      </div> : identity
        ? <Suspense fallback={<p role="status" className="text-sm text-slate-400">Загружаем действия…</p>}>
            <LearningAccount account={identity.account} login={identity.login} returnTo={'/' + location.search} />
          </Suspense>
        : <p role="status" className="text-sm text-slate-400">Загружаем профиль…</p>}
      <AndroidUpdateButton />
      <button type="button" className="flex w-full items-center gap-2 border-t border-slate-800 pt-3 text-left font-semibold text-sky-300 hover:underline"
        onClick={() => { setOpen(false); openProgram(); }}>
        <GraduationCap className="size-5" aria-hidden="true" />Моя учебная программа
      </button>
    </section>}
  </div>;
}

