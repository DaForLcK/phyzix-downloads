import { useEffect, useRef, useState } from 'react';
import { readSchoolProgram, type SchoolProgram as Program } from '../data/schoolProgress';

const storageKey = 'phyzix-learning-guest-v1';
function readGuest(): Program | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    return readSchoolProgram(value);
  } catch { return null; }
}

export function useLearningProgress() {
  const [guest] = useState(readGuest);
  const [program, setProgram] = useState<Program | null>(null);
  const [account, setAccount] = useState<string | null>(null);
  const [login, setLogin] = useState<'chatgpt' | 'email' | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const revision = useRef(0);
  const saving = useRef(false);

  useEffect(() => {
    if (import.meta.env.MODE === 'native') {
      setProgram(guest);
      setReady(true);
      return;
    }

    const controller = new AbortController();
    async function read() {
      try {
        const response = await fetch('/api/learning', { signal: controller.signal, cache: 'no-store' });
        if (!response.ok) throw Error();
        const value = await response.json();
        if (controller.signal.aborted) return;
        if (value.account) {
          setAccount(value.account);
          setLogin(value.login === 'email' ? 'email' : 'chatgpt');
          revision.current = value.revision;
          setProgram(readSchoolProgram(value.program));
        } else setProgram(guest);
      } catch {
        if (controller.signal.aborted) return;
        setProgram(guest);
        setError('Синхронизация сейчас недоступна. Можно заниматься на этом устройстве.');
      }
      setReady(true);
    }
    void read();
    return () => controller.abort();
  }, [guest]);

  async function save(next: Program): Promise<boolean> {
    if (saving.current) return false;
    saving.current = true;
    setBusy(true);
    try {
      if (account) {
        const response = await fetch('/api/learning', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ revision: revision.current, program: next, login, account }),
        });
        const value = await response.json();
        if (!response.ok) throw Error(value.error);
        revision.current = value.revision;
      } else {
        localStorage.setItem(storageKey, JSON.stringify(next));
      }
      setProgram(next);
      setError('');
      return true;
    } catch (reason) {
      setError(reason instanceof Error && reason.message && account
        ? reason.message
        : 'Не удалось сохранить прогресс. Повтори действие.');
      return false;
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return { guest, program, account, login, ready, busy, error, save };
}

