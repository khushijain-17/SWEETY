import { formatDate } from '../utils.js';

export default function ReportCard({ title, report }) {
  const { from, to, count, highest, lowest, average } = report;

  return (
    <div className="card">
      <h2>{title}</h2>
      <p className="muted">
        {from === to ? formatDate(from) : `${formatDate(from)} – ${formatDate(to)}`}
      </p>
      {count === 0 ? (
        <p>No readings in this period yet.</p>
      ) : (
        <dl>
          <dt>Highest</dt>
          <dd>{highest} mg/dl</dd>
          <dt>Lowest</dt>
          <dd>{lowest} mg/dl</dd>
          <dt>Average</dt>
          <dd>{average.toFixed(1)} mg/dl</dd>
          <dt>Readings</dt>
          <dd>{count}</dd>
        </dl>
      )}
    </div>
  );
}
