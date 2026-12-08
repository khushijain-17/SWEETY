import { useEffect, useState } from 'react';
import { SLOTS, formatDate } from '../utils.js';

export default function History({ request, version, onSelectDate }) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;
    request(`/readings?page=${page}&limit=20`)
      .then((result) => {
        if (ignore) return;
        // Deleting the only item on the last page: go back one page.
        const last = Math.max(result.pagination.totalPages, 1);
        if (page > last) return setPage(last);
        setData(result);
        setError('');
      })
      .catch((err) => !ignore && setError(err.message));
    return () => {
      ignore = true;
    };
  }, [page, version, request]);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!data) return null;

  const { readings, pagination } = data;
  const totalPages = Math.max(pagination.totalPages, 1);

  return (
    <section className="card">
      <h2>All readings</h2>
      {readings.length === 0 ? (
        <p className="muted">You have not added any readings yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Time slot</th>
              <th>mg/dl</th>
            </tr>
          </thead>
          <tbody>
            {readings.map((reading) => (
              <tr key={reading.id}>
                <td>
                  <button className="link inline" onClick={() => onSelectDate(reading.date)}>
                    {formatDate(reading.date)}
                  </button>
                </td>
                <td>{SLOTS[reading.slot]}</td>
                <td>{reading.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p>
        <button className="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>
          Previous
        </button>
        <button className="secondary" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
          Next
        </button>
        Page {page} of {totalPages}
      </p>
    </section>
  );
}
