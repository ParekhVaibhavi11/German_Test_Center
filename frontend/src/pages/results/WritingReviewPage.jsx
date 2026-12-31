import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ChevronLeft, PenLine } from 'lucide-react';
import { countText, DirectorySearch, Pagination } from '../../components/DirectoryUI.jsx';
import { useDebouncedSearch } from '../../hooks/useDebounce.js';
import { isAbortError } from '../../shared/api/errorHandler.js';
import { fetchWritingReviewQueue, gradeAttemptWriting } from '../exam/api/attemptsApi.js';
import { testService } from '../../services/testService.js';
import { acceptedAnswersFor, isCorrect } from '../../utils/report.js';

function formatDateTime(value) {
  if (!value) return '-';
  return new Date(value).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

function normalizeAnswersMap(raw) {
  if (!raw || typeof raw !== 'object') return {};
  const out = {};
  for (const [k, v] of Object.entries(raw)) {
    out[String(k)] = v;
  }
  return out;
}

function buildQuestionItems(item, writingTest) {
  const rawAnswers = item?.writing_response?.answers || {};
  const part1 = normalizeAnswersMap(rawAnswers.part1);
  const letters =
    rawAnswers.letters && typeof rawAnswers.letters === 'object' ? rawAnswers.letters : {};
  const existingMarks = Array.isArray(item?.writing_response?.questionMarks)
    ? item.writing_response.questionMarks
    : [];

  const tasks = Array.isArray(writingTest?.tasks) ? writingTest.tasks : [];
  const items = [];

  if (tasks.length > 0) {
    let freeTextIndex = 0;
    tasks.forEach((task, idx) => {
      const qNum = idx + 1;
      const savedMark =
        existingMarks.find((m) => m.id === (task.id || `q${qNum}`)) || existingMarks[idx];

      if (Array.isArray(task.rows)) {
        const formRows = task.rows
          .filter((r) => r.q != null)
          .map((r) => {
            const qKey = String(r.q);
            const given = String(part1[qKey] ?? '').trim();
            const accepted = acceptedAnswersFor(writingTest?.answerKey?.[qKey]);
            const ok = given ? isCorrect(given, accepted) : false;
            return {
              q: qKey,
              label: r.label || `Field ${qKey}`,
              given,
              correct: accepted.join(' / '),
              ok,
            };
          });
        const autoScore = formRows.filter((r) => r.ok).length;
        const defaultMax = formRows.length || 5;
        items.push({
          id: task.id || `q${qNum}`,
          qLabel: `Q.${qNum}`,
          title: task.title || `Writing Part ${qNum}`,
          type: 'form',
          instruction: task.instruction || '',
          formRows,
          score: savedMark ? String(savedMark.score) : String(autoScore),
          maxScore: savedMark ? String(savedMark.maxScore) : String(defaultMax),
        });
      } else {
        const tId = task.id || `q${qNum}`;
        const rawItems = Array.isArray(task.items)
          ? task.items
          : Array.isArray(task.questions)
            ? task.questions
            : null;
        const structured = task.type === 'structuredWriting' && Boolean(rawItems);
        const text = structured
          ? rawItems
              .map((item, idx) => {
                const qKey = item.q ?? item.id ?? idx + 1;
                const displayNum = item.q ?? idx + 1;
                const answer = String(part1[qKey] ?? '').trim();
                return `${displayNum}. ${item.prompt || ''}\n${answer || '—'}`;
              })
              .join('\n\n')
          : String(letters[tId] ?? (freeTextIndex === 0 ? rawAnswers.part2 : '') ?? '').trim();
        if (!structured) freeTextIndex += 1;
        const defaultMax = task.marks || writingTest?.manualReview?.maxMarks || 10;
        items.push({
          id: tId,
          qLabel: `Q.${qNum}`,
          title: task.title || `Writing Part ${qNum}`,
          type: 'text',
          instruction: task.instruction || '',
          text,
          score: savedMark ? String(savedMark.score) : '',
          maxScore: savedMark ? String(savedMark.maxScore) : String(defaultMax),
        });
      }
    });
    return items;
  }

  // Fallback if writing JSON could not be loaded
  const formRows = Object.entries(part1).map(([k, v]) => ({
    q: k,
    label: `Field ${k}`,
    given: String(v ?? '').trim(),
    correct: '-',
    ok: null,
  }));
  if (formRows.length > 0 || Object.keys(rawAnswers).length === 0) {
    const saved1 = existingMarks[0];
    items.push({
      id: 'q1',
      qLabel: 'Q.1',
      title: 'Schreiben – Teil 1',
      type: 'form',
      instruction: '',
      formRows,
      score: saved1 ? String(saved1.score) : '',
      maxScore: saved1 ? String(saved1.maxScore) : String(formRows.length || 5),
    });
  }

  const letterEntries = Object.entries(letters);
  if (letterEntries.length > 0) {
    letterEntries.forEach(([tId, text], idx) => {
      const qNum = items.length + 1;
      const saved = existingMarks[qNum - 1];
      items.push({
        id: tId,
        qLabel: `Q.${qNum}`,
        title: `Schreiben – Teil ${qNum}`,
        type: 'text',
        instruction: '',
        text: String(text || '').trim(),
        score: saved ? String(saved.score) : '',
        maxScore: saved ? String(saved.maxScore) : '10',
      });
    });
  } else if (rawAnswers.part2 !== undefined) {
    const qNum = items.length + 1;
    const saved = existingMarks[qNum - 1];
    items.push({
      id: 'q2',
      qLabel: `Q.${qNum}`,
      title: `Schreiben – Teil ${qNum}`,
      type: 'text',
      instruction: '',
      text: String(rawAnswers.part2 || '').trim(),
      score: saved ? String(saved.score) : '',
      maxScore: saved ? String(saved.maxScore) : '10',
    });
  }

  return items;
}

export default function WritingReviewView() {
  const [queue, setQueue] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [batchFilter, setBatchFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [pagination, setPagination] = useState({ page: 1, limit: 25, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [loadingPaper, setLoadingPaper] = useState(false);
  const [questionItems, setQuestionItems] = useState([]);
  const [feedback, setFeedback] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [reloadToken, setReloadToken] = useState(0);

  const resetPage = useCallback(() => setPage(1), []);
  const {
    query: search,
    setQuery: setSearch,
    term: debouncedSearch,
    clear: clearSearch,
  } = useDebouncedSearch({ onCommit: resetPage });

  const batchOptions = useMemo(() => {
    const names = new Set(queue.map((i) => i.batch_name).filter(Boolean));
    return Array.from(names).sort();
  }, [queue]);

  const filteredQueue = queue;

  const loadQueue = useCallback(() => setReloadToken((n) => n + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    fetchWritingReviewQueue({
      params: {
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        ...(statusFilter !== 'all' ? { status: statusFilter } : {}),
        ...(batchFilter ? { batch: batchFilter } : {}),
        page,
        limit: pageSize,
      },
      signal: controller.signal,
      skipCache: true,
    })
      .then((res) => {
        if (controller.signal.aborted) return;
        const rows = res.data || res.queue || [];
        setQueue(rows);
        setPagination(
          res.pagination || { page: 1, limit: pageSize, total: rows.length, totalPages: 1 }
        );
      })
      .catch((err) => {
        if (!isAbortError(err) && !controller.signal.aborted) {
          setError(err.response?.data?.error || err.message || 'Failed to load writing queue.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [debouncedSearch, statusFilter, batchFilter, page, pageSize, reloadToken]);

  useEffect(() => {
    const tp = Math.max(1, Number(pagination.totalPages || 1));
    if (page > tp) setPage(tp);
  }, [pagination.totalPages, page]);

  const openItem = async (item) => {
    setSelected(item);
    setFeedback(item.writing_feedback || '');
    setError('');
    setLoadingPaper(true);
    try {
      const bundle = await testService.getTestById(item.paper_id, item.attempt_id ?? item.id);
      setQuestionItems(buildQuestionItems(item, bundle?.writing || null));
    } catch {
      setQuestionItems(buildQuestionItems(item, null));
    } finally {
      setLoadingPaper(false);
    }
  };

  const updateQuestionMark = (idx, field, value) => {
    setQuestionItems((prev) => prev.map((q, i) => (i === idx ? { ...q, [field]: value } : q)));
  };

  const totalScore = questionItems.reduce((sum, q) => sum + (Number(q.score) || 0), 0);
  const totalMax = questionItems.reduce((sum, q) => sum + (Number(q.maxScore) || 0), 0);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setError('');
    try {
      const questionMarks = questionItems.map((q) => ({
        id: q.id,
        label: `${q.qLabel} (${q.title})`,
        score: Number(q.score || 0),
        maxScore: Number(q.maxScore || 0),
      }));
      await gradeAttemptWriting(selected.id, {
        writingScore: totalScore,
        writingMax: totalMax || 1,
        writingFeedback: feedback,
        questionMarks,
      });
      setSelected(null);
      loadQueue();
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to save grade.');
    } finally {
      setSaving(false);
    }
  };

  if (selected) {
    return (
      <div className="portal-panel german-extension writing-review">
        <button
          type="button"
          className="portal-back-btn"
          style={{ color: 'var(--accent-blue)', paddingLeft: 0, marginBottom: 10 }}
          onClick={() => setSelected(null)}
        >
          <ChevronLeft size={15} />
          Back to queue
        </button>

        <div className="portal-page-header">
          <div>
            <h1 className="portal-page-title">{selected.student_name}</h1>
            <p className="portal-page-sub">
              {selected.paper_name || selected.paper_id} &bull; {selected.batch_name || 'Practice'}{' '}
              &bull; Submitted {formatDateTime(selected.submitted_at)}
            </p>
          </div>
          <span className={`portal-badge ${selected.status === 'graded' ? 'green' : 'amber'}`}>
            <span className="portal-status-dot" />
            {selected.status === 'graded' ? 'Graded' : 'Pending review'}
          </span>
        </div>

        {error && <div className="auth-alert error">{error}</div>}

        {loadingPaper ? (
          <div
            className="portal-section-card"
            style={{ color: 'var(--text-muted)', marginBottom: 16 }}
          >
            Loading writing questions and answers...
          </div>
        ) : (
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {questionItems.map((qItem, idx) => (
              <div key={qItem.id} className="portal-section-card">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 10,
                    flexWrap: 'wrap',
                    gap: 8,
                  }}
                >
                  <div>
                    <div
                      style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--text-primary)' }}
                    >
                      {qItem.qLabel} — {qItem.title}
                    </div>
                    {qItem.instruction && (
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        {qItem.instruction}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <label
                      style={{
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        color: 'var(--text-secondary)',
                      }}
                    >
                      Marks:
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={Number(qItem.maxScore) || 100}
                      step="0.5"
                      className="portal-input"
                      style={{ width: 76, padding: '6px 8px' }}
                      value={qItem.score}
                      onChange={(e) => updateQuestionMark(idx, 'score', e.target.value)}
                      required
                    />
                    <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>/</span>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      className="portal-input"
                      style={{ width: 70, padding: '6px 8px' }}
                      value={qItem.maxScore}
                      onChange={(e) => updateQuestionMark(idx, 'maxScore', e.target.value)}
                      required
                    />
                  </div>
                </div>

                {qItem.type === 'form' ? (
                  qItem.formRows.length === 0 ? (
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                      No form answers submitted.
                    </div>
                  ) : (
                    <div style={{ overflowX: 'auto' }}>
                      <table className="ud-table" style={{ fontSize: '0.84rem' }}>
                        <thead>
                          <tr>
                            <th style={{ width: 60 }}>Q#</th>
                            <th>Field</th>
                            <th>Student Answer</th>
                            <th>Accepted Answer</th>
                            <th style={{ width: 100 }}>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {qItem.formRows.map((row) => {
                            const isEmpty = !row.given;
                            const statusLabel =
                              row.ok === true
                                ? 'Correct'
                                : isEmpty
                                  ? 'Empty'
                                  : row.ok === false
                                    ? 'Incorrect'
                                    : 'Recorded';
                            const statusTone =
                              row.ok === true
                                ? 'green'
                                : isEmpty
                                  ? 'gray'
                                  : row.ok === false
                                    ? 'red'
                                    : 'indigo';
                            return (
                              <tr key={row.q}>
                                <td style={{ fontWeight: 700 }}>Q{row.q}</td>
                                <td style={{ color: 'var(--text-secondary)' }}>{row.label}</td>
                                <td
                                  style={{
                                    fontWeight: 600,
                                    color: isEmpty ? '#9ca3af' : '#111827',
                                  }}
                                >
                                  {isEmpty ? <em>Empty</em> : row.given}
                                </td>
                                <td style={{ fontWeight: 600, color: 'var(--text-success)' }}>
                                  {row.correct || '-'}
                                </td>
                                <td>
                                  <span className={`portal-badge ${statusTone}`}>
                                    <span className="portal-status-dot" />
                                    {statusLabel}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )
                ) : (
                  <div
                    style={{
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 8,
                      padding: 14,
                      whiteSpace: 'pre-wrap',
                      fontSize: '0.9rem',
                      color: qItem.text ? '#111827' : '#9ca3af',
                      lineHeight: 1.6,
                    }}
                  >
                    {qItem.text || <em>Empty — no response submitted</em>}
                  </div>
                )}
              </div>
            ))}

            <div
              className="portal-section-card"
              style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                  Total Writing Score
                </div>
                <span className="portal-pill" style={{ fontSize: '0.95rem' }}>
                  {totalScore} / {totalMax}
                </span>
              </div>

              <label
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  fontSize: '0.85rem',
                  fontWeight: 600,
                }}
              >
                Feedback for student
                <textarea
                  className="portal-input"
                  rows={3}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Write constructive feedback..."
                />
              </label>

              <div>
                <button type="submit" className="portal-btn-primary" disabled={saving}>
                  <CheckCircle2 size={15} />
                  {saving ? 'Saving...' : 'Submit grade'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    );
  }

  const filtered = Boolean(search || batchFilter || statusFilter !== 'all');

  return (
    <section className="ud writing-review">
      <header className="ud-head">
        <div className="ud-head-text">
          <h2 className="ud-title">Writing review</h2>
          <p className="ud-sub">
            {countText(pagination.total, 'submission')} · Grade pending writing submissions for
            your assigned batches
          </p>
        </div>
      </header>

      <div className="ud-tabs" role="tablist" aria-label="Submission status">
        {[
          { key: 'all', label: 'All' },
          { key: 'pending_review', label: 'Pending review' },
          { key: 'graded', label: 'Graded' },
        ].map((tabItem) => {
          const isCurrent = statusFilter === tabItem.key;
          return (
            <button
              key={tabItem.key}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              className={`ud-tab${isCurrent ? ' is-current' : ''}`}
              onClick={() => {
                setStatusFilter(tabItem.key);
                setPage(1);
              }}
            >
              <span>{tabItem.label}</span>
              {isCurrent && (
                <span className="ud-tab-count">{Number(pagination.total || 0).toLocaleString()}</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="ud-filters">
        <DirectorySearch
          value={search}
          onChange={setSearch}
          placeholder="Search by student, email, or test"
        />
        <label className="ud-filter-label">
          Batch
          <select
            className="ud-select"
            value={batchFilter}
            onChange={(e) => {
              setBatchFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All batches</option>
            {batchOptions.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </label>
        {filtered && (
          <button
            type="button"
            className="ud-clear"
            onClick={() => {
              clearSearch();
              setBatchFilter('');
              setStatusFilter('all');
              setPage(1);
            }}
          >
            Clear all filters
          </button>
        )}
      </div>

      {error && (
        <div className="ud-error" role="alert">
          {error}{' '}
          <button
            type="button"
            className="secondary-button"
            onClick={loadQueue}
            disabled={loading}
          >
            Retry
          </button>
        </div>
      )}

      <div className="ud-table-wrap">
        <table className="ud-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Test</th>
              <th>Batch</th>
              <th>Submitted</th>
              <th>Status</th>
              <th className="ud-actions-col"></th>
            </tr>
          </thead>
          <tbody>
            {!loading &&
              filteredQueue.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="ud-name-text">{item.student_name}</div>
                    <div className="ud-muted">{item.student_email}</div>
                  </td>
                  <td>{item.paper_name || item.paper_id}</td>
                  <td className="ud-cell-batch">{item.batch_name || 'Practice'}</td>
                  <td className="ud-cell-batch">{formatDateTime(item.submitted_at)}</td>
                  <td className="ud-cell-status">
                    <span
                      className={`portal-badge ${item.status === 'graded' ? 'green' : 'amber'}`}
                    >
                      <span className="portal-status-dot" />
                      {item.status === 'graded' ? 'Graded' : 'Pending review'}
                    </span>
                  </td>
                  <td className="ud-cell-actions">
                    <button
                      type="button"
                      className="portal-btn-logout"
                      onClick={() => openItem(item)}
                    >
                      <PenLine size={14} />
                      {item.status === 'graded' ? 'Edit' : 'Review'}
                    </button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
        {(loading || filteredQueue.length === 0) && (
          <div className="ud-empty" role={loading ? 'status' : undefined}>
            <strong>
              {loading
                ? 'Loading writing review queue…'
                : error
                  ? 'Writing review queue could not be loaded'
                  : filtered
                    ? 'No submissions match these filters'
                    : 'No writing submissions awaiting review'}
            </strong>
            <p>
              {loading
                ? 'One moment.'
                : error
                  ? 'Use Retry to load the queue again.'
                  : filtered
                    ? 'Try another student, test, batch, or status.'
                    : 'Submitted writing tasks will appear here for grading.'}
            </p>
          </div>
        )}
      </div>
      <Pagination
        page={pagination.page}
        pages={pagination.totalPages}
        pageSize={pageSize}
        total={pagination.total}
        from={pagination.total ? (pagination.page - 1) * pagination.limit + 1 : 0}
        to={pagination.total ? (pagination.page - 1) * pagination.limit + queue.length : 0}
        noun="submissions"
        loading={loading}
        onPage={setPage}
        onPageSize={(nextSize) => {
          setPageSize(nextSize);
          setPage(1);
        }}
      />
    </section>
  );
}
