import React from 'react';

export function StatusState({ type = 'loading', title, message, onRetry }) {
  const defaults = {
    loading: { title: 'Loading...', message: 'Please wait while we fetch data.' },
    empty: { title: 'Nothing here yet', message: 'No items match your current view.' },
    error: { title: 'Something went wrong', message: 'Unable to load data. Please try again.' },
    offline: { title: 'You are offline', message: 'Check your internet connection and retry.' },
  };

  const resolved = defaults[type] || defaults.loading;

  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      style={{
        padding: '32px 24px',
        textAlign: 'center',
        background: 'var(--bg-surface)',
        borderRadius: '12px',
        border: '1px solid var(--border-color)',
        color: 'var(--text-secondary)',
      }}
    >
      <h3 style={{ margin: '0 0 8px', fontSize: '1.05rem', color: 'var(--text-primary)' }}>
        {title || resolved.title}
      </h3>
      <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
        {message || resolved.message}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          style={{
            marginTop: '16px',
            padding: '8px 16px',
            borderRadius: '8px',
            border: '1px solid #4f46e5',
            background: '#4f46e5',
            color: '#ffffff',
            cursor: 'pointer',
            fontWeight: 600,
          }}
        >
          Retry
        </button>
      )}
    </div>
  );
}
