import { useState } from 'react';
import { SLOTS, today } from '../utils.js';

// Quick checks in the browser. The server checks everything again.
function validate({ date, value }) {
  if (value.trim() === '') return 'Please enter a glucose value.';
  const number = Number(value);
  if (!Number.isInteger(number)) return 'Value must be a whole number.';
  if (number < 40 || number > 600) return 'Value must be between 40 and 600 mg/dl.';
  if (!date) return 'Please enter a valid date.';
  if (date > today()) return 'Date cannot be in the future.';
  return '';
}

export default function ReadingForm({ date, editing, request, onSaved, onCancel }) {
  const [form, setForm] = useState({
    date: editing?.date ?? date,
    slot: editing?.slot ?? 'morning_fasting',
    value: editing ? String(editing.value) : '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    const problem = validate(form);
    setError(problem);
    if (problem) return;

    setBusy(true);
    try {
      await request(editing ? `/readings/${editing.id}` : '/readings', {
        method: editing ? 'PUT' : 'POST',
        body: form,
      });
      setForm({ ...form, value: '' });
      onSaved(form.date);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={submit} noValidate>
      <h2>{editing ? 'Edit reading' : 'Add reading'}</h2>
      <div className="row">
        <label>
          Date
          <input type="date" name="date" value={form.date} max={today()} onChange={change} />
        </label>
        <label>
          Time slot
          <select name="slot" value={form.slot} onChange={change}>
            {Object.entries(SLOTS).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </label>
        <label>
          Value (mg/dl)
          {/* A text input, so wrong entries reach validate() and get a clear message. */}
          <input name="value" inputMode="numeric" value={form.value} onChange={change} />
        </label>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <button disabled={busy}>{editing ? 'Save changes' : 'Add reading'}</button>
      {editing && (
        <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
      )}
    </form>
  );
}
