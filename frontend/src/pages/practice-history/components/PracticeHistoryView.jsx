import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Layers,
  PenLine,
  SpellCheck,
} from 'lucide-react';
import { BrowseScreen } from '../../../components/PortalBrowse.jsx';
import { dateTimeText, groupPracticeAttempts } from '../../../components/performanceModel.js';
import ResourceState from '../../../components/ResourceState.jsx';
import { useAsyncResource } from '../../../hooks/useAsyncResource.js';
import { fetchAttemptsHistory, fetchAttemptDetail } from '../../../shared/api/attempts.api.js';
import ResultDetail from '../../results/components/ResultDetail.jsx';

const SECTIONS = [
  { key: 'full', label: 'Full practice', Icon: Layers },
  { key: 'listening', label: 'Listening', Icon: Headphones },
  { key: 'reading', label: 'Reading', Icon: BookOpen },
  { key: 'grammar', label: 'Grammar', Icon: SpellCheck },
  { key: 'writing', label: 'Writing', Icon: PenLine },
];

export function PracticeHistoryView({ role, batch, student, onBack }) {
  const [section, setSection] = useState(null);
  const [paper, setPaper] = useState(null);
  const [detail, setDetail] = useState(null);
  const [month, setMonth] = useState('');
  const [term, setTerm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const generation = useRef(0);
  useEffect(
    () => () => {
      generation.current += 1;
    },
    []
  );
  const resource = useAsyncResource(
    () =>
      fetchAttemptsHistory({
        batchId: batch?.id,
        studentId: student?.id,
        mode: role === 'admin' ? 'exam' : 'practice',
        month,
      }),
    [batch?.id, student?.id, month, role]
  );
  const groups = groupPracticeAttempts(resource.data?.attempts || []);
  const open = async (attempt) => {
    const current = ++generation.current;
    setBusy(true);
    setError('');
    try {
      const data = await fetchAttemptDetail(attempt.id);
      if (current === generation.current) setDetail(data.attempt);
    } catch (failure) {
      if (current === generation.current) setError(failure.message);
    } finally {
      if (current === generation.current) setBusy(false);
    }
  };
  if (detail)
    return (
      <ResultDetail
        attempt={detail}
        initialTab={section?.key === 'full' ? 'overview' : section?.key}
        allowReview={role === 'student'}
        backLabel="Back to history"
        onBack={() => setDetail(null)}
      />
    );
  const back = () => {
    generation.current += 1;
    setBusy(false);
    setError('');
    setTerm('');
    if (paper) setPaper(null);
    else if (section) setSection(null);
    else onBack?.();
  };
  const heading = student?.name || student?.studentName || student?.username;
  const filtered = paper
    ? paper.attempts.filter((attempt) =>
        `${attempt.status} ${dateTimeText(attempt.started_at)}`
          .toLowerCase()
          .includes(term.toLowerCase())
      )
    : groups.filter((group) => group.name.toLowerCase().includes(term.toLowerCase()));
  return (
    <div className="perf perf-ph">
      {(onBack || section) && (
        <button type="button" className="perf-ph-back" onClick={back}>
          <ChevronLeft size={18} />
          {paper ? 'All papers' : section ? 'All modules' : 'All students'}
        </button>
      )}
      <div className="perf-contract-note">
        {role === 'admin'
          ? 'Admin history contains scheduled exams. Practice history is unavailable for this role.'
          : 'Showing up to 300 returned attempts. Open a paper for its recorded module results.'}
      </div>
      <label className="perf-period-filter">
        Month{' '}
        <input
          aria-label="History month"
          type="month"
          value={month}
          onChange={(event) => {
            setMonth(event.target.value);
            setPaper(null);
          }}
        />
      </label>
      <ResourceState resource={resource} noun="history" />
      {error && <p role="alert">{error}</p>}
      {!resource.loading &&
        !resource.error &&
        (!section ? (
          <>
            <header className="perf-ph-head">
              <div>
                <h2 className="perf-ph-title">
                  {heading ? `${heading} · ` : ''}
                  {role === 'admin' ? 'Exam history' : 'Practice history'}
                </h2>
                <p className="perf-ph-sub">
                  Choose a module, then a paper to inspect its saved results. Module totals are
                  unavailable in the history response.
                </p>
              </div>
            </header>
            <div className="perf-module-grid">
              {(role === 'admin' ? [SECTIONS[0]] : SECTIONS).map(({ key, label, Icon }) => (
                <article key={key} className="perf-ph-card" data-module={key}>
                  <div className="perf-ph-mark">
                    <Icon size={20} />
                  </div>
                  <div className="perf-ph-id">
                    <h3 className="perf-ph-name">{role === 'admin' ? 'Scheduled exams' : label}</h3>
                    <p className="perf-ph-meta">
                      {key === 'full'
                        ? `${groups.length} returned papers`
                        : 'Open a saved paper to view recorded answers'}
                    </p>
                  </div>
                  <div className="perf-ph-foot">
                    <button
                      type="button"
                      className="perf-btn perf-ph-btn is-primary"
                      onClick={() => {
                        setSection({ key, label });
                        setTerm('');
                      }}
                    >
                      View papers <ChevronRight size={15} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        ) : (
          <BrowseScreen
            title={paper?.name || section.label}
            sub={heading || 'Your saved attempts'}
            rows={filtered}
            keyOf={(row) => row.key || row.id}
            term={term}
            onTerm={setTerm}
            placeholder={paper ? 'Search attempts' : 'Search papers'}
            count={`${filtered.length} ${paper ? 'attempts' : 'papers'} in returned history`}
            empty={
              <div className="perf-ph-empty">
                <strong>No saved attempts found</strong>
              </div>
            }
          >
            {(row, key) => (
              <article key={key} className="perf-ph-card">
                <div className="perf-ph-mark" data-module={section.key}>
                  <Layers size={20} />
                </div>
                <div className="perf-ph-id">
                  <h3 className="perf-ph-name">
                    {paper ? dateTimeText(row.submitted_at || row.started_at) : row.name}
                  </h3>
                  <p className="perf-ph-meta">
                    {paper ? row.status?.replaceAll('_', ' ') : `${row.attempts.length} attempts`}
                  </p>
                </div>
                <div className="perf-ph-foot">
                  <p className="perf-ph-when">
                    {paper
                      ? `Objective ${row.objective_score ?? '—'} / ${row.objective_max ?? '—'}`
                      : `Last attempt ${dateTimeText(row.attempts[0]?.submitted_at || row.attempts[0]?.started_at)}`}
                  </p>
                  <button
                    type="button"
                    className="perf-btn perf-ph-btn is-primary"
                    disabled={busy}
                    onClick={() => (paper ? open(row) : (setPaper(row), setTerm('')))}
                  >
                    {paper ? 'View result' : 'View attempts'}
                    <ChevronRight size={15} />
                  </button>
                </div>
              </article>
            )}
          </BrowseScreen>
        ))}
    </div>
  );
}
