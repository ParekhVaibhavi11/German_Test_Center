import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../shared/api/client.js';
import { DirectorySearch, Pagination, countText } from '../../components/DirectoryUI.jsx';
import { useAsyncResource } from '../../hooks/useAsyncResource.js';

export default function TeacherStudentsPage({ initialBatchId = '' }) {
  const [batchId, setBatchId] = useState(initialBatchId);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  useEffect(() => {
    setBatchId(initialBatchId);
  }, [initialBatchId]);
  const resource = useAsyncResource(async () => {
    const [batches, students] = await Promise.all([
      apiRequest('/teacher/batches'),
      apiRequest(`/teacher/students${batchId ? `?batchId=${encodeURIComponent(batchId)}` : ''}`),
    ]);
    return { batches: batches.batches || [], students: students.students || [] };
  }, [batchId]);
  const rows = (resource.data?.students || []).filter((student) =>
    `${student.name || ''} ${student.email || ''}`
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages);
  const shown = rows.slice((current - 1) * pageSize, current * pageSize);
  const reset = (apply) => {
    setPage(1);
    apply();
  };
  return (
    <section className="ud">
      <header className="ud-header">
        <div>
          <h2>Students</h2>
          <p>{countText(rows.length, 'student')} · Your assigned batches</p>
        </div>
      </header>
      <div className="ud-toolbar">
        <DirectorySearch
          value={search}
          onChange={(value) => reset(() => setSearch(value))}
          placeholder="Search name or email"
        />
        <select
          className="ud-filter"
          aria-label="Batch"
          value={batchId}
          onChange={(event) => reset(() => setBatchId(event.target.value))}
        >
          <option value="">All assigned batches</option>
          {(resource.data?.batches || []).map((batch) => (
            <option key={batch.id} value={String(batch.id)}>
              {batch.name}
            </option>
          ))}
        </select>
      </div>
      {resource.error ? (
        <div className="ud-error" role="alert">
          {resource.error}
          <button type="button" className="link-button" onClick={resource.reload}>
            Retry
          </button>
        </div>
      ) : (
        <div className="ud-table-wrap">
          <table className="ud-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Username</th>
                <th>Batches</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((student) => (
                <tr key={student.id}>
                  <td>
                    <div className="ud-person">
                      <span className="ud-avatar">
                        {(student.name || student.username || '?')
                          .split(' ')
                          .map((part) => part[0])
                          .slice(0, 2)
                          .join('')}
                      </span>
                      <div>
                        <div className="ud-name">{student.name}</div>
                        <div className="ud-email">{student.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>{student.username || '—'}</td>
                  <td>
                    {(student.batches || []).map((batch) => (
                      <span key={batch.id} className="ud-batch-chip">
                        {batch.name}
                      </span>
                    ))}
                  </td>
                  <td>
                    <span
                      className={`ud-status ${student.status === 'approved' ? 'is-active' : 'is-inactive'}`}
                    >
                      <span className="ud-dot" />
                      {student.status}
                    </span>
                  </td>
                </tr>
              ))}
              {!shown.length && (
                <tr>
                  <td colSpan={4} className="ud-empty">
                    {resource.loading ? 'Loading students…' : 'No students found.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      <Pagination
        page={current}
        pages={pages}
        pageSize={pageSize}
        total={rows.length}
        from={rows.length ? (current - 1) * pageSize + 1 : 0}
        to={Math.min(current * pageSize, rows.length)}
        noun="students"
        onPage={setPage}
        onPageSize={(value) => reset(() => setPageSize(value))}
      />
    </section>
  );
}
