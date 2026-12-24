import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MoreVertical, Search, X } from 'lucide-react';
import '../shared/styles/directory.css';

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

export function DirectoryTabs({ tabs, current, counts = {}, onPick, ariaLabel = 'Filter tabs' }) {
  return (
    <div className="ud-tabs" role="tablist" aria-label={ariaLabel}>
      {tabs.map((tab) => {
        const key = tab.key ?? tab.id;
        const countValue = tab.count !== undefined && typeof tab.count === 'number'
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
export function RowMenu({ label, items = [], disabled = false }) {
  const [pos, setPos] = useState(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const open = Boolean(pos);
  const actions = items.filter(Boolean);

  useEffect(() => {
    if (!open) return undefined;

    const close = () => setPos(null);
    const onPointerDown = (e) => {
      if (triggerRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return;
      close();
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        close();
        triggerRef.current?.focus();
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
    const estHeight = actions.length * 40 + 14;
    const estWidth = 204;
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
      style={{ top: pos.top, left: pos.left, minWidth: pos.width }}
    >
      {actions.map((item) => (
        <button
          key={item.key}
          type="button"
          className={`ud-menu-item ${item.danger ? 'is-danger' : ''}`}
          role="menuitem"
          disabled={disabled || item.disabled}
          onClick={() => {
            setPos(null);
            item.onPick?.();
          }}
        >
          {item.icon}
          <span>{item.label}</span>
        </button>
      ))}
    </div>
  ) : null;

  return (
    <div className="ud-menu-wrap">
      <button
        ref={triggerRef}
        type="button"
        className="ud-menu-btn"
        aria-label={label ? `Actions for ${label}` : 'Row actions'}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled}
        onClick={toggle}
      >
        <MoreVertical size={16} />
      </button>
      {open && (typeof document === 'undefined' ? menu : createPortal(menu, document.body))}
    </div>
  );
}
