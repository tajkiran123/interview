import { createContext, useContext, useState, useCallback } from 'react';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null); // { id, email, name }
  const [session, setSession] = useState(null); // { sessionId, fileId, topic, difficulty }
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [sessionHistory, setSessionHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const clearError = useCallback(() => setError(null), []);

  const login = useCallback((userData) => {
    setUser(userData);
    localStorage.setItem('ic_user', JSON.stringify(userData));
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setSession(null);
    setCurrentQuestion(null);
    localStorage.removeItem('ic_user');
  }, []);

  const startNewSession = useCallback((sessionData) => {
    setSession(sessionData);
    setCurrentQuestion(null);
    setSessionHistory([]);
  }, []);

  const addToHistory = useCallback((attempt) => {
    setSessionHistory(prev => [...prev, attempt]);
  }, []);

  // Restore user from localStorage on first mount
  const storedUser = (() => {
    if (user) return;
    try {
      const stored = localStorage.getItem('ic_user');
      if (stored) return JSON.parse(stored);
    } catch { /* ignore */ }
    return null;
  })();

  if (!user && storedUser) setUser(storedUser);

  return (
    <AppContext.Provider value={{
      user, session, currentQuestion, sessionHistory, loading, error,
      setLoading, setError, clearError,
      login, logout,
      setSession: startNewSession,
      setCurrentQuestion,
      addToHistory,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
};
