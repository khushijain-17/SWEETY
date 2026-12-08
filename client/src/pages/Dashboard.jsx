import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { today } from '../utils.js';
import ReadingForm from '../components/ReadingForm.jsx';
import DailyReadings from '../components/DailyReadings.jsx';
import ReportCard from '../components/ReportCard.jsx';
import MonthChart from '../components/MonthChart.jsx';
import History from '../components/History.jsx';
import DrSweety from '../components/DrSweety.jsx';

export default function Dashboard({ session, onLogout }) {
  const [date, setDate] = useState(today);
  const [report, setReport] = useState(null);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  // Changing this number reloads the report after a save or delete.
  const [version, setVersion] = useState(0);
  const [toast, setToast] = useState('');

  // Hide the success message after a few seconds.
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 2500);
    return () => clearTimeout(timer);
  }, [toast]);

  // Every request goes through here, so an expired token logs the user out.
  const request = useCallback(
    async (path, options) => {
      try {
        return await api(path, { ...options, token: session.token });
      } catch (err) {
        if (err.status === 401) onLogout();
        throw err;
      }
    },
    [session.token, onLogout]
  );

  useEffect(() => {
    let ignore = false; // skip replies for a date the user has already left
    setError('');
    request(`/reports?date=${date}`)
      .then((data) => !ignore && setReport(data))
      .catch((err) => {
        if (ignore) return;
        setReport(null);
        setError(err.message);
      });
    return () => {
      ignore = true;
    };
  }, [date, version, request]);

  const refresh = () => {
    setEditing(null);
    setVersion((v) => v + 1);
  };

  function changeDate(value) {
    if (!value) return;
    setDate(value);
    setEditing(null);
  }

  async function remove(reading) {
    if (!window.confirm('Delete this reading?')) return;
    try {
      await request(`/readings/${reading.id}`, { method: 'DELETE' });
      refresh();
      setToast('Reading deleted');
    } catch (err) {
      setError(err.message);
    }
  }

  // Only show a report that belongs to the selected date.
  const current = report?.date === date ? report : null;

  return (
    <main>
      <header className="topbar">
        <h1 className="brand">Sweety</h1>
        <span className="user">
          Hi, {session.user.name}{' '}
          <button className="secondary" onClick={onLogout}>Log out</button>
        </span>
      </header>

      <section className="hero">
        <DrSweety className="mini" />
        <div>
          <h2>Dr. Sweety says</h2>
          <p>Small steps every day. Pick a date and log your reading.</p>
        </div>
      </section>

      <label className="date-picker">
        Selected date
        <input type="date" value={date} max={today()} onChange={(e) => changeDate(e.target.value)} />
      </label>

      <ReadingForm
        // A new key resets the form when switching between add and edit.
        key={editing ? `edit-${editing.id}` : `add-${date}`}
        date={date}
        editing={editing}
        request={request}
        onSaved={(savedDate) => {
          setDate(savedDate);
          setToast(editing ? 'Reading updated ✨' : 'Reading saved ✅');
          refresh();
        }}
        onCancel={() => setEditing(null)}
      />

      {error && <p className="error" role="alert">{error}</p>}

      {current && (
        <>
          <DailyReadings
            date={date}
            readings={current.daily.readings}
            onEdit={(reading) => setEditing({ ...reading, date })}
            onDelete={remove}
          />
          <section className="reports">
            <ReportCard title="Daily" report={current.daily} />
            <ReportCard title="Month-to-date" report={current.monthToDate} />
            <ReportCard title="Monthly (previous month)" report={current.previousMonth} />
          </section>
          <MonthChart report={current.monthToDate} />
        </>
      )}
      {!current && !error && <p className="muted">Loading…</p>}

      <History request={request} version={version} onSelectDate={changeDate} />
      {toast && <div className="toast" role="status">{toast}</div>}
    </main>
  );
}
