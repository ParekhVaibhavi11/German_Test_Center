import React from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  FileText,
  PlayCircle,
  RefreshCw,
  Users2,
} from 'lucide-react';
import { MODULES, dateText } from '../../../components/performanceModel.js';
import { SECTION_ICON } from '../constants.js';
import { attemptModuleScores, pctOrDash } from '../utils/historyModel.js';

export function PracticeCard({
  group,
  staff,
  latestOverall,
  busy,
  onOpen,
  onResume,
  onRetake,
}) {
  const { latest, latestScored, kind, paperName, studentName, best, count } = group;
  const full = kind === 'full';
  const inProgress = latest?.status === 'in_progress';
  const Icon = SECTION_ICON[kind] || FileText;
  const moduleScores = latestScored ? attemptModuleScores(latestScored) : {};
  const showScores = full && Boolean(latestScored);

  return (
    <article className={`perf-ph-card${full ? ' is-full' : ''}${showScores ? ' has-scores' : ''}`}>
      <div className="perf-ph-mark" data-module={kind} aria-hidden="true">
        <Icon size={19} />
      </div>

      <div className="perf-ph-id">
        <div className="perf-ph-name-row">
          <h3 className="perf-ph-name">{paperName}</h3>
          {inProgress && <span className="perf-status is-progress">In progress</span>}
        </div>
        {staff && studentName && (
          <div className="perf-ph-meta">
            <span className="perf-ph-student">
              <Users2 size={13} aria-hidden="true" /> {studentName}
            </span>
          </div>
        )}
      </div>

      <dl className="perf-ph-stats">
        {!full && (
          <div className="perf-ph-stat is-primary">
            <dt>Latest</dt>
            <dd className={latestOverall === null ? 'is-empty' : undefined}>
              {pctOrDash(latestOverall)}
            </dd>
          </div>
        )}
        <div className="perf-ph-stat">
          <dt>Best</dt>
          <dd className={best === null ? 'is-empty' : undefined}>{pctOrDash(best)}</dd>
          {full && best !== null && <small>overall</small>}
        </div>
        <div className="perf-ph-stat">
          <dt>Attempts</dt>
          <dd>{count}</dd>
        </div>
      </dl>

      {showScores && (
        <div className="perf-ph-scores">
          <p className="perf-ph-scores-label">Latest result</p>
          <ul className="perf-ph-modules" aria-label="Latest result by module">
            {MODULES.map(({ key, label }) => {
              const val = moduleScores[key];
              return (
                <li className="perf-ph-module" data-module={key} key={key}>
                  <span className="perf-ph-module-label">{label}</span>
                  <b className={val !== null && val !== undefined ? undefined : 'is-empty'}>
                    {pctOrDash(val)}
                  </b>
                </li>
              );
            })}
            <li className="perf-ph-module is-overall">
              <span className="perf-ph-module-label">Overall</span>
              <b className={latestOverall === null ? 'is-empty' : undefined}>
                {pctOrDash(latestOverall)}
              </b>
            </li>
          </ul>
        </div>
      )}

      <div className="perf-ph-foot">
        <p className="perf-ph-when">
          <CalendarDays size={14} aria-hidden="true" /> Last attempted ·{' '}
          <time dateTime={latest?.started_at}>{dateText(latest?.started_at)}</time>
        </p>
        <div className="perf-ph-actions">
          {!staff && latestScored && (
            <button
              type="button"
              className="perf-btn perf-ph-btn is-primary"
              disabled={busy}
              onClick={() => onOpen(group.key, true)}
            >
              <BookOpen size={15} /> Review paper
            </button>
          )}
          {latestScored && (
            <button
              type="button"
              className="perf-btn perf-ph-btn is-quiet"
              disabled={busy}
              onClick={() => onOpen(group.key)}
            >
              <BarChart3 size={15} /> View result
            </button>
          )}
          {inProgress && !staff && onResume && (
            <button
              type="button"
              className="perf-btn perf-ph-btn is-primary"
              disabled={busy}
              onClick={() => onResume(latest)}
            >
              <PlayCircle size={15} /> Resume
            </button>
          )}
          {!staff && !inProgress && onRetake && (
            <button
              type="button"
              className="perf-btn perf-ph-btn is-primary"
              disabled={busy}
              onClick={() => onRetake(group)}
            >
              <RefreshCw size={15} /> Reattempt
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
