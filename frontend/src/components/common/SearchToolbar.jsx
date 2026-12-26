import React from 'react';
import { DirectorySearch } from '../DirectoryUI.jsx';

export default function SearchToolbar({ value, onChange, placeholder = 'Search...', children }) {
  return (
    <div className="portal-toolbar">
      <DirectorySearch value={value} onChange={onChange} placeholder={placeholder} />
      {children}
    </div>
  );
}
