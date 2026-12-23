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
}) {
  const [remaining, setRemaining] = useState(readRemainingSeconds);

  useEffect(() => {
    const sync = () => setRemaining(readRemainingSeconds());
    window.addEventListener('bff:refresh-cooldown', sync);
    const timer = setInterval(sync, 500);
    return () => {
      window.removeEventListener('bff:refresh-cooldown', sync);
      clearInterval(timer);
    };
  }, []);

  const handleClick = () => {
    if (disabled || isLoading || remaining > 0) return;
    triggerGlobalRefreshCooldown();
    setRemaining(5);
    onRefresh?.();
  };

  const isCoolingDown = remaining > 0;

  const isDisabled = disabled || isLoading || isCoolingDown;

  return (
    <button
      type="button"
      className="portal-btn-outline"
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
      title={isCoolingDown ? `Please wait ${remaining}s before refreshing again` : 'Refresh'}
    >
      <RefreshCw size={14} className={isLoading ? 'spin' : undefined} />
      {isLoading ? busyLabel : isCoolingDown ? `${label} in ${remaining}s` : label}
    </button>
  );
}
