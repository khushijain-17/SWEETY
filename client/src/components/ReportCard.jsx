import { useEffect, useState } from 'react';
import { formatDate } from '../utils.js';

// Counts up from 0 to the target number.
function CountUp({ value, decimals = 0 }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min(Math.max((now - start) / 700, 0), 1);
      setShown(value * progress);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return shown.toFixed(decimals);
}

export default function ReportCard({ title, report }) {
  const { from, to, count, highest, lowest, average } = report;

  return (
    <div className="card report">
      <h2>{title}</h2>
      <p className="muted">
        {from === to ? formatDate(from) : `${formatDate(from)} – ${formatDate(to)}`}
      </p>
      {count === 0 ? (
        <p>No readings in this period yet.</p>
      ) : (
        <dl>
          <dt>Highest</dt>
          <dd><CountUp value={highest} /> mg/dl</dd>
          <dt>Lowest</dt>
          <dd><CountUp value={lowest} /> mg/dl</dd>
          <dt>Average</dt>
          <dd><CountUp value={average} decimals={1} /> mg/dl</dd>
          <dt>Readings</dt>
          <dd><CountUp value={count} /></dd>
        </dl>
      )}
    </div>
  );
}
