import { SLOTS, formatDate } from '../utils.js';

export default function DailyReadings({ date, readings, onEdit, onDelete }) {
  return (
    <section className="card">
      <h2>Readings for {formatDate(date)}</h2>
      {readings.length === 0 ? (
        <p className="muted">No readings for this day yet. Add one using the form.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Time slot</th>
              <th>mg/dl</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {readings.map((reading) => (
              <tr key={reading.id}>
                <td>{SLOTS[reading.slot]}</td>
                <td>{reading.value}</td>
                <td>
                  <button className="secondary" onClick={() => onEdit(reading)}>Edit</button>
                  <button className="danger" onClick={() => onDelete(reading)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
