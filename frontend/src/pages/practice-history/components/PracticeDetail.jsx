import React, { useEffect, useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { dateTimeText } from '../../../components/performanceModel.js';
import ResultDetail from '../../results/components/ResultDetail.jsx';
import { fetchPracticeAttemptDetail } from '../api/historyApi.js';
import { pctOrDash } from '../utils/historyModel.js';
import { Metric } from './Metric.jsx';

export function PracticeDetail({
  group,
  section,
  staff,
  onBack,
  onRefresh,
  rootRef,
  initialReview = false,
}) {
  const completed = group.attempts.filter((a) => a.status !== 'in_progress');
  const [selectedId, setSelectedId] = useState(() => String(group.latestScored?.id || ''));
  const [attemptDetail, setAttemptDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    setLoading(true);
    setError('');
    fetchPracticeAttemptDetail(selectedId)
      .then((data) => {
        if (active) setAttemptDetail(data.attempt);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load practice detail.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedId]);

  if (loading && !attemptDetail) {
    return (
      <div className="perf perf-ph" ref={rootRef}>
        <button type="button" className="perf-ph-back" onClick={onBack}>
          <ChevronLeft size={18} aria-hidden="true" /> Back to {section.title}
        </button>
        <div className="perf-ph-empty">
          <strong>Loading practice detail…</strong>
          <p>One moment.</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="perf perf-ph" ref={rootRef}>
        <button type="button" className="perf-ph-back" onClick={onBack}>
          <ChevronLeft size={18} aria-hidden="true" /> Back to {section.title}
        </button>
        <div className="perf-ph-empty">
          <strong>Could not load practice detail</strong>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  if (attemptDetail) {
    return (
      <div ref={rootRef}>
        {completed.length > 1 && (
          <div className="perf perf-ph" style={{ marginBottom: 12 }}>
            <div className="perf-metrics">
              <Metric label="Attempts" value={group.count} />
              <Metric label="Best score" value={pctOrDash(group.best)} />
              <div className="perf-metric">
                <div className="perf-metric-label">Attempt</div>
                <select
                  value={selectedId}
                  onChange={(e) => setSelectedId(e.target.value)}
                  aria-label="Select attempt"
                  style={{ marginTop: 4, padding: '6px 10px', borderRadius: 8 }}
                >
                  {completed.map((a, idx) => (
                    <option key={a.id} value={String(a.id)}>
                      Attempt #{completed.length - idx} · {dateTimeText(a.submitted_at || a.started_at)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}
        <ResultDetail
          attempt={attemptDetail}
          initialTab={section.key === 'full' ? 'overview' : section.key}
          allowReview={!staff}
          initialReview={initialReview}
          staff={staff}
          onGraded={onRefresh}
          backLabel={`Back to ${section.title}`}
          onBack={onBack}
        />
      </div>
    );
  }

  return null;
}
