import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { isAccountIdentity, isTemporaryAccountFailure, readAccountJson, type AccountIdentity } from '../utils/accountRequest';

type AccountState = {
  identity: AccountIdentity | null;
  loaded: boolean;
  error?: 'temporary' | 'other';
  online: boolean;
  open: boolean;
  setOpen: (open: boolean) => void;
  reload: () => void;
};

const AccountContext = createContext<AccountState | null>(null);

export function AccountProvider({ children }: { children: ReactNode }) {
  const [identity, setIdentity] = useState<AccountIdentity | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<'temporary' | 'other'>();
  const [retry, setRetry] = useState(0);
  const [online, setOnline] = useState(() => navigator.onLine);
  const [open, setOpen] = useState(false);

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
    if (!online) {
      setLoaded(false);
      return;
    }
    const controller = new AbortController();
    setError(undefined);
    setLoaded(false);
    readAccountJson('/api/account', controller.signal, isAccountIdentity)
      .then(value => {
        if (controller.signal.aborted) return;
        setIdentity(value);
        setLoaded(true);
      })
      .catch(reason => {
        if (controller.signal.aborted) return;
        setError(isTemporaryAccountFailure(reason) ? 'temporary' : 'other');
        setLoaded(true);
      });
    return () => controller.abort();
  }, [online, retry]);

  useEffect(() => {
    if (!online || error !== 'temporary') return;
    const timer = window.setTimeout(() => setRetry(value => value + 1), 8000);
    return () => window.clearTimeout(timer);
  }, [online, error]);

  return <AccountContext.Provider value={{ identity, loaded, error, online, open, setOpen, reload: () => setRetry(value => value + 1) }}>
    {children}
  </AccountContext.Provider>;
}

export function useAccount() {
  const context = useContext(AccountContext);
  if (!context) throw new Error('useAccount must be used inside AccountProvider');
  return context;
}
