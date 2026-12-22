import React from 'react';
import { LogOut } from 'lucide-react';

export function TopBarLayout({ user, onLogout, children }) {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-subtle)' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 24px',
          background: 'var(--bg-surface)',
          borderBottom: '1px solid var(--border-color)',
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
            border: '1px solid var(--border-strong)',
            background: 'var(--bg-surface)',
            color: 'var(--text-primary)',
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
