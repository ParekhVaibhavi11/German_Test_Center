import React from 'react';

export default function SearchToolbar({ value, onChange, placeholder = 'Search...', children }) {
  return (
    <div className="portal-toolbar">
      <input
        className="portal-search"
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {children}
    </div>
  );
}
