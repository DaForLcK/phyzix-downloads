import { useEffect, useState, type FormEvent } from 'react';
import { inputStyle, primary, secondary } from './LearningActivities';
import { isPublicProfile, readAccountJson } from '../utils/accountRequest';
import { readUsername } from '../utils/username';
import UsernameForm, { UsernameInput } from './UsernameForm';
import { finishAccountSession, isEmailConfig, isExpiredAccountCode, sendAccountCode, setAccountPassword, validAccountPassword,
  verifyAccountCode, type EmailConfig } from '../utils/accountAuth';
import { NewPasswordFields, PasswordLoginForm, PasswordRecoveryForm, RecoveryPhoneForm } from './AccountAccess';

type AccountMode = 'login' | 'register' | 'emailCode' | 'recover' | 'password' | 'recoveryPhone';

function EmailForm({ config, mode, close }: { config: EmailConfig; mode: 'register' | 'emailCode'; close: () => void }) {
  const registering = mode === 'register';
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [email, setEmail] = useState('');
  const [destination, setDestination] = useState('');
  const [code, setCode] = useState('');
  const [pendingToken, setPendingToken] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [cooldown, setCooldown] = useState(false);

  useEffect(() => {
    if (!cooldown) return;
    const timer = window.setTimeout(() => setCooldown(false), 60000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function sendCode(address: string) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await sendAccountCode(config, { email: address }, registering);
      const repeated = destination === address;
      setDestination(address);
      setCode('');
      setCooldown(true);
      setNotice(`${repeated ? 'Код отправлен повторно' : 'Код отправлен'} на ${address}. Проверь почту и «Спам».`);
    } catch (reason) {
      setError(reason instanceof Error && reason.name === 'Error' ? reason.message : 'Не удалось отправить код. Попробуй снова.');
    } finally { setBusy(false); }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError('');
    if (registering) {
      if (!username.trim()) {
        setError('Введи имя пользователя.');
        return;
      }
      if (!readUsername(username)) {
        setError('Выбери другое имя и проверь допустимые символы.');
        return;
      }
      if (!passwordSaved && !validAccountPassword(password)) {
        setError('Пароль должен содержать минимум 10 символов и помещаться в 72 байта.');
        return;
      }
      if (!passwordSaved && password !== confirmation) {
        setError('Пароли не совпадают.');
        return;
      }
    }
    if (!destination) {
      setNotice('');
      const address = email.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
        setError('Введи корректный адрес электронной почты.');
        return;
      }
      await sendCode(address);
      return;
    }
    if (!pendingToken && !/^\d{6,10}$/.test(code)) {
      setError('Введи код из письма — только цифры.');
      return;
    }
    setBusy(true);
    try {
      const confirmed = pendingToken ?? await verifyAccountCode(config, { email: destination }, code, 'email');
      setPendingToken(confirmed);
      if (registering && !passwordSaved) {
        await setAccountPassword(config, confirmed, password);
        setPasswordSaved(true);
      }
      await finishAccountSession(confirmed, registering ? { username } : undefined);
      window.location.reload();
    } catch (reason) {
      if (isExpiredAccountCode(reason)) {
        setPendingToken(undefined);
        setCode('');
      }
      setError(reason instanceof Error && reason.name !== 'TypeError' ? reason.message : 'Проверь соединение и попробуй ещё раз.');
    } finally { setBusy(false); }
  }

  return <form noValidate onSubmit={submit} className="w-full space-y-3 rounded-xl border border-slate-700 bg-slate-950 p-4 sm:max-w-sm">
    <h2 className="font-bold text-white">{registering ? 'Регистрация' : 'Вход по почте'}</h2>
    {notice && <p role="status" aria-live="polite"
      className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">{notice}</p>}
    {registering && !destination && <UsernameInput value={username} onChange={setUsername} />}
    {registering && !destination && !passwordSaved && <NewPasswordFields value={password} confirmation={confirmation}
      onChange={setPassword} onConfirm={setConfirmation} />}
    {!destination ? <label className="block space-y-2"><span className="block font-semibold text-slate-200">Электронная почта</span>
      <input type="email" autoComplete="email" maxLength={254} required className={inputStyle}
        value={email} onChange={event => setEmail(event.target.value)} />
    </label> : <>
      <p className="text-sm text-slate-400">Введи код из письма, чтобы продолжить.</p>
      <label className="block space-y-2"><span className="block font-semibold text-slate-200">Код из письма</span>
        <input key={destination} type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,10}"
          className={inputStyle} value={code} required maxLength={10} readOnly={!!pendingToken}
          onChange={event => setCode(event.target.value.replace(/\D/g, ''))} />
      </label>
      {registering && <UsernameInput value={username} onChange={setUsername} />}
      {registering && !passwordSaved && <NewPasswordFields value={password} confirmation={confirmation}
        onChange={setPassword} onConfirm={setConfirmation} />}
    </>}
    {error && <p role="alert" className="text-sm text-slate-200">{error}</p>}
    <div className="flex flex-wrap gap-2">
      <button type="submit" className={primary} disabled={busy}>
        {busy ? (destination ? 'Подожди…' : 'Отправляем код…') : destination ? (registering ? 'Создать аккаунт' : 'Войти') : 'Получить код'}
      </button>
      {destination && !pendingToken && <button type="button" className={secondary} disabled={busy || cooldown}
        onClick={() => { void sendCode(destination); }}>Отправить ещё раз</button>}
      <button type="button" className={secondary} disabled={busy} onClick={() => {
        if (destination) {
          setDestination('');
          setCode('');
          setPendingToken(undefined);
          setPasswordSaved(false);
          setError('');
          setNotice('');
          setCooldown(false);
        } else close();
      }}>{destination ? 'Сменить почту' : 'Закрыть'}</button>
    </div>
  </form>;
}

export default function LearningAccount({ account, login, returnTo }: {
  account: string | null; login: 'chatgpt' | 'email' | null; returnTo: string;
}) {
  const returnPath = encodeURIComponent(returnTo);
  const signOut = '/signout-with-chatgpt?return_to=' + returnPath;
  const [config, setConfig] = useState<EmailConfig | null>(null);
  const [mode, setMode] = useState<AccountMode>();
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [profile, setProfile] = useState<{ username: string | null }>();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [unconfigured, setUnconfigured] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const reconnect = () => setLoadAttempt(value => value + 1);
    setLoading(true);
    setLoadError(false);

    const configRequest = readAccountJson('/api/learning/email', controller.signal, isEmailConfig).then(data => {
      if (!controller.signal.aborted) {
        setConfig(data);
        setUnconfigured(data === null);
      }
    });
    const profileRequest = login === 'email'
      ? readAccountJson('/api/profile', controller.signal, isPublicProfile).then(data => {
          if (!controller.signal.aborted) setProfile(data);
        })
      : Promise.resolve();
    void Promise.allSettled([configRequest, profileRequest]).then(results => {
      if (results.some(result => result.status === 'rejected') && !controller.signal.aborted) setLoadError(true);
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    window.addEventListener('online', reconnect);
    return () => {
      controller.abort();
      window.removeEventListener('online', reconnect);
    };
  }, [login, loadAttempt]);

  const close = () => setMode(undefined);
  if (config && mode === 'login') return <PasswordLoginForm config={config} close={close} emailCode={() => setMode('emailCode')}
    recover={email => { setRecoveryEmail(email); setMode('recover'); }} />;
  if (config && (mode === 'register' || mode === 'emailCode')) return <EmailForm key={mode} config={config} mode={mode} close={close} />;
  if (config && (mode === 'recover' || mode === 'password')) return <PasswordRecoveryForm key={mode} config={config} close={close}
    loggedIn={mode === 'password'} initialEmail={mode === 'password' ? account ?? '' : recoveryEmail} />;
  if (config && mode === 'recoveryPhone' && account) return <RecoveryPhoneForm config={config} close={close} email={account} />;

  async function endEmailSession() {
    setSigningOut(true);
    setError('');
    try {
      const response = await fetch('/api/learning/email', { method: 'DELETE' });
      if (!response.ok) throw new Error();
      const session = await response.json();
      if (session.signedInWithChatGPT) window.top?.location.assign(signOut);
      else window.location.reload();
    } catch {
      setError('Не удалось выйти. Попробуй снова.');
      setSigningOut(false);
    }
  }

  return <div className="min-w-0 max-w-full space-y-2">
    {profile && (profile.username
      ? <p className="text-sm font-semibold text-sky-300">@{profile.username}</p>
      : <UsernameForm onSaved={username => setProfile({ username })} />)}
    <div className="flex flex-wrap gap-2">
      {login === 'email' ? <button className={secondary} disabled={signingOut} onClick={() => { void endEmailSession(); }}>Выйти</button>
        : account ? <a className={secondary} href={signOut} target="_top">Выйти</a>
        : null}
      {config && login === 'email' && <>
        <button className={secondary} type="button" onClick={() => setMode('password')}>Пароль</button>
        <button className={secondary} type="button" onClick={() => setMode('recoveryPhone')}>Номер для восстановления</button>
      </>}
      {config && login !== 'email' && <>
        <button className={primary} type="button" onClick={() => setMode('register')}>Зарегистрироваться</button>
        <button className={secondary} type="button" onClick={() => setMode('login')}>Войти</button>
      </>}
    </div>
    {loading && !config && !profile && <p role="status" className="text-sm text-slate-400">Загружаем настройки аккаунта…</p>}
    {loadError && <div>
      <p role="alert" className="text-sm text-slate-300">{login === 'email'
        ? 'Не удалось загрузить имя пользователя.' : 'Вход по почте временно недоступен.'}</p>
      <button type="button" className={secondary} disabled={loading}
        onClick={() => setLoadAttempt(value => value + 1)}>Повторить</button>
    </div>}
    {!loading && !loadError && unconfigured && login !== 'email' && <p className="text-sm text-slate-400">Вход по почте пока не настроен.</p>}
    {error && <p role="alert" className="text-sm text-slate-200">{error}</p>}
  </div>;
}

