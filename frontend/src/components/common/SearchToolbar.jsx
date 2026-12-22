import React from 'react';
import { Search, X } from 'lucide-react';

export default function SearchToolbar({ value, onChange, placeholder = 'Search...', children }) {
  return (
    <div className="portal-toolbar">
      <div className="portal-search-wrap">
        <Search size={15} className="portal-search-icon" />
        <input
          className="portal-search"
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        {value && (
          <button
            type="button"
            className="portal-search-clear"
            onClick={() => onChange('')}
            aria-label="Clear search"
          >
            <X size={14} />
          </button>
        )}
      </div>
      {children}
    </div>
  );
}
