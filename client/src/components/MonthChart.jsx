import { useState } from 'react';
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { SLOTS, formatDate } from '../utils.js';

// Colours checked to stay distinguishable for colour-blind users.
const COLORS = {
  morning_fasting: '#d6336c',
  after_breakfast: '#257de0',
  after_lunch: '#d99100',
  after_dinner: '#00a888',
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

function ChartTooltip({ active, payload, label, month }) {
  if (!active || !payload?.length) return null;
  // The area and the line share a data key, so show each slot only once.
  const items = [...new Map(payload.map((item) => [item.dataKey, item])).values()];
  return (
    <div className="chart-tip">
      <strong>{formatDate(`${month}-${String(label).padStart(2, '0')}`)}</strong>
      {items.map((item) => (
        <div key={item.dataKey}>
          <i style={{ background: COLORS[item.dataKey] }} />
          {SLOTS[item.dataKey]}: <b>{item.value}</b>
        </div>
      ))}
    </div>
  );
}

export default function MonthChart({ report }) {
  const [selected, setSelected] = useState('all');
  const shown = selected === 'all' ? Object.keys(SLOTS) : [selected];

  return (
    <section className="card">
      <h2>Readings this month (mg/dl)</h2>
      <p className="muted">
        {formatDate(report.from)} – {formatDate(report.to)}
      </p>
      {report.count === 0 ? (
        <p>No readings to chart yet.</p>
      ) : (
        <>
          {/* These buttons are also the legend. */}
          <div className="chips">
            {[['all', 'All'], ...Object.entries(SLOTS)].map(([key, label]) => (
              <button
                key={key}
                type="button"
                className="chip"
                aria-pressed={selected === key}
                onClick={() => setSelected(key)}
              >
                {key !== 'all' && <i style={{ background: COLORS[key] }} />}
                {label}
              </button>
            ))}
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <ComposedChart data={toRows(report)} margin={{ top: 12, right: 12, left: -16, bottom: 0 }}>
              <defs>
                {Object.entries(COLORS).map(([key, color]) => (
                  <linearGradient key={key} id={`fill-${key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity={0.3} />
                    <stop offset="100%" stopColor={color} stopOpacity={0} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid stroke="#f6e4ea" vertical={false} />
              <XAxis dataKey="day" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis fontSize={12} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
              <Tooltip content={<ChartTooltip month={report.to.slice(0, 7)} />} />
              {selected !== 'all' && (
                <Area type="monotone" dataKey={selected} stroke="none" fill={`url(#fill-${selected})`} />
              )}
              {shown.map((slot) => (
                <Line
                  key={slot}
                  type="monotone"
                  dataKey={slot}
                  stroke={COLORS[slot]}
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#fff', strokeWidth: 2 }}
                  activeDot={{ r: 7 }}
                  animationDuration={900}
                />
              ))}
            </ComposedChart>
          </ResponsiveContainer>
        </>
      )}
    </section>
  );
}
