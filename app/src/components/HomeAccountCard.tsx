import { CircleUserRound, LogIn } from 'lucide-react';
import { useAccount } from './AccountContext';

export default function HomeAccountCard() {
  const { identity, loaded, error, online, setOpen } = useAccount();
  const loading = online && !loaded && !error;
  const signedIn = !!identity?.account;
  const guest = online && !error && loaded && !!identity && !identity.account;
  const actionStyle = signedIn || error || !online
    ? 'border border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800'
    : 'bg-sky-600 text-white hover:bg-sky-500';

  return <section aria-labelledby="home-account-title" className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-slate-700 bg-slate-950 text-sky-300">
          <CircleUserRound className="size-6" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 id="home-account-title" className="text-base font-bold text-white sm:text-lg">Ваш аккаунт</h2>
          {!online ? <p role="status" className="mt-1 text-sm text-slate-300">Нет подключения. Аккаунт проверится, когда появится интернет.</p>
          : error ? <p role="alert" className="mt-1 text-sm text-slate-300">{error === 'temporary' ? 'Связь с сервером аккаунта прервалась.' : 'Не удалось проверить вход в аккаунт.'} Открой профиль, чтобы повторить попытку.</p>
          : loading ? <p role="status" className="mt-1 text-sm text-slate-400">Проверяем аккаунт…</p>
          : signedIn ? <>
            <p className="mt-1 break-all text-sm font-semibold text-sky-300 sm:text-base">{identity!.account}</p>
            <p className="mt-1 text-sm text-slate-400">Вы вошли в свой аккаунт. Учебная программа и имя в соревнованиях сохраняются за ним.</p>
          </> : <>
            <p className="mt-1 text-sm font-semibold text-white sm:text-base">Вы занимаетесь как гость</p>
            <p className="mt-1 text-sm text-slate-400">Войдите или зарегистрируйтесь, чтобы сохранить учебную программу в своём аккаунте и участвовать в соревнованиях.</p>
          </>}
        </div>
      </div>
      <button type="button" onClick={() => setOpen(true)}
        className={'phyzix-action inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold focus-visible:outline-sky-400 ' + actionStyle}>
        {guest ? <LogIn className="size-4" aria-hidden="true" /> : <CircleUserRound className="size-4" aria-hidden="true" />}
        {guest ? 'Войти в аккаунт' : 'Открыть профиль'}
      </button>
    </div>
  </section>;
}
