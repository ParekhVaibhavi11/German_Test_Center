import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useOutsideMenuClose } from '../../hooks/useOutsideMenuClose.js';
import { RowMenu } from '../DirectoryUI.jsx';

/**
 * Gmail-style table header checkbox + quick-select dropdown.
 * options: Array<{ id: string, label: string, onSelect: () => void }>
 */
export default function BulkSelectHeader({
  allSelected = false,
  someSelected = false,
  onToggleAll,
  options = [],
  portalMenu = false,
}) {
  const [open, setOpen] = useState(false);
  const checkboxRef = useRef(null);
  useOutsideMenuClose(open, () => setOpen(false));

  useEffect(() => {
    if (checkboxRef.current) {
      checkboxRef.current.indeterminate = Boolean(someSelected && !allSelected);
    }
  }, [someSelected, allSelected]);

  return (
    <div className="portal-bulk-select-wrap" onClick={(e) => e.stopPropagation()}>
      <input
        ref={checkboxRef}
        type="checkbox"
        className="portal-bulk-checkbox"
        checked={allSelected}
        onChange={onToggleAll}
        aria-label="Select all visible"
      />
      {options.length > 0 &&
        (portalMenu ? (
          <RowMenu
            triggerLabel="Quick selection options"
            triggerIcon={<ChevronDown size={13} />}
            items={options.map((option) => ({
              key: option.id,
              label: option.label,
              onPick: option.onSelect,
            }))}
          />
        ) : (
          <div className="portal-menu-wrap">
            <button
              type="button"
              className="portal-bulk-caret-btn"
              aria-label="Quick selection options"
              onClick={() => setOpen((v) => !v)}
            >
              <ChevronDown size={13} />
            </button>
            {open && (
              <div className="portal-menu-dropdown portal-bulk-dropdown">
                {options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className="portal-menu-item"
                    onClick={() => {
                      opt.onSelect();
                      setOpen(false);
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
    </div>
  );
}
