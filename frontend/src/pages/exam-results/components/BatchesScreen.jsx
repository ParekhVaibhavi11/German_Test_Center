import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronRight, ClipboardList, Layers } from 'lucide-react';
import { dateText } from '../../../components/performanceModel';
import { Pager, SearchBox } from './DirectoryControls';
import { matches } from '../utils/resultDisplay';
import { PRACTICE_PAGE_SIZE as PAGE_SIZE } from '../../../components/portalModel';

export function BatchCard({ batch, busy, onOpen }) {
  return (
    <article className="perf-ph-card">
      <div className="perf-ph-mark" data-module="reading" aria-hidden="true">
        <Layers size={19} />
      </div>

      <div className="perf-ph-id">
        <div className="perf-ph-name-row">
          <h3 className="perf-ph-name">{batch.name}</h3>
          {!batch.is_active && <span className="perf-status is-ended">Inactive</span>}
        </div>
        <div className="perf-ph-meta">
          <span>
            <CalendarDays size={13} aria-hidden="true" /> Last exam {dateText(batch.latest_exam_at)}
          </span>
        </div>
      </div>

      <dl className="perf-ph-stats">
        <div className="perf-ph-stat">
          <dt>Exams</dt>
          <dd>{batch.exams}</dd>
        </div>
        <div className="perf-ph-stat">
          <dt>Students</dt>
          <dd>{batch.students}</dd>
        </div>
        <div className="perf-ph-stat">
          <dt>Pending</dt>
          <dd className={batch.pending ? undefined : 'is-empty'}>{batch.pending}</dd>
        </div>
      </dl>

      <div className="perf-ph-foot">
        <p className="perf-ph-when">
          <ClipboardList size={14} aria-hidden="true" />
          {batch.exams} exam{batch.exams === 1 ? '' : 's'} recorded
        </p>
        <div className="perf-ph-actions">
          <button
            type="button"
            className="perf-btn perf-ph-btn is-primary"
            disabled={busy}
            onClick={() => onOpen(batch)}
          >
            View exams <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </article>
  );
}

export function BatchesScreen({ batches, busy, loaded, onOpen, server = null }) {
  const [localQuery, setLocalQuery] = useState('');
  const [localPage, setPage] = useState(1);
  const query = server ? server.query : localQuery,
    setQuery = server ? server.setQuery : setLocalQuery;
  const term = query.trim().toLowerCase();

  const filtered = useMemo(
    () => (server || !term ? batches : batches.filter((batch) => matches(batch.name, term))),
    [batches, term, server]
  );
  const total = server ? server.pager.total : filtered.length;
  const pages = server ? server.pager.pages : Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = server ? server.pager.page : Math.min(localPage, pages);
  const shown = server ? filtered : filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  useEffect(() => {
    setPage(1);
  }, [term]);
  if (server) loaded = !server.loading;

  return (
    <div className="perf perf-ph perf-ex">
      <div className="perf-ph-head">
        <div className="perf-ph-heading">
          <h2 className="perf-ph-title">Results</h2>
          <p className="perf-ph-sub">
            Choose a batch, then the exam whose results you want to see.
          </p>
        </div>
        <SearchBox
          value={query}
          onChange={setQuery}
          placeholder="Search batches"
          label="Search batches"
        />
      </div>

      <div className="perf-ph-toolbar">
        <p className="perf-ph-count">
          {total} batch{total === 1 ? '' : 'es'}
        </p>
      </div>

      <div className="perf-ph-list">
        {shown.map((batch) => (
          <BatchCard key={batch.id} batch={batch} busy={busy} onOpen={onOpen} />
        ))}
        {!filtered.length && (
          <div className="perf-ph-empty">
            <div className="perf-ph-mark" aria-hidden="true">
              <Layers size={19} />
            </div>
            <strong>
              {loaded === false
                ? 'Loading batches…'
                : term
                  ? 'No batch matches that search'
                  : 'No exam results yet'}
            </strong>
            <p>
              {term
                ? 'Try a different batch name.'
                : 'A batch appears here once one of its scheduled exams has started.'}
            </p>
          </div>
        )}
      </div>

      <Pager
        page={current}
        pages={pages}
        total={total}
        noun="batches"
        onPage={server ? server.pager.onPage : setPage}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Screen 1 — every exam session, newest first.                        */
/* ------------------------------------------------------------------ */
