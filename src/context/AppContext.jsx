import { useCallback, useEffect, useMemo, useState } from 'react';
import { clearStoredAuth, getCurrentUser, getStoredAuth, persistAuth } from '../api';
import AppContext from './app-context';

export function AppProvider({ children }) {
  const storedAuth = getStoredAuth();
  const [user, setUser] = useState(storedAuth.user);
  const [token, setToken] = useState(storedAuth.token);
  const [authReady, setAuthReady] = useState(!storedAuth.token);
  const [session, setSession] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [sessionHistory, setSessionHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    if (!token) {
      return () => {
        cancelled = true;
      };
    }

    getCurrentUser()
      .then((response) => {
        if (cancelled) return;
        setUser(response.user);
      })
      .catch(() => {
        if (cancelled) return;
        clearStoredAuth();
        setUser(null);
        setToken(null);
      })
      .finally(() => {
        if (!cancelled) {
          setAuthReady(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    const handleAuthChanged = () => {
      const nextAuth = getStoredAuth();
      setUser(nextAuth.user);
      setToken(nextAuth.token);
      if (!nextAuth.token) {
        setAuthReady(true);
      }
    };

    window.addEventListener('ic-auth-changed', handleAuthChanged);
    return () => window.removeEventListener('ic-auth-changed', handleAuthChanged);
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const login = useCallback((authData) => {
    const nextUser = authData?.user ?? null;
    const nextToken = authData?.token ?? null;
    setUser(nextUser);
    setToken(nextToken);
    setAuthReady(true);
    persistAuth({ user: nextUser, token: nextToken });
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    setAuthReady(true);
    setSession(null);
    setCurrentQuestion(null);
    clearStoredAuth();
  }, []);

  const startNewSession = useCallback((sessionData) => {
    setSession(sessionData);
    setCurrentQuestion(null);
    setSessionHistory([]);
  }, []);

  const addToHistory = useCallback((attempt) => {
    setSessionHistory((previous) => [...previous, attempt]);
  }, []);

  const value = useMemo(
    () => ({
      authReady,
      token,
      user,
      isAuthenticated: Boolean(user && token),
      isGuest: Boolean(user?.isGuest),
      session,
      currentQuestion,
      sessionHistory,
      loading,
      error,
      setLoading,
      setError,
      clearError,
      login,
      logout,
      setSession: startNewSession,
      setCurrentQuestion,
      addToHistory,
    }),
    [
      addToHistory,
      authReady,
      clearError,
      currentQuestion,
      error,
      token,
      loading,
      login,
      logout,
      session,
      sessionHistory,
      startNewSession,
      user,
    ],
  );

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}
