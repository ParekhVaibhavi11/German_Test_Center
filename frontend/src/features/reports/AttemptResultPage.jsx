import React from 'react';
import { ChevronLeft, Printer } from 'lucide-react';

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

function getStatusBadge(status) {
  if (status === 'graded') return { label: 'Graded', tone: 'green' };
  if (status === 'pending_review') return { label: 'Pending writing review', tone: 'amber' };
  return { label: 'In progress', tone: 'indigo' };
}

export default function AttemptResultPage({ attempt, onBack }) {
  if (!attempt) return null;
  const badge = getStatusBadge(attempt.status);
  const objScore = Number(attempt.objective_score ?? 0);
  const objMax = Number(attempt.objective_max ?? 0);
  const hasWritingScore = attempt.writing_score !== null && attempt.writing_score !== undefined;

  return (
    <div className="portal-panel printable-result">
      <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        {onBack ? (
          <button
            type="button"
            className="portal-back-btn"
            style={{ color: '#4f46e5', paddingLeft: 0 }}
            onClick={onBack}
          >
            <ChevronLeft size={15} />
            Go to dashboard
          </button>
        ) : (
          <div />
        )}
        <button type="button" className="portal-btn-primary" onClick={() => window.print()}>
          <Printer size={15} />
          Download result (PDF)
        </button>
      </div>

      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">{attempt.paper_name || attempt.paper_id}</h1>
          <p className="portal-page-sub">
            {attempt.student_name ? `${attempt.student_name} • ` : ''}
            {attempt.mode === 'exam' ? 'Scheduled exam' : 'Full practice test'} &bull;{' '}
            {attempt.paper_level || ''}
          </p>
        </div>
        <span className={`portal-badge ${badge.tone}`}>
          <span className="portal-status-dot" />
          {badge.label}
        </span>
      </div>

      <div className="portal-kpi-grid" style={{ marginBottom: 18 }}>
        <div className="portal-kpi-card">
          <div className="portal-user-sub">Objective Score (Listening + Reading)</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 700, marginTop: 6 }}>
            {objScore} / {objMax}
          </div>
        </div>
        <div className="portal-kpi-card">
          <div className="portal-user-sub">Writing Score</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 700, marginTop: 6 }}>
            {hasWritingScore ? `${attempt.writing_score} / ${attempt.writing_max ?? 0}` : 'Pending review'}
          </div>
        </div>
        <div className="portal-kpi-card">
          <div className="portal-user-sub">Timestamps</div>
          <div style={{ fontSize: '0.84rem', fontWeight: 600, marginTop: 6 }}>
            Started: {formatDateTime(attempt.started_at)}
          </div>
          <div style={{ fontSize: '0.84rem', color: '#6b7280', marginTop: 2 }}>
            Submitted: {formatDateTime(attempt.submitted_at)}
          </div>
        </div>
      </div>

      <div className="portal-section-card">
        <div style={{ fontWeight: 600, marginBottom: 6 }}>Teacher Writing Feedback</div>
        <p style={{ margin: 0, color: attempt.writing_feedback ? '#111827' : '#6b7280', fontSize: '0.92rem' }}>
          {attempt.writing_feedback || 'Writing evaluation is pending review by your batch teacher.'}
        </p>
      </div>
    </div>
  );
}
