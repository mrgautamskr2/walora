import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { TOKEN_KEY, USER_KEY } from '../services/api';
import authService from '../services/authService';

export const AuthContext = createContext(null);

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [initializing, setInitializing] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  const applySession = useCallback(({ token: nextToken, user: nextUser }) => {
    localStorage.setItem(TOKEN_KEY, nextToken);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const updateUser = useCallback((nextUser) => {
    setUser(nextUser);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
  }, []);

  // Validate a cached session once on first load
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) {
      setInitializing(false);
      return undefined;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await authService.getMe();
        if (!cancelled) updateUser(res.data.user);
      } catch {
        if (!cancelled) logout();
      } finally {
        if (!cancelled) setInitializing(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [logout, updateUser]);

  // Any 401 from the API (expired / invalid token) ends the session
  useEffect(() => {
    const onUnauthorized = () => logout();
    window.addEventListener('walora:unauthorized', onUnauthorized);
    return () => window.removeEventListener('walora:unauthorized', onUnauthorized);
  }, [logout]);

  const login = useCallback(
    async (credentials) => {
      const res = await authService.login(credentials);
      applySession(res.data);
      return res;
    },
    [applySession]
  );

  const register = useCallback(
    async (payload) => {
      const res = await authService.register(payload);
      applySession(res.data);
      return res;
    },
    [applySession]
  );

  const refreshUser = useCallback(async () => {
    const res = await authService.getMe();
    updateUser(res.data.user);
    return res.data.user;
  }, [updateUser]);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      initializing,
      login,
      register,
      logout,
      updateUser,
      refreshUser,
    }),
    [user, token, initializing, login, register, logout, updateUser, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
