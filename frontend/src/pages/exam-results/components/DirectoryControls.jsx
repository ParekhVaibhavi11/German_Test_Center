import React from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { pageItems } from '../../../components/portalModel';

export function Pager({ page, pages, total, noun, onPage }) {
  if (pages <= 1) return null;
  return (
    <div className="perf-ph-pager">
      <p className="perf-ph-pager-info">
        Page <b>{page}</b> of <b>{pages}</b> · <b>{total}</b> {noun}
      </p>
      <div className="perf-ph-pager-controls">
        <button
          type="button"
          className="perf-ph-pager-btn"
          disabled={page === 1}
          onClick={() => onPage(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft size={17} />
        </button>
        {pageItems(page, pages).map((item) =>
          typeof item === 'number' ? (
            <button
              type="button"
              key={item}
              aria-current={item === page ? 'page' : undefined}
              className={`perf-ph-pager-btn${item === page ? ' is-current' : ''}`}
              onClick={() => onPage(item)}
            >
              {item}
            </button>
          ) : (
            <span className="perf-ph-pager-gap" key={item}>
              …
            </span>
          )
        )}
        <button
          type="button"
          className="perf-ph-pager-btn"
          disabled={page === pages}
          onClick={() => onPage(page + 1)}
          aria-label="Next page"
        >
          <ChevronRight size={17} />
        </button>
      </div>
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder, label }) {
  return (
    <div className="perf-ph-search">
      <Search size={16} aria-hidden="true" />
      <input
        type="search"
        className="perf-ph-search-input"
        value={value}
        placeholder={placeholder}
        aria-label={label}
        onChange={(event) => onChange(event.target.value)}
      />
      {value && (
        <button
          type="button"
          className="perf-ph-search-clear"
          onClick={() => onChange('')}
          aria-label="Clear search"
        >
          <X size={13} />
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Screen 1 — the batches a staff member can open.                     */
/* ------------------------------------------------------------------ */
