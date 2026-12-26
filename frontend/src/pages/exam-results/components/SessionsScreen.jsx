import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Layers,
  Users2,
} from 'lucide-react';
import { dateTimeText } from '../../../components/performanceModel';
import { Pager, SearchBox } from './DirectoryControls';
import { OWN_STATUS, matches } from '../utils/resultDisplay';
import { PRACTICE_PAGE_SIZE as PAGE_SIZE } from '../../../components/portalModel';

export function SessionCard({ session, staff, busy, onOpen }) {
  const own = OWN_STATUS[session.own_status] || OWN_STATUS.absent;
  return (
    <article className={`perf-ph-card${staff ? '' : ' is-plain'}`}>
      <div className="perf-ph-mark" data-module="full" aria-hidden="true">
        <ClipboardList size={19} />
      </div>

      <div className="perf-ph-id">
        <div className="perf-ph-name-row">
          <h3 className="perf-ph-name">{session.test_name || session.test_id}</h3>
          {!staff && <span className={`perf-status is-${own.key}`}>{own.label}</span>}
        </div>
        <div className="perf-ph-meta">
          <span>
            <Users2 size={13} aria-hidden="true" /> {session.batch_name}
          </span>
          <span>
            <CalendarDays size={13} aria-hidden="true" /> {dateTimeText(session.starts_at)}
          </span>
        </div>
      </div>

      {staff && (
        <dl className="perf-ph-stats">
          <div className="perf-ph-stat">
            <dt>Students</dt>
            <dd>{session.total_students}</dd>
          </div>
          <div className="perf-ph-stat">
            <dt>Completed</dt>
            <dd>{session.completed}</dd>
          </div>
          <div className="perf-ph-stat">
            <dt>Pending</dt>
            <dd className={session.pending ? undefined : 'is-empty'}>{session.pending}</dd>
          </div>
        </dl>
      )}

      <div className="perf-ph-foot">
        <p className="perf-ph-when">
          <CalendarDays size={14} aria-hidden="true" />
          <time dateTime={session.starts_at}>{dateTimeText(session.starts_at)}</time>
        </p>
        <div className="perf-ph-actions">
          <button
            type="button"
            className="perf-btn perf-ph-btn is-primary"
            disabled={busy}
            onClick={() => onOpen(session)}
          >
            {staff ? 'View results' : 'View result'} <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </article>
  );
}

export function SessionsScreen({
  sessions,
  staff,
  busy,
  loaded,
  onOpen,
  scope,
  onBack,
  server = null,
}) {
  const [localQuery, setLocalQuery] = useState('');
  const [localPage, setPage] = useState(1);
  const query = server ? server.query : localQuery,
    setQuery = server ? server.setQuery : setLocalQuery;
  const term = query.trim().toLowerCase();

  const filtered = useMemo(
    () =>
      server || !term
        ? sessions
        : sessions.filter(
            (session) =>
              matches(session.test_name, term) ||
              matches(session.test_id, term) ||
              matches(session.batch_name, term)
          ),
    [sessions, term, server]
  );

  const total = server ? server.pager.total : filtered.length;
  const pages = server ? server.pager.pages : Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = server ? server.pager.page : Math.min(localPage, pages);
  const shown = server ? filtered : filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  useEffect(() => {
    setPage(1);
  }, [term]);
  if (server) loaded = !server.loading;
  const error = server?.error;

  // Under a batch the batch is the title; a student shortcut names the student instead.
  const title = scope?.batchName || scope?.studentName || 'Results';
  const subtitle = scope?.batchName
    ? 'Exams this batch has sat. Open one to see its students and their results.'
    : scope?.studentName
      ? 'Exams this student has sat. Open one to see their result.'
      : staff
        ? 'Scheduled exams that have taken place. Open one to see how its students performed.'
        : 'Your scheduled exams. Open one to see your result for that exam.';

  return (
    <div className="perf perf-ph perf-ex">
      {onBack && (
        <button type="button" className="perf-ph-back" onClick={onBack}>
          <ChevronLeft size={17} /> All batches
        </button>
      )}

      <div className="perf-ph-head">
        <div className="perf-ph-heading">
          <div className="perf-ph-title-row">
            {scope?.batchName && (
              <div className="perf-ph-head-icon" data-module="reading" aria-hidden="true">
                <Layers size={22} />
              </div>
            )}
            <h2 className="perf-ph-title">{title}</h2>
          </div>
          <p className="perf-ph-sub">{subtitle}</p>
        </div>
        <SearchBox
          value={query}
          onChange={setQuery}
          placeholder="Search exams"
          label="Search exam sessions"
        />
      </div>

      <div className="perf-ph-toolbar">
        {loaded !== false && !error && (
          <p className="perf-ph-count">
            {total} exam{total === 1 ? '' : 's'}
          </p>
        )}
      </div>

      {error && <p role="alert">Could not load exam results. {error}</p>}
      <div className="perf-ph-list">
        {shown.map((session) => (
          <SessionCard
            key={session.id}
            session={session}
            staff={staff}
            busy={busy}
            onOpen={onOpen}
          />
        ))}
        {!error && !filtered.length && (
          <div className="perf-ph-empty">
            <div className="perf-ph-mark" aria-hidden="true">
              <ClipboardList size={19} />
            </div>
            <strong>
              {loaded === false
                ? 'Loading exams…'
                : term
                  ? 'No exam matches that search'
                  : 'No exam results yet'}
            </strong>
            <p>
              {term
                ? 'Try a different paper name or batch.'
                : 'An exam appears here once its scheduled start time has passed.'}
            </p>
          </div>
        )}
      </div>

      <Pager
        page={current}
        pages={pages}
        total={total}
        noun="exams"
        onPage={server ? server.pager.onPage : setPage}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Screen 2 — the students who sat one exam session.                   */
/* ------------------------------------------------------------------ */
