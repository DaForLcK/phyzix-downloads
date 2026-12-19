import { useState, type FormEvent } from 'react';
import { readUsername } from '../utils/username';
import { inputStyle, primary } from './LearningActivities';

export function UsernameInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <label className="block space-y-1">
    <span className="block font-semibold text-slate-200">Имя пользователя</span>
    <input className={inputStyle} value={value} onChange={event => onChange(event.target.value)} required
      autoComplete="username" autoCapitalize="none" spellCheck={false} minLength={3} maxLength={20} />
    <small className="block text-slate-400">3–20 латинских букв, цифр или знаков подчёркивания. Начни с буквы.</small>
  </label>;
}

export default function UsernameForm({ onSaved }: { onSaved: (username: string) => void }) {
  const [username, setUsername] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!readUsername(username)) {
      setError('Выбери другое имя и проверь допустимые символы.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const http = await fetch('/api/profile', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username }) });
      const reply = await http.json();
      if (!http.ok) {
        setError(reply.error ?? 'Не удалось сохранить имя.');
        return;
      }
      onSaved(reply.username);
    } catch {
      setError('Не удалось сохранить имя. Проверь подключение.');
    } finally { setBusy(false); }
  }

  return <form className="space-y-2" onSubmit={submit}>
    <UsernameInput value={username} onChange={setUsername} />
    {error && <p role="alert" className="text-sm text-slate-200">{error}</p>}
    <button className={primary} type="submit" disabled={busy}>Сохранить имя</button>
  </form>;
}
