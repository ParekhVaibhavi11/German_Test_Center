import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, MoreVertical, Search, X } from 'lucide-react';
import '../shared/styles/directory.css';

export const PAGE_SIZES = [25, 50, 100];

export function pageNumbers(page, pages) {
  if (pages <= 7) return Array.from({ length: pages }, (_, index) => index + 1);
  const start = Math.max(2, Math.min(page - 1, pages - 4));
  const end = Math.min(pages - 1, Math.max(page + 1, 5));
  const items = [1];
  if (start > 2) items.push('gap-start');
  for (let n = start; n <= end; n += 1) items.push(n);
  if (end < pages - 1) items.push('gap-end');
  items.push(pages);
  return items;
}

export const countText = (n, one, many = `${one}s`) =>
  `${Number(n || 0).toLocaleString()} ${Number(n || 0) === 1 ? one : many}`;

export function DirectorySearch({ value, onChange, placeholder }) {
  return (
    <div className="ud-search">
      <Search size={16} aria-hidden="true" />
      <input
        type="search"
        value={value}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
      {!!value && (
        <button
          type="button"
          className="ud-search-clear"
          aria-label="Clear search"
          onClick={() => onChange('')}
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}

export function DirectoryTabs({
  tabs,
  current,
  counts = {},
  onPick,
  ariaLabel = 'Filter tabs',
  sticky = false,
}) {
  return (
    <div className={`ud-tabs${sticky ? ' is-sticky' : ''}`} role="tablist" aria-label={ariaLabel}>
      {tabs.map((tab) => {
        const key = tab.key ?? tab.id;
        const countValue =
          tab.count !== undefined && typeof tab.count === 'number'
            ? tab.count
            : (counts[tab.count ?? key] ?? 0);
        const isCurrent = current === key;
        return (
          <button
            key={key || 'all'}
            type="button"
            role="tab"
            aria-selected={isCurrent}
            className={`ud-tab${isCurrent ? ' is-current' : ''}`}
            onClick={() => onPick(key)}
          >
            <span>{tab.label}</span>
            <span className="ud-tab-count">{Number(countValue).toLocaleString()}</span>
          </button>
        );
      })}
    </div>
  );
}

// Mirrors BFF-IELTS-CBT-1 DirectoryUI.jsx RowMenu: renders via createPortal to document.body
// with fixed viewport coordinates so overflow-x tables never clip dropdown menus.
export function RowMenu({ label, items = [], disabled = false, triggerIcon, triggerLabel }) {
  const [pos, setPos] = useState(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const open = Boolean(pos);
  const actions = items.filter(Boolean);

  useLayoutEffect(() => {
    if (!open || !menuRef.current) return;
    const rect = menuRef.current.getBoundingClientRect();
    const top = Math.max(12, Math.min(pos.top, window.innerHeight - rect.height - 12));
    const left = Math.max(12, Math.min(pos.left, window.innerWidth - rect.width - 12));
    if (Math.abs(top - pos.top) > 0.5 || Math.abs(left - pos.left) > 0.5)
      setPos((previous) => ({ ...previous, top, left }));
  }, [open, pos]);

  useEffect(() => {
    if (!open) return undefined;

    menuRef.current?.querySelector('button:not(:disabled)')?.focus({ preventScroll: true });

    const close = () => setPos(null);
    const onPointerDown = (e) => {
      if (triggerRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return;
      close();
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
        triggerRef.current?.focus();
      }
      if (e.key === 'Tab') {
        close();
        triggerRef.current?.focus();
      }
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
        e.preventDefault();
        const buttons = [...menuRef.current.querySelectorAll('button:not(:disabled)')];
        if (!buttons.length) return;
        const index = buttons.indexOf(document.activeElement);
        const next =
          e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? buttons.length - 1
              : (index + (e.key === 'ArrowUp' ? -1 : 1) + buttons.length) % buttons.length;
        buttons[next].focus({ preventScroll: true });
      }
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', close);
    window.addEventListener('scroll', close, true);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', close, true);
    };
  }, [open]);

  const toggle = () => {
    if (open) return setPos(null);
    const rect = triggerRef.current.getBoundingClientRect();
    const estHeight = actions.reduce(
      (height, item) => height + (item.divider ? 9 : item.hint ? 54 : 38),
      12
    );
    const estWidth = 196;
    const openBelow = window.innerHeight - rect.bottom > estHeight + 12;
    const top = openBelow ? rect.bottom + 4 : Math.max(8, rect.top - estHeight - 4);
    const left = Math.max(8, Math.min(rect.right - estWidth, window.innerWidth - estWidth - 8));
    setPos({ top, left, width: estWidth });
  };

  const menu = open ? (
    <div
      ref={menuRef}
      className="ud-menu is-portal"
      role="menu"
      style={{
        top: pos.top,
        left: pos.left,
        minWidth: pos.width,
        maxWidth: 'calc(100vw - 24px)',
        maxHeight: 'calc(100dvh - 24px)',
        overflowY: 'auto',
      }}
    >
      {actions.map((item) =>
        item.divider ? (
          <hr key={item.key} className="ud-menu-divider" />
        ) : (
          <button
            key={item.key}
            type="button"
            className={`ud-menu-item ${item.danger ? 'is-danger' : ''}`}
            role="menuitem"
            disabled={disabled || item.disabled}
            onClick={() => {
              setPos(null);
              triggerRef.current?.focus({ preventScroll: true });
              item.onPick?.();
            }}
          >
            {item.icon}
            <span className="ud-menu-label">
              {item.label}
              {item.hint && <small>{item.hint}</small>}
            </span>
          </button>
        )
      )}
    </div>
  ) : null;

  return (
    <div className="ud-menu-wrap">
      <button
        ref={triggerRef}
        type="button"
        className="ud-menu-btn"
        aria-label={triggerLabel || (label ? `Actions for ${label}` : 'Row actions')}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled}
        onClick={toggle}
      >
        {triggerIcon || <MoreVertical size={16} />}
      </button>
      {open && (typeof document === 'undefined' ? menu : createPortal(menu, document.body))}
    </div>
  );
}

export function Pagination({
  page,
  pages,
  total,
  pageSize,
  from,
  to,
  noun = 'rows',
  loading = false,
  onPage,
  onPageSize,
  pageSizes = PAGE_SIZES,
}) {
  return (
    <div className={`ud-pager${loading ? ' is-paging' : ''}`}>
      <p className="ud-pager-info">
        {total ? (
          <>
            Showing{' '}
            <b>
              {from.toLocaleString()}–{to.toLocaleString()}
            </b>{' '}
            of <b>{total.toLocaleString()}</b>
          </>
        ) : (
          `No ${noun} to show`
        )}
      </p>
      <div className="ud-pager-controls">
        <label className="ud-rows">
          Rows
          <select
            value={pageSize}
            disabled={pageSizes.length === 1 || !onPageSize}
            onChange={(event) => onPageSize?.(Number(event.target.value))}
          >
            {pageSizes.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
        <div className="ud-pages">
          <button
            type="button"
            className="ud-page-btn"
            disabled={page <= 1}
            aria-label="Previous page"
            onClick={() => onPage(page - 1)}
          >
            <ChevronLeft size={16} />
          </button>
          {pageNumbers(page, pages).map((item) =>
            typeof item === 'number' ? (
              <button
                type="button"
                key={item}
                className={`ud-page-btn${item === page ? ' is-current' : ''}`}
                aria-label={`Page ${item}`}
                aria-current={item === page ? 'page' : undefined}
                onClick={() => onPage(item)}
              >
                {item}
              </button>
            ) : (
              <span className="ud-page-gap" key={item} aria-hidden="true">
                …
              </span>
            )
          )}
          <button
            type="button"
            className="ud-page-btn"
            disabled={page >= pages}
            aria-label="Next page"
            onClick={() => onPage(page + 1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
