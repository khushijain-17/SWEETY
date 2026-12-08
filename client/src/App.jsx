import { useCallback, useState } from 'react';
import AuthPage from './pages/AuthPage.jsx';
import Dashboard from './pages/Dashboard.jsx';

function loadSession() {
  try {
    return JSON.parse(localStorage.getItem('sweety'));
  } catch {
    return null;
  }
}

export default function App() {
  const [session, setSession] = useState(loadSession);

  const login = (data) => {
    localStorage.setItem('sweety', JSON.stringify(data));
    setSession(data);
  };

  const logout = useCallback(() => {
    localStorage.removeItem('sweety');
    setSession(null);
  }, []);

  return session ? <Dashboard session={session} onLogout={logout} /> : <AuthPage onLogin={login} />;
}
