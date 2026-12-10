'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { SessionUser } from '@/lib/types';

interface Session {
  user: SessionUser | null;
  loading: boolean;
  authConfigured: boolean;
  storageConfigured: boolean;
  refresh: () => Promise<void>;
}
const Context = createContext<Session>({
  user: null,
  loading: true,
  authConfigured: false,
  storageConfigured: false,
  refresh: async () => {},
});
export function SessionProvider({ children }: { children: ReactNode }) {
  const [value, setValue] = useState<Omit<Session, 'refresh'>>({
    user: null,
    loading: true,
    authConfigured: false,
    storageConfigured: false,
  });
  async function refresh() {
    try {
      const res = await fetch('/api/session');
      if (!res.ok) throw new Error();
      const data = await res.json();
      setValue({ ...data, loading: false });
    } catch {
      setValue((v) => ({ ...v, loading: false }));
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  return <Context.Provider value={{ ...value, refresh }}>{children}</Context.Provider>;
}
export const useSession = () => useContext(Context);
