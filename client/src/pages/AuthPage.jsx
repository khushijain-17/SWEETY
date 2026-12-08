import { useEffect, useState } from 'react';
import { api } from '../api.js';
import DrSweety from '../components/DrSweety.jsx';

// The intro plays in order: she walks in, shows her pad, the pad becomes the form.
const WALK_MS = 2200;
const PAD_MS = 1100;

function firstPhase() {
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return reduceMotion ? 'form' : 'walk';
}

export default function AuthPage({ onLogin }) {
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState(firstPhase);

  useEffect(() => {
    if (phase === 'form') return undefined;
    const next = phase === 'walk' ? 'pad' : 'form';
    const timer = setTimeout(() => setPhase(next), phase === 'walk' ? WALK_MS : PAD_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  const bubble = {
    walk: 'Hello there! 👋',
    pad: 'Let me open your chart…',
    form: isRegister ? 'Nice to meet you!' : 'Welcome back!',
  }[phase];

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
    <main className={`auth phase-${phase}`}>
      <Bubbles />
      <h1 className="brand">Sweety</h1>
      <p className="muted tagline">Your friendly blood glucose tracker</p>

      <div className="stage">
        <div className="doctor">
          <p className="speech" key={bubble}>{bubble}</p>
          <DrSweety walking={phase === 'walk'} holdingPad={phase === 'pad'} />
          <p className="name-tag">Dr. Sweety</p>
        </div>

        {phase === 'form' ? (
          <form className="card clipboard" onSubmit={submit} noValidate>
            <span className="clip" aria-hidden="true" />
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
        ) : (
          <button type="button" className="secondary skip" onClick={() => setPhase('form')}>
            Skip intro
          </button>
        )}
      </div>
    </main>
  );
}

// Soft circles drifting in the background.
function Bubbles() {
  return (
    <div className="bubbles" aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => (
        <span key={i} style={{ '--i': i }} />
      ))}
    </div>
  );
}
