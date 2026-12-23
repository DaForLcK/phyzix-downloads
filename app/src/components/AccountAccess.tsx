import { useEffect, useState, type FormEvent } from 'react';
import { acceptRecovery, confirmPhoneLink, finishAccountSession, normalizedRecoveryPhone, requestPhoneLink, sendAccountCode,
  setAccountPassword, signInWithPassword, smsAvailable, validAccountPassword, verifyAccountCode, type EmailConfig } from '../utils/accountAuth';
import { inputStyle, primary, secondary } from './LearningActivities';

const card = 'w-full space-y-3 rounded-xl border border-slate-700 bg-slate-950 p-4 sm:max-w-sm';
const messageFor = (reason: unknown) => reason instanceof Error && reason.name !== 'TypeError'
  ? reason.message : 'Проверь подключение и попробуй ещё раз.';
type BaseProps = { config: EmailConfig; close: () => void };

export function NewPasswordFields({ value, confirmation, onChange, onConfirm, locked = false }: {
  value: string; confirmation: string; onChange: (value: string) => void; onConfirm: (value: string) => void; locked?: boolean;
}) {
  return <>
    <label className="block space-y-1">
      <span className="block font-semibold">Новый пароль</span>
      <input className={inputStyle} type="password" autoComplete="new-password" value={value}
        minLength={10} maxLength={72} required readOnly={locked} onChange={event => onChange(event.target.value)} />
      <small className="block text-slate-400">Минимум 10 символов.</small>
    </label>
    <label className="block space-y-1">
      <span className="block font-semibold">Повтори пароль</span>
      <input className={inputStyle} type="password" autoComplete="new-password" value={confirmation}
        minLength={10} maxLength={72} required readOnly={locked} onChange={event => onConfirm(event.target.value)} />
    </label>
  </>;
}

function CodeInput({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  return <label className="block space-y-1"><span className="block font-semibold">{label}</span>
    <input className={inputStyle} type="text" inputMode="numeric" autoComplete="one-time-code" value={value}
      required maxLength={10} pattern="[0-9]{6,10}" onChange={event => onChange(event.target.value.replace(/\D/g, ''))} />
  </label>;
}

function useSms(config: EmailConfig, needed = true) {
  const [available, setAvailable] = useState<boolean>();
  useEffect(() => {
    if (!needed) return;
    let active = true;
    smsAvailable(config).then(value => { if (active) setAvailable(value); })
      .catch(() => { if (active) setAvailable(false); });
    return () => { active = false; };
  }, [config.url, config.key, needed]);
  return available;
}

function useCodeCooldown() {
  const [until, setUntil] = useState(0);
  useEffect(() => {
    if (!until) return;
    const timeout = window.setTimeout(() => setUntil(0), Math.max(0, until - Date.now()));
    return () => window.clearTimeout(timeout);
  }, [until]);
  return { waiting: until > Date.now(), sent: () => setUntil(Date.now() + 60_000) };
}

export function PasswordLoginForm({ config, close, recover, emailCode }: BaseProps & {
  recover: (email: string) => void; emailCode: () => void;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      const session = await signInWithPassword(config, email.trim(), password);
      await finishAccountSession(session);
      location.reload();
    } catch (reason) { setError(messageFor(reason)); }
    finally { setBusy(false); }
  }

  return <form className={card} onSubmit={submit}>
    <h2 className="font-bold text-white">Вход по паролю</h2>
    <label className="block space-y-1"><span className="block font-semibold">Электронная почта</span>
      <input className={inputStyle} type="email" autoComplete="username" required maxLength={254}
        value={email} onChange={event => setEmail(event.target.value)} />
    </label>
    <label className="block space-y-1"><span className="block font-semibold">Пароль</span>
      <input className={inputStyle} type="password" autoComplete="current-password" required
        value={password} onChange={event => setPassword(event.target.value)} />
    </label>
    {error && <p role="alert" className="text-sm">{error}</p>}
    <div className="flex flex-wrap gap-2">
      <button className={primary} type="submit" disabled={busy}>{busy ? 'Входим…' : 'Войти'}</button>
      <button className={secondary} type="button" disabled={busy} onClick={() => recover(email)}>Забыли пароль?</button>
      <button className={secondary} type="button" disabled={busy} onClick={emailCode}>Войти по коду из письма</button>
      <button className={secondary} type="button" disabled={busy} onClick={close}>Закрыть</button>
    </div>
  </form>;
}

export function PasswordRecoveryForm({ config, close, initialEmail, loggedIn }: BaseProps & {
  initialEmail: string; loggedIn: boolean;
}) {
  const sms = useSms(config, !loggedIn);
  const cooldown = useCodeCooldown();
  const [channel, setChannel] = useState<'email' | 'sms'>('email');
  const [address, setAddress] = useState(initialEmail);
  const [destination, setDestination] = useState<{ email: string } | { phone: string }>();
  const [token, setToken] = useState<string>();
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function perform(action: () => Promise<void>) {
    if (busy) return;
    setError('');
    setBusy(true);
    try { await action(); }
    catch (reason) { setError(messageFor(reason)); }
    finally { setBusy(false); }
  }

  async function request(target: { email: string } | { phone: string }) {
    setNotice('');
    await sendAccountCode(config, target);
    setDestination(target);
    setCode('');
    cooldown.sent();
    setNotice('email' in target
      ? `Код отправлен на ${target.email}. Проверь почту и «Спам».`
      : `Код отправлен на ${target.phone}. Проверь SMS.`);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void perform(async () => {
      if (!destination) {
        const phone = channel === 'sms' ? normalizedRecoveryPhone(address) : undefined;
        if (channel === 'sms' && (!sms || !phone)) throw new Error('Введи номер с кодом страны, начиная с «+».');
        await request(phone ? { phone } : { email: address.trim() });
      } else if (!token) {
        const confirmed = await verifyAccountCode(config, destination, code, 'phone' in destination ? 'sms' : 'email');
        setToken(await acceptRecovery(config, confirmed, destination));
      } else {
        if (password !== confirmation) throw new Error('Пароли не совпадают.');
        if (!saved) {
          await setAccountPassword(config, token, password);
          setSaved(true);
        }
        await finishAccountSession(token, { resetSessions: true });
        location.reload();
      }
    });
  }

  return <form className={card} onSubmit={submit}>
    <h2 className="font-bold text-white">{loggedIn ? 'Установить или изменить пароль' : 'Восстановление пароля'}</h2>
    {notice && <p role="status" aria-live="polite"
      className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">{notice}</p>}
    {!destination && <>
      {!loggedIn && sms && <div className="flex flex-wrap gap-2" role="group" aria-label="Способ восстановления">
        {(['email', 'sms'] as const).map(item => <button key={item} type="button" aria-pressed={channel === item}
          className={channel === item ? primary : secondary} disabled={busy}
          onClick={() => { setChannel(item); setAddress(item === 'email' ? initialEmail : ''); setError(''); setNotice(''); }}>
          {item === 'email' ? 'По почте' : 'По SMS'}
        </button>)}
      </div>}
      {!loggedIn && sms === false && <p className="text-sm text-slate-400">SMS пока недоступно. Запроси код по почте.</p>}
      <label className="block space-y-1"><span className="block font-semibold">{channel === 'email' ? 'Электронная почта' : 'Номер телефона'}</span>
        <input className={inputStyle} type={channel === 'email' ? 'email' : 'tel'} autoComplete={channel === 'email' ? 'email' : 'tel'}
          value={address} required readOnly={loggedIn} maxLength={channel === 'email' ? 254 : 25}
          onChange={event => setAddress(event.target.value)} />
      </label>
      {channel === 'sms' && <p className="text-sm text-slate-400">Используй номер, который уже подтвердил в профиле.</p>}
    </>}
    {destination && !token && <>
      <p className="text-sm text-slate-400">Введи код, чтобы продолжить.</p>
      <CodeInput value={code} onChange={setCode} label={'email' in destination ? 'Код из письма' : 'Код из SMS'} />
    </>}
    {token && <NewPasswordFields value={password} confirmation={confirmation} onChange={setPassword} onConfirm={setConfirmation} locked={saved} />}
    {error && <p role="alert" className="text-sm">{error}</p>}
    <div className="flex flex-wrap gap-2">
      <button className={primary} type="submit" disabled={busy}>
        {busy ? (destination ? 'Подожди…' : 'Отправляем код…') : token ? 'Сохранить пароль' : destination ? 'Подтвердить код' : 'Получить код'}
      </button>
      {destination && !token && <button className={secondary} type="button" disabled={busy || cooldown.waiting}
        onClick={() => { void perform(() => request(destination)); }}>Отправить ещё раз</button>}
      <button className={secondary} type="button" disabled={busy} onClick={close}>Закрыть</button>
    </div>
  </form>;
}

export function RecoveryPhoneForm({ config, close, email }: BaseProps & { email: string }) {
  const sms = useSms(config);
  const [stage, setStage] = useState<'email' | 'emailCode' | 'phone' | 'phoneCode' | 'saved'>('email');
  const [token, setToken] = useState('');
  const [phone, setPhone] = useState('');
  const [number, setNumber] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || !sms || stage === 'saved') return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (stage === 'email') {
        await sendAccountCode(config, { email });
        setStage('emailCode');
        setNotice(`Код отправлен на ${email}. Проверь почту и «Спам».`);
      } else if (stage === 'emailCode') {
        const confirmed = await verifyAccountCode(config, { email }, code, 'email');
        setToken(await acceptRecovery(config, confirmed, { email }));
        setCode('');
        setStage('phone');
      } else if (stage === 'phone') {
        const normalized = normalizedRecoveryPhone(phone);
        if (!normalized) throw new Error('Введи номер с кодом страны, начиная с «+».');
        await requestPhoneLink(config, token, normalized);
        setNumber(normalized);
        setCode('');
        setStage('phoneCode');
        setNotice(`SMS с кодом отправлено на ${normalized}.`);
      } else {
        await confirmPhoneLink(config, token, number, code);
        setStage('saved');
        setNotice(`Номер ${number} подтверждён.`);
      }
    } catch (reason) { setError(messageFor(reason)); }
    finally { setBusy(false); }
  }

  return <form className={card} onSubmit={submit}>
    <h2 className="font-bold text-white">Номер для восстановления</h2>
    {notice && <p role="status" aria-live="polite"
      className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">{notice}</p>}
    {sms === undefined && <p role="status">Проверяем доступность SMS…</p>}
    {sms === false && <p className="text-sm text-slate-400">SMS пока недоступно. Пароль можно восстановить по почте.</p>}
    {sms && stage === 'email' && <p className="text-sm text-slate-400">Сначала подтверди почту, затем введи код из SMS на новый номер.</p>}
    {sms && stage === 'emailCode' && <CodeInput value={code} onChange={setCode} label="Код из письма" />}
    {sms && stage === 'phone' && <label className="block space-y-1"><span className="block font-semibold">Номер телефона</span>
      <input className={inputStyle} type="tel" autoComplete="tel" value={phone} required maxLength={25}
        onChange={event => setPhone(event.target.value)} />
    </label>}
    {sms && stage === 'phoneCode' && <CodeInput value={code} onChange={setCode} label="Код из SMS" />}
    {stage === 'saved' && <p role="status">Номер подтверждён. Теперь на него можно получить код для восстановления пароля.</p>}
    {error && <p role="alert" className="text-sm">{error}</p>}
    <div className="flex flex-wrap gap-2">
      {sms && stage !== 'saved' && <button className={primary} type="submit" disabled={busy}>
        {busy ? (stage === 'email' || stage === 'phone' ? 'Отправляем…' : 'Подожди…') : stage === 'email' ? 'Получить код по почте' : stage === 'phone' ? 'Получить SMS' : 'Подтвердить код'}
      </button>}
      {stage === 'phoneCode' && <button className={secondary} type="button" disabled={busy}
        onClick={() => { setCode(''); setError(''); setStage('phone'); }}>Сменить номер</button>}
      <button className={secondary} type="button" disabled={busy} onClick={close}>Закрыть</button>
    </div>
  </form>;
}
