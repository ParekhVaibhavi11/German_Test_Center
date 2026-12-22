import React, { useEffect, useState } from 'react';
import { CheckCircle2, ChevronLeft, PenLine } from 'lucide-react';
import { fetchWritingReviewQueue, gradeAttemptWriting } from '../exam/api/attempts.api.js';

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

export default function WritingReviewView() {
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [score, setScore] = useState('');
  const [maxScore, setMaxScore] = useState('25');
  const [feedback, setFeedback] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadQueue = () => {
    setLoading(true);
    setError('');
    fetchWritingReviewQueue()
      .then((res) => setQueue(res.queue || []))
      .catch((err) => setError(err.response?.data?.error || err.message || 'Failed to load writing queue.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadQueue();
  }, []);

  const openItem = (item) => {
    setSelected(item);
    setScore(item.writing_score ?? '');
    setMaxScore(String(item.writing_max || 25));
    setFeedback(item.writing_feedback || '');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setError('');
    try {
      await gradeAttemptWriting(selected.id, {
        writingScore: Number(score),
        writingMax: Number(maxScore),
        writingFeedback: feedback,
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
      <div className="portal-panel">
        <button
          type="button"
          className="portal-back-btn"
          style={{ color: '#4f46e5', paddingLeft: 0, marginBottom: 10 }}
          onClick={() => setSelected(null)}
        >
          <ChevronLeft size={15} />
          Back to queue
        </button>

        <div className="portal-page-header">
          <div>
            <h1 className="portal-page-title">{selected.student_name}</h1>
            <p className="portal-page-sub">
              {selected.paper_name || selected.paper_id} &bull; {selected.batch_name || 'Practice'} &bull; Submitted{' '}
              {formatDateTime(selected.submitted_at)}
            </p>
          </div>
          <span className={`portal-badge ${selected.status === 'graded' ? 'green' : 'amber'}`}>
            <span className="portal-status-dot" />
            {selected.status === 'graded' ? 'Graded' : 'Pending review'}
          </span>
        </div>

        {error && <div className="auth-alert error">{error}</div>}

        <div className="portal-section-card" style={{ marginBottom: 16 }}>
          <div style={{ fontWeight: 600, marginBottom: 8 }}>Student Writing Response</div>
          <pre
            style={{
              margin: 0,
              whiteSpace: 'pre-wrap',
              fontFamily: 'inherit',
              fontSize: '0.88rem',
              color: '#374151',
              background: '#f8fafc',
              padding: 14,
              borderRadius: 8,
            }}
          >
            {selected.writing_response?.answers
              ? JSON.stringify(selected.writing_response.answers, null, 2)
              : 'No writing response recorded.'}
          </pre>
        </div>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 520 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.85rem', fontWeight: 600 }}>
              Writing score
              <input
                type="number"
                min={0}
                max={Number(maxScore) || 100}
                step="0.5"
                className="portal-input"
                value={score}
                onChange={(e) => setScore(e.target.value)}
                required
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.85rem', fontWeight: 600 }}>
              Out of
              <input
                type="number"
                min={1}
                max={100}
                className="portal-input"
                value={maxScore}
                onChange={(e) => setMaxScore(e.target.value)}
                required
              />
            </label>
          </div>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.85rem', fontWeight: 600 }}>
            Feedback for student
            <textarea
              className="portal-input"
              rows={4}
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
        </form>
      </div>
    );
  }

  return (
    <div className="portal-panel">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Writing review</h1>
          <p className="portal-page-sub">
            Grade pending writing submissions for your assigned batches
          </p>
        </div>
      </div>

      {error && <div className="auth-alert error">{error}</div>}

      <div className="portal-card">
        <table className="portal-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Test</th>
              <th>Batch</th>
              <th>Submitted</th>
              <th>Status</th>
              <th style={{ width: 120 }}></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6}>Loading writing review queue...</td></tr>
            ) : queue.length === 0 ? (
              <tr><td colSpan={6}>No writing submissions awaiting review.</td></tr>
            ) : (
              queue.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{item.student_name}</div>
                    <div style={{ fontSize: '0.78rem', color: '#6b7280' }}>{item.student_email}</div>
                  </td>
                  <td>{item.paper_name || item.paper_id}</td>
                  <td>{item.batch_name || 'Practice'}</td>
                  <td style={{ color: '#6b7280', fontSize: '0.82rem', whiteSpace: 'nowrap' }}>
                    {formatDateTime(item.submitted_at)}
                  </td>
                  <td>
                    <span className={`portal-badge ${item.status === 'graded' ? 'green' : 'amber'}`}>
                      <span className="portal-status-dot" />
                      {item.status === 'graded' ? 'Graded' : 'Pending review'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button type="button" className="portal-btn-logout" onClick={() => openItem(item)}>
                      <PenLine size={14} />
                      {item.status === 'graded' ? 'Edit' : 'Review'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
