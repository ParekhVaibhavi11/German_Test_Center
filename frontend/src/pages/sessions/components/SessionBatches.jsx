import React, { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Layers } from 'lucide-react';
import { DirectorySearch, Pagination, countText } from '../../../components/DirectoryUI.jsx';

export default function SessionBatches({
  batches,
  search,
  committedSearch = search,
  onSearchChange,
  loading,
  error,
  formatDateTime,
  onOpenBatch,
}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  useEffect(() => {
    setPage(1);
  }, [committedSearch]);

  const totalPages = Math.max(1, Math.ceil(batches.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const from = batches.length ? (currentPage - 1) * pageSize + 1 : 0;
  const to = Math.min(currentPage * pageSize, batches.length);
  const pagedBatches = useMemo(
    () => batches.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [batches, currentPage, pageSize]
  );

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
        <DirectorySearch value={search} onChange={onSearchChange} placeholder="Search batches" />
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
            {pagedBatches.map((b) => {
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

      <Pagination
        page={currentPage}
        pages={totalPages}
        total={batches.length}
        pageSize={pageSize}
        from={from}
        to={to}
        noun="batches"
        loading={loading}
        onPage={setPage}
        onPageSize={(size) => {
          setPageSize(size);
          setPage(1);
        }}
      />
    </section>
  );
}
