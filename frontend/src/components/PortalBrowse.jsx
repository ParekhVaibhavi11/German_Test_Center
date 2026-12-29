import React, { useEffect, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Layers,
  Search,
  Users2,
  X,
} from 'lucide-react';
import { dateText } from './performanceModel';
import { pageNumbers } from './DirectoryUI';

import '../shared/styles/performance.css';

/* ------------------------------------------------------------------ */
/* Batch, then student — the two screens a teacher or admin walks       */
/* through before any one student's work is shown. Practice history and */
/* Analysis both start here, so the drill-down exists once: only the     */
/* wording and the per-student figures differ between them.             */
/* ------------------------------------------------------------------ */

// Tests per page, so a large batch never becomes one endless scroll.
export const BROWSE_PAGE_SIZE = 12;

export { pageNumbers };

const bandOrDash = (band) =>
  band === null || band === undefined ? '—' : `${Number(band).toFixed(1)}%`;

function BrowseSearch({ value, onChange, placeholder }) {
  return (
    <div className="perf-ph-search" role="search">
      <Search size={16} aria-hidden="true" />
      <input
        type="search"
        className="perf-ph-search-input"
        value={value}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
      {!!value && (
        <button
          type="button"
          className="perf-ph-search-clear"
          aria-label="Clear search"
          onClick={() => onChange('')}
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}

function BrowsePager({ page, pages, from, to, total, onPage }) {
  return (
    <nav className="perf-ph-pager" aria-label="Pages">
      <p className="perf-ph-pager-info">
        Showing{' '}
        <b>
          {from}–{to}
        </b>{' '}
        of {total}
      </p>
      <div className="perf-ph-pager-controls">
        <button
          type="button"
          className="perf-ph-pager-btn"
          disabled={page <= 1}
          aria-label="Previous page"
          onClick={() => onPage(page - 1)}
        >
          <ChevronLeft size={17} />
        </button>
        {pageNumbers(page, pages).map((item) =>
          typeof item === 'number' ? (
            <button
              type="button"
              key={item}
              className={`perf-ph-pager-btn${item === page ? ' is-current' : ''}`}
              aria-label={`Page ${item}`}
              aria-current={item === page ? 'page' : undefined}
              onClick={() => onPage(item)}
            >
              {item}
            </button>
          ) : (
            <span key={item} className="perf-ph-pager-gap" aria-hidden="true">
              …
            </span>
          )
        )}
        <button
          type="button"
          className="perf-ph-pager-btn"
          disabled={page >= pages}
          aria-label="Next page"
          onClick={() => onPage(page + 1)}
        >
          <ChevronRight size={17} />
        </button>
      </div>
    </nav>
  );
}

// One paged, searchable list serves both screens: the cards differ, the framing does
// not. Paging resets whenever the search term changes.
// `pager`, when given, means the rows are already one page from the server; otherwise the
// rows are the whole (small, bounded) list and are paged here.
export function BrowseScreen({
  title,
  sub,
  count,
  rows,
  keyOf,
  term,
  onTerm,
  placeholder,
  empty,
  onBack,
  backLabel,
  children,
  rootRef,
  pager = null,
}) {
  const [page, setPage] = useState(1);
  const pages = pager ? pager.pages : Math.max(1, Math.ceil(rows.length / BROWSE_PAGE_SIZE));
  const current = pager ? pager.page : Math.min(page, pages);
  const start = pager ? pager.from - 1 : (current - 1) * BROWSE_PAGE_SIZE;
  const shown = pager ? rows : rows.slice(start, start + BROWSE_PAGE_SIZE);
  const total = pager ? pager.total : rows.length;
  useEffect(() => {
    setPage(1);
  }, [term]);

  return (
    <div className="perf perf-ph perf-ex" ref={rootRef}>
      {onBack && (
        <button type="button" className="perf-ph-back" onClick={onBack}>
          <ChevronLeft size={18} aria-hidden="true" /> {backLabel}
        </button>
      )}

      <header className="perf-ph-head">
        <div className="perf-ph-heading">
          <h2 className="perf-ph-title">{title}</h2>
          <p className="perf-ph-sub">{sub}</p>
        </div>
        <BrowseSearch value={term} onChange={onTerm} placeholder={placeholder} />
      </header>

      <div className="perf-ph-toolbar">
        <p className="perf-ph-count" role="status">
          {count}
        </p>
      </div>

      <div className="perf-ph-list">
        {shown.map((row) => children(row, keyOf(row)))}
        {!rows.length && empty}
      </div>

      {pages > 1 && (
        <BrowsePager
          page={current}
          pages={pages}
          from={start + 1}
          to={start + shown.length}
          total={total}
          onPage={pager ? pager.onPage : setPage}
        />
      )}
    </div>
  );
}

/* Screen 1 — the batches this staff member can open. A batch card names the batch and
   counts its students: per-student figures belong to the screen below it. */
export function BatchPicker({
  rows,
  term,
  onTerm,
  onOpen,
  title,
  sub,
  action = 'View students',
  rootRef,
  pager = null,
  loading = false,
}) {
  const validRows = rows.filter((row) => row?.batch);
  const total = pager ? pager.total : validRows.length;
  return (
    <BrowseScreen
      rootRef={rootRef}
      rows={validRows}
      keyOf={(row) => row.batch?.id}
      term={term}
      onTerm={onTerm}
      pager={pager}
      title={title}
      sub={sub}
      count={
        loading && !rows.length ? 'Loading batches…' : `${total} batch${total === 1 ? '' : 'es'}`
      }
      placeholder="Search batches"
      empty={
        <div className="perf-ph-empty">
          <div className="perf-ph-mark" aria-hidden="true">
            <Layers size={19} />
          </div>
          <strong>{term ? 'No batch matches that search' : 'No batches yet'}</strong>
          <p>
            {term ? 'Try a different batch name.' : 'The batches you are assigned to appear here.'}
          </p>
        </div>
      }
    >
      {(row, key) => (
        <article className="perf-ph-card perf-ph-card-browse" key={key}>
          <div className="perf-ph-mark" data-module="reading" aria-hidden="true">
            <Layers size={19} />
          </div>

          <div className="perf-ph-id">
            <div className="perf-ph-name-row">
              <h3 className="perf-ph-name">{row.batch.name}</h3>
              {!row.batch.is_active && <span className="perf-status is-ended">Inactive</span>}
            </div>
            <p className="perf-ph-when">
              <Users2 size={14} aria-hidden="true" /> {row.students} student
              {row.students === 1 ? '' : 's'} in this batch
            </p>
          </div>

          <div className="perf-ph-side">
            <div className="perf-ph-count-badge">
              <span className="perf-ph-badge-label">Students</span>
              <b className="perf-ph-badge-value">{row.students}</b>
            </div>
            <button
              type="button"
              className="perf-btn perf-ph-btn is-primary"
              onClick={() => onOpen(row.batch)}
            >
              {action} <ChevronRight size={15} />
            </button>
          </div>
        </article>
      )}
    </BrowseScreen>
  );
}

/* Screen 2 — the students of one batch. A caller with per-student figures (Practice
   history has them already loaded) passes them on the row; one without simply omits
   them and the card stays a name. */
export function StudentPicker({
  batch,
  rows,
  term,
  onTerm,
  onBack,
  onOpen,
  sub,
  action = 'View practice',
  rootRef,
  loading = false,
}) {
  const validRows = rows.filter((row) => row?.user);
  return (
    <BrowseScreen
      rootRef={rootRef}
      rows={validRows}
      keyOf={(row) => row.user?.id}
      term={term}
      onTerm={onTerm}
      onBack={onBack}
      backLabel="All batches"
      title={batch?.name || 'Students'}
      sub={sub}
      count={
        loading && !validRows.length
          ? 'Loading students…'
          : `${validRows.length} student${validRows.length === 1 ? '' : 's'}`
      }
      placeholder="Search students"
      empty={
        <div className="perf-ph-empty">
          <div className="perf-ph-mark" aria-hidden="true">
            <Users2 size={19} />
          </div>
          <strong>{term ? 'No student matches that search' : 'No students in this batch'}</strong>
          <p>
            {term
              ? 'Try a different name.'
              : 'Students appear here once they are enrolled in this batch.'}
          </p>
        </div>
      }
    >
      {(row, key) => {
        const counted = row.tests !== undefined;
        return (
          <article className="perf-ph-card" key={key}>
            <div className="perf-ph-mark" data-module="full" aria-hidden="true">
              <GraduationCap size={19} />
            </div>

            <div className="perf-ph-id">
              <div className="perf-ph-name-row">
                <h3 className="perf-ph-name">
                  {row.user.studentName || row.user.name || row.user.username}
                </h3>
                {!!row.inProgress && (
                  <span className="perf-status is-progress">{row.inProgress} in progress</span>
                )}
              </div>
              <div className="perf-ph-meta">
                <span>
                  <Users2 size={13} aria-hidden="true" /> {row.user.username || row.user.email}
                </span>
                {!!row.lastAt && (
                  <span>
                    <CalendarDays size={13} aria-hidden="true" /> Last practised{' '}
                    {dateText(row.lastAt)}
                  </span>
                )}
              </div>
            </div>

            {counted && (
              <dl className="perf-ph-stats">
                <div className="perf-ph-stat is-primary">
                  <dt>Tests</dt>
                  <dd className={row.tests ? undefined : 'is-empty'}>{row.tests}</dd>
                </div>
                <div className="perf-ph-stat">
                  <dt>Completed</dt>
                  <dd className={row.completed ? undefined : 'is-empty'}>{row.completed}</dd>
                </div>
                <div className="perf-ph-stat">
                  <dt>Average</dt>
                  <dd className={row.average === null ? 'is-empty' : undefined}>
                    {bandOrDash(row.average)}
                  </dd>
                </div>
              </dl>
            )}

            <div className="perf-ph-foot">
              <p className="perf-ph-when">
                <CalendarDays size={14} aria-hidden="true" />{' '}
                {counted
                  ? row.tests
                    ? `${row.tests} test${row.tests === 1 ? '' : 's'} practised`
                    : 'No practice yet'
                  : row.user.enrollment?.batch_name || batch?.name || 'Enrolled student'}
              </p>
              <div className="perf-ph-actions">
                <button
                  type="button"
                  className="perf-btn perf-ph-btn is-primary"
                  onClick={() => onOpen(row.user)}
                >
                  {action} <ChevronRight size={15} />
                </button>
              </div>
            </div>
          </article>
        );
      }}
    </BrowseScreen>
  );
}

// Rows for the two pickers, built from data the dashboard has already loaded.
