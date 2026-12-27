import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi, getToken, isDemoMode, setToken } from '../lib/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [demoMode, setDemoMode] = useState(() => isDemoMode());

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      setDemoMode(false);
      return null;
    }
    try {
      const data = await authApi.me();
      setUser(data.user);
      setDemoMode(isDemoMode());
      return data.user;
    } catch (error) {
      if (error?.status === 401) {
        setToken(null);
        setUser(null);
        setDemoMode(false);
      }
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        if (!getToken()) return;
        const data = await authApi.me();
        if (active) {
          setUser(data.user);
          setDemoMode(isDemoMode());
        }
      } catch (error) {
        if (active && error?.status === 401) {
          setToken(null);
          setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (payload) => {
    const data = await authApi.login(payload);
    setToken(data.token);
    setUser(data.user);
    setDemoMode(isDemoMode());
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await authApi.register(payload);
    setToken(data.token);
    setUser(data.user);
    setDemoMode(isDemoMode());
    return data.user;
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setDemoMode(false);
  }, []);

  const updateUser = useCallback((nextUser) => {
    if (nextUser) setUser(nextUser);
  }, []);

  const value = useMemo(
    () => ({ user, loading, demoMode, login, register, logout, refresh, updateUser, setUser: updateUser }),
    [user, loading, demoMode, login, register, logout, refresh, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
