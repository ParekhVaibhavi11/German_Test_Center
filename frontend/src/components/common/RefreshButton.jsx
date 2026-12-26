import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';

const COOLDOWN_KEY = 'bff_refresh_cooldown_until';
const COOLDOWN_MS = 5000;

function readRemainingSeconds() {
  try {
    const until = Number(sessionStorage.getItem(COOLDOWN_KEY) || 0);
    const diff = until - Date.now();
    return diff > 0 ? Math.ceil(diff / 1000) : 0;
  } catch {
    return 0;
  }
}

export function isAnyModalOpen() {
  if (typeof document === 'undefined') return false;
  return Boolean(
    document.querySelector(
      '.portal-modal-backdrop, .report-modal-backdrop, [data-modal-open="true"]'
    )
  );
}

export function triggerGlobalRefreshCooldown() {
  try {
    sessionStorage.setItem(COOLDOWN_KEY, String(Date.now() + COOLDOWN_MS));
    window.dispatchEvent(new Event('bff:refresh-cooldown'));
  } catch {
    // ignore
  }
}

export default function RefreshButton({
  onRefresh,
  disabled = false,
  label = 'Refresh',
  busyLabel = 'Refreshing...',
  isLoading = false,
  compact = false,
}) {
  const [remaining, setRemaining] = useState(readRemainingSeconds);
  const [blockedNotice, setBlockedNotice] = useState('');

  useEffect(() => {
    const sync = () => setRemaining(readRemainingSeconds());
    window.addEventListener('bff:refresh-cooldown', sync);
    const timer = setInterval(sync, 500);
    return () => {
      window.removeEventListener('bff:refresh-cooldown', sync);
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!blockedNotice) return undefined;
    const t = setTimeout(() => setBlockedNotice(''), 4000);
    return () => clearTimeout(t);
  }, [blockedNotice]);

  const handleClick = () => {
    if (disabled || isLoading || remaining > 0) return;
    if (isAnyModalOpen()) {
      setBlockedNotice('Please close the open popup or preview first before refreshing.');
      return;
    }
    triggerGlobalRefreshCooldown();
    setRemaining(5);
    onRefresh?.();
  };

  const isCoolingDown = remaining > 0;

  const isDisabled = disabled || isLoading || isCoolingDown;

  return (
    <>
      <button
        type="button"
        className={compact ? 'portal-icon-btn' : 'portal-btn-outline portal-refresh-btn'}
        disabled={isDisabled}
        onClick={handleClick}
        style={
          isDisabled
            ? {
                opacity: 0.52,
                cursor: 'not-allowed',
                color: 'var(--text-muted)',
                background: 'var(--bg-subtle)',
                borderColor: 'var(--border-color)',
              }
            : undefined
        }
        title={isCoolingDown ? `Please wait ${remaining}s before refreshing again` : label}
        aria-label={isCoolingDown ? `${label} in ${remaining}s` : label}
      >
        <RefreshCw size={compact ? 16 : 15} className={`refresh-icon${isLoading ? ' spin' : ''}`} />
        {!compact && (
          <span className="portal-refresh-label">
            {isLoading ? busyLabel : isCoolingDown ? `${label} in ${remaining}s` : label}
          </span>
        )}
      </button>

      {blockedNotice && (
        <div
          className="portal-alert-error"
          role="alert"
          style={{
            position: 'fixed',
            top: 72,
            right: 24,
            zIndex: 9999,
            boxShadow: '0 10px 25px rgba(15, 23, 42, 0.18)',
            maxWidth: 380,
          }}
        >
          {blockedNotice}
        </div>
      )}
    </>
  );
}
