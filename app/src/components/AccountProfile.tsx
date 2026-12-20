import { lazy, Suspense, useEffect, useRef } from 'react';
import { CircleUserRound, GraduationCap } from 'lucide-react';
import AndroidUpdateButton from './AndroidUpdateButton';
import { useAccount } from './AccountContext';
const LearningAccount = lazy(() => import('./LearningAccount'));

export default function AccountProfile({ openProgram }: { openProgram: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const { identity, loaded, error, online, open, setOpen, reload } = useAccount();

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
  }, [open, setOpen]);

  const triggerLabel = identity?.account ? 'Аккаунт' : identity ? 'Войти' : 'Аккаунт';
  return <div ref={panel} className="relative col-start-2 row-start-1 justify-self-end md:col-start-3">
    <button ref={trigger} type="button" aria-expanded={open} aria-controls={open ? 'phyzix-profile' : undefined}
      aria-label="Аккаунт" title="Аккаунт"
      className={'inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border px-2.5 font-semibold focus-visible:outline-2 focus-visible:outline-sky-400 ' +
        (open ? 'border-sky-500 bg-sky-500/10 text-sky-300' : 'border-slate-700 bg-slate-900 text-slate-300 hover:text-sky-300')}
      onClick={() => setOpen(!open)}>
      <CircleUserRound className="size-5" aria-hidden="true" />
      <span className="text-sm">{triggerLabel}</span>
    </button>
    {open && <section id="phyzix-profile" aria-labelledby="phyzix-profile-title"
      className="absolute right-0 top-full z-50 mt-2 max-h-[calc(100dvh-5rem)] w-80 max-w-[calc(100vw-2rem)] space-y-3 overflow-y-auto overscroll-contain rounded-2xl border border-slate-700 bg-slate-900 p-4 shadow-xl">
      <div>
        <h2 id="phyzix-profile-title" className="text-lg font-bold text-white">Ваш аккаунт</h2>
        {loaded && identity && (identity.account
          ? <p className="mt-1 break-all text-sm text-slate-300">Вы вошли как <span className="font-semibold text-white">{identity.account}</span></p>
          : <p className="mt-1 text-sm text-slate-300">Гостевой режим</p>)}
      </div>
      {identity && <p className="text-sm text-slate-400">
        {identity.account
          ? 'Учебная программа и каталог идей доступны на других устройствах после входа. Избранное, история помощника и прогресс задачника хранятся в этом браузере.'
          : 'Гостевая программа, избранное, история помощника и прогресс задачника сохраняются в этом браузере. После входа гостевую программу можно перенести в аккаунт.'}
      </p>}
      {!online ? <p role="status" className="text-sm text-slate-300">Нет подключения. Профиль загрузится, когда связь восстановится.</p>
      : error ? <div>
        <p role="alert" className="text-sm text-slate-300">{error === 'temporary' ? 'Связь с сервером профиля прервалась. Скоро попробуем снова.' : 'Не удалось загрузить профиль. Попробуй ещё раз.'}</p>
        <button type="button" className="mt-1 font-semibold text-sky-300 underline" onClick={reload}>Повторить</button>
      </div> : loaded && identity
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
