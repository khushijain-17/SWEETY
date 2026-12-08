import { useState } from 'react';
import { api } from '../api.js';

export default function AuthPage({ onLogin }) {
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const path = isRegister ? '/auth/register' : '/auth/login';
      onLogin(await api(path, { method: 'POST', body: form }));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <main className="narrow">
      <h1>Sweety</h1>
      <p className="muted">Blood glucose tracker</p>

      <form className="card" onSubmit={submit} noValidate>
        <h2>{isRegister ? 'Create account' : 'Log in'}</h2>
        {isRegister && (
          <label>
            Name
            <input name="name" value={form.name} onChange={change} autoComplete="name" />
          </label>
        )}
        <label>
          Email
          <input name="email" type="email" value={form.email} onChange={change} autoComplete="email" />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            value={form.password}
            onChange={change}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
          />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button disabled={busy}>{isRegister ? 'Sign up' : 'Log in'}</button>
        <button
          type="button"
          className="link"
          onClick={() => {
            setIsRegister(!isRegister);
            setError('');
          }}
        >
          {isRegister ? 'Already have an account? Log in' : 'New here? Create an account'}
        </button>
      </form>
    </main>
  );
}
