import React from 'react';
import { ChevronRight, Layers, Search } from 'lucide-react';
import '../../../shared/styles/directory.css';

const countText = (n, one, many = `${one}s`) =>
  `${Number(n || 0).toLocaleString()} ${Number(n || 0) === 1 ? one : many}`;

export default function SessionBatches({
  batches,
  search,
  onSearchChange,
  loading,
  error,
  formatDateTime,
  onOpenBatch,
}) {
  return (
    <section className="ud">
      <header className="ud-head">
        <div>
          <h2 className="ud-title">Exam sessions</h2>
          <p className="ud-sub">
            Choose a batch to see and schedule its exams · {countText(batches.length, 'batch', 'batches')} · all times Asia/Kolkata
          </p>
        </div>
      </header>

      <div className="ud-filters">
        <div className="ud-search">
          <Search size={15} aria-hidden="true" />
          <input
            type="text"
            value={search}
            placeholder="Search batches"
            aria-label="Search batches"
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
        {search && (
          <button type="button" className="ud-clear" onClick={() => onSearchChange('')}>
            Clear search
          </button>
        )}
      </div>

      {error && (
        <p className="ud-error" role="alert">
          {error}
        </p>
      )}

      <div className="ud-table-wrap">
        <table className="ud-table">
          <thead>
            <tr>
              <th scope="col">Batch</th>
              <th scope="col">Students</th>
              <th scope="col">Exams</th>
              <th scope="col">Next exam</th>
              <th scope="col">
                <span className="ud-sr">Open</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {batches.map((b) => {
              const hasNext = Boolean(b.next_exam_at);
              return (
                <tr key={b.id} className="ud-row">
                  <td>
                    <div className="ud-cell-user">
                      <span className="ud-avatar" aria-hidden="true">
                        <Layers size={16} />
                      </span>
                      <div className="ud-identity">
                        <button
                          type="button"
                          className="ud-name"
                          onClick={() => onOpenBatch(b)}
                        >
                          {b.name}
                        </button>
                      </div>
                    </div>
                  </td>
                  <td className="ud-cell-batch">{countText(b.student_count ?? 0, 'student')}</td>
                  <td className="ud-cell-batch">{countText(b.exam_count ?? 0, 'exam')}</td>
                  <td className="ud-cell-batch">
                    {hasNext ? (
                      formatDateTime(b.next_exam_at)
                    ) : (
                      <span className="ud-muted">Nothing scheduled</span>
                    )}
                  </td>
                  <td className="ud-cell-actions" style={{ width: 96 }}>
                    <button
                      type="button"
                      onClick={() => onOpenBatch(b)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        background: 'none',
                        border: 0,
                        padding: '6px 8px',
                        borderRadius: 8,
                        color: 'var(--ud-accent)',
                        font: 'inherit',
                        fontSize: 13.5,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Open <ChevronRight size={14} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {!batches.length && (
          <div className="ud-empty">
            <strong>
              {loading
                ? 'Loading batches…'
                : search
                  ? 'No batch matches that search'
                  : 'No batches yet'}
            </strong>
            <p>
              {loading
                ? 'One moment.'
                : search
                  ? 'Try a different batch name.'
                  : 'Create a batch first to schedule exam sessions.'}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
