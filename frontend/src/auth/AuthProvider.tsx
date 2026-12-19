import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authApi, type AuthUser } from '../api';
import { HttpError, onUnauthorized } from '../api/http';

type AuthStatus = 'loading' | 'authenticated' | 'anonymous' | 'offline';

interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  /** true quando a sessão caiu no meio do uso (mostra aviso na tela de login). */
  expired: boolean;
  login: (username: string, password: string, remember: boolean) => Promise<void>;
  logout: () => Promise<void>;
  retry: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [expired, setExpired] = useState(false);

  const check = useCallback(() => {
    setStatus('loading');
    authApi
      .me()
      .then((u) => {
        setUser(u);
        setStatus('authenticated');
      })
      .catch((err) => {
        setUser(null);
        // 401 = não está logada; outro erro = backend fora do ar
        setStatus(err instanceof HttpError && err.status === 401 ? 'anonymous' : 'offline');
      });
  }, []);

  useEffect(check, [check]);

  // Qualquer 401 da API (sessão expirou) volta para o login.
  useEffect(() => {
    onUnauthorized(() => {
      setUser(null);
      setExpired(true);
      setStatus('anonymous');
    });
    return () => onUnauthorized(null);
  }, []);

  const login = useCallback(async (username: string, password: string, remember: boolean) => {
    const u = await authApi.login(username, password, remember);
    setUser(u);
    setExpired(false);
    setStatus('authenticated');
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      setExpired(false);
      setStatus('anonymous');
    }
  }, []);

  const value = useMemo(
    () => ({ status, user, expired, login, logout, retry: check }),
    [status, user, expired, login, logout, check]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth precisa estar dentro de <AuthProvider>.');
  return ctx;
}
