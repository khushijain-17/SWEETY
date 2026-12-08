import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { SLOTS, formatDate } from '../utils.js';

// Colours checked to stay distinguishable for colour-blind users.
const COLORS = {
  morning_fasting: '#257de0',
  after_breakfast: '#f47230',
  after_lunch: '#00b894',
  after_dinner: '#f2a600',
};

// Turns a flat list into one row per day: { day: 3, after_lunch: 140, ... }
function toRows({ to, readings }) {
  const lastDay = Number(to.slice(8));
  const rows = Array.from({ length: lastDay }, (_, i) => ({ day: i + 1 }));
  for (const { date, slot, value } of readings) {
    rows[Number(date.slice(8)) - 1][slot] = value;
  }
  return rows;
}

export default function MonthChart({ report }) {
  return (
    <section className="card">
      <h2>Readings this month (mg/dl)</h2>
      <p className="muted">
        {formatDate(report.from)} – {formatDate(report.to)}
      </p>
      {report.count === 0 ? (
        <p>No readings to chart yet.</p>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={toRows(report)} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid stroke="#eceef1" vertical={false} />
            <XAxis dataKey="day" fontSize={12} />
            <YAxis fontSize={12} domain={['auto', 'auto']} />
            <Tooltip labelFormatter={(day) => formatDate(`${report.to.slice(0, 8)}${String(day).padStart(2, '0')}`)} />
            <Legend itemSorter={null} formatter={(label) => <span style={{ color: '#1f2933' }}>{label}</span>} />
            {Object.entries(SLOTS).map(([slot, label]) => (
              <Line
                key={slot}
                dataKey={slot}
                name={label}
                stroke={COLORS[slot]}
                strokeWidth={2}
                dot={{ r: 4 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      )}
    </section>
  );
}
