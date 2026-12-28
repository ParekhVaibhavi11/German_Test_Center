import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { pageNumbers } from '../../../components/DirectoryUI.jsx';
import { matchesAnyGermanSearch, normalizeGermanSearch } from '../../../utils/searchNormalize.js';
import { PAGE_SIZE, PRACTICE_SECTIONS, SECTION_ICON } from '../constants.js';
import { pctOrDash, practiceSummary } from '../utils/historyModel.js';
import { PracticeCard } from './PracticeCard.jsx';

function Pager({ page, pages, from, to, total, onPage }) {
  return (
    <nav className="perf-ph-pager" aria-label="Practice history pages">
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

export function PracticeModules({ staff, subject, bySection, onChoose, onBack, rootRef }) {
  return (
    <div className="perf perf-ph perf-ph-home" ref={rootRef}>
      {onBack && (
        <button type="button" className="perf-ph-back" onClick={onBack}>
          <ChevronLeft size={18} aria-hidden="true" /> All students
        </button>
      )}
      <section className="perf-panel">
        <div className="perf-panel-head">
          <div>
            <h2 className="perf-title">{subject || 'Practice history'}</h2>
            <p className="perf-sub">
              {subject
                ? `Choose a module to see the practice ${subject} has done, with latest and best results.`
                : staff
                  ? 'Choose a module to see the practice your students have done, with latest and best results.'
                  : 'Choose a module to see your practice results. Each module keeps its own history.'}
            </p>
          </div>
        </div>
      </section>

      <div className="perf-ph-picks">
        {PRACTICE_SECTIONS.map(({ key, title, note }) => {
          const list = bySection[key] || [];
          const completed = list.filter((group) => group.latest?.status !== 'in_progress').length;
          const inProgress = list.filter((group) => group.latest?.status === 'in_progress').length;
          const Icon = SECTION_ICON[key];
          return (
            <button
              type="button"
              className="perf-ph-pick"
              data-module={key}
              key={key}
              onClick={() => onChoose(key)}
            >
              <span className="perf-ph-pick-top">
                <span className="perf-ph-pick-icon" aria-hidden="true">
                  <Icon size={22} />
                </span>
                <span className="perf-ph-pick-spacer" />
                {!!inProgress && (
                  <span className="perf-status is-progress">{inProgress} in progress</span>
                )}
                <ChevronRight className="perf-ph-pick-chevron" size={20} aria-hidden="true" />
              </span>
              <span className="perf-ph-pick-title">{title}</span>
              <span className="perf-ph-pick-note">{note}</span>
              <span className="perf-ph-pick-stats">
                <span className="perf-ph-pick-stat">
                  <span>Total tests</span>
                  <b>{list.length}</b>
                </span>
                <span className="perf-ph-pick-stat">
                  <span>Completed</span>
                  <b>{completed}</b>
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function PracticeModulePage({
  section,
  subject,
  groups,
  latestScores,
  staff,
  busy,
  query,
  page,
  onQuery,
  onPage,
  onBack,
  onOpen,
  onResume,
  onRetake,
  rootRef,
}) {
  const toolbar = useRef(null);
  const { key, title, note } = section;
  const Icon = SECTION_ICON[key];

  const term = normalizeGermanSearch(query);
  const shown = term
    ? groups.filter((group) =>
        matchesAnyGermanSearch([group.paperName, group.studentName], term)
      )
    : groups;
  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const pageGroups = shown.slice(start, start + PAGE_SIZE);

  const summary = practiceSummary(groups, latestScores);
  const tiles = [
    { key: 'total', label: 'Total Tests', value: summary.total },
    { key: 'completed', label: 'Completed', value: summary.completed },
    { key: 'progress', label: 'In Progress', value: summary.inProgress },
    { key: 'average', label: 'Average Score', value: pctOrDash(summary.average) },
  ];

  const goTo = (next) => {
    onPage(next);
    toolbar.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  };

  return (
    <div className="perf perf-ph" ref={rootRef}>
      <button type="button" className="perf-ph-back" onClick={onBack}>
        <ChevronLeft size={18} aria-hidden="true" /> Back to all modules
      </button>

      <header className="perf-ph-head">
        <div className="perf-ph-heading perf-ph-title-row">
          <span className="perf-ph-head-icon" data-module={key} aria-hidden="true">
            <Icon size={22} />
          </span>
          <div>
            <h2 className="perf-ph-title">{title}</h2>
            <p className="perf-ph-sub">{subject ? `${subject} · ${note}` : note}</p>
          </div>
        </div>
      </header>

      <dl className="perf-ph-summary">
        {tiles.map((tile) => (
          <div
            className="perf-ph-summary-item"
            data-tone={tile.key === 'progress' && tile.value ? 'progress' : undefined}
            key={tile.key}
          >
            <dt>{tile.label}</dt>
            <dd>{tile.value}</dd>
          </div>
        ))}
      </dl>

      {!!groups.length && (
        <div className="perf-ph-toolbar" ref={toolbar}>
          <p className="perf-ph-count" role="status">
            {term
              ? `${shown.length} of ${groups.length} test${groups.length === 1 ? '' : 's'} match`
              : `${groups.length} test${groups.length === 1 ? '' : 's'}`}
          </p>
          <div className="perf-ph-search" role="search">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              className="perf-ph-search-input"
              value={query}
              onChange={(event) => onQuery(event.target.value)}
              placeholder={staff ? 'Search tests or students' : 'Search tests'}
              aria-label={`Search ${title} practice`}
            />
            {!!term && (
              <button
                type="button"
                className="perf-ph-search-clear"
                aria-label="Clear search"
                onClick={() => onQuery('')}
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>
      )}

      <div className="perf-ph-list">
        {pageGroups.map((group) => (
          <PracticeCard
            key={group.key}
            group={group}
            staff={staff}
            latestOverall={latestScores.get(group.key)}
            busy={busy}
            onOpen={onOpen}
            onResume={onResume}
            onRetake={onRetake}
          />
        ))}

        {!shown.length && (
          <div className="perf-ph-empty">
            <div className="perf-ph-mark" aria-hidden="true">
              {term ? <Search size={19} /> : <Icon size={19} />}
            </div>
            <strong>{term ? 'No matching tests' : `No ${title} practice yet`}</strong>
            <p>
              {term
                ? `No ${title} practice matches your search.`
                : key === 'full'
                  ? 'Full practice papers, with Listening, Reading, Grammar and Writing together, appear here once started.'
                  : `${title} tests practised on their own appear here once started.`}
            </p>
          </div>
        )}
      </div>

      {pages > 1 && (
        <Pager
          page={current}
          pages={pages}
          from={start + 1}
          to={start + pageGroups.length}
          total={shown.length}
          onPage={goTo}
        />
      )}
    </div>
  );
}
