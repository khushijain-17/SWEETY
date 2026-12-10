import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import AuthPage from './pages/AuthPage.jsx';
import Dashboard from './pages/Dashboard.jsx';

export default function App() {
  // undefined = still checking, null = logged out, { user } = logged in
  const [session, setSession] = useState(undefined);

  // After a page refresh, ask the server who we are. The browser sends the cookie.
  useEffect(() => {
    localStorage.removeItem('sweety'); // older versions kept the token here
    api('/auth/me')
      .then(setSession)
      .catch(() => setSession(null));
  }, []);

  const logout = useCallback(async () => {
    try {
      await api('/auth/logout', { method: 'POST' });
    } catch {
      // Even if the server cannot be reached, show the login page.
    }
    setSession(null);
  }, []);

  if (session === undefined) return <p className="muted checking">Loading…</p>;
  return session ? (
    <Dashboard session={session} onLogout={logout} />
  ) : (
    <AuthPage onLogin={setSession} />
  );
}
