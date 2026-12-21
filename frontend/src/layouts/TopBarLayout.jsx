import React from 'react';
import { LogOut } from 'lucide-react';

export function TopBarLayout({ user, onLogout, children }) {
  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 24px',
          background: '#ffffff',
          borderBottom: '1px solid #e5e7eb',
          fontSize: '0.875rem',
        }}
      >
        <div>
          <strong>BFF German CBT</strong> &bull; {user?.name} ({user?.role})
        </div>
        <button
          type="button"
          onClick={onLogout}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 12px',
            borderRadius: '8px',
            border: '1px solid #d1d5db',
            background: '#ffffff',
            color: '#111827',
            cursor: 'pointer',
            fontWeight: 600,
          }}
        >
          <LogOut size={15} />
          Log Out
        </button>
      </div>
      {children}
    </div>
  );
}
