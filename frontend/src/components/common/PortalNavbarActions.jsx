import React, { useCallback, useEffect, useState } from 'react';
import { queryClient } from '../../shared/api/queryCache.js';
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  Info,
  Megaphone,
  X,
} from 'lucide-react';
import { apiRequest } from '../../shared/api/client.js';
import { useOutsideMenuClose } from '../../hooks/useOutsideMenuClose.js';
import RefreshButton from './RefreshButton.jsx';
import ThemeToggle from '../ThemeToggle.jsx';
import NewAnnouncementModal from '../../pages/notifications/components/NewAnnouncementModal.jsx';
import '../../pages/notifications/NotificationCenter.css';

function formatNotifTimestamp(value) {
  if (!value) return '';
  const ts = Date.parse(value);
  if (!Number.isFinite(ts)) return '';
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function getSeverityIcon(severity) {
  if (severity === 'warning' || severity === 'error') {
    return <AlertTriangle size={16} aria-hidden="true" />;
  }
  if (severity === 'success') {
    return <CheckCircle2 size={16} aria-hidden="true" />;
  }
  return <Info size={16} aria-hidden="true" />;
}

export default function PortalNavbarActions({ user, onRefresh, onViewAll }) {
  const canSend = user?.role === 'admin' || user?.role === 'teacher';
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showSendModal, setShowSendModal] = useState(false);
  const [clearing, setClearing] = useState(false);

  useOutsideMenuClose(open, () => setOpen(false));

  const loadNotifications = useCallback(async () => {
    try {
      const data = await apiRequest('/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(Number(data.unreadCount || 0));
      window.dispatchEvent(new CustomEvent('german-notifications-data', { detail: data }));
    } catch {
      // ignore transient polling errors
    }
  }, []);

  useEffect(() => {
    const refresh = () => loadNotifications();
    window.addEventListener('german-notifications-changed', refresh);
    return () => window.removeEventListener('german-notifications-changed', refresh);
  }, [loadNotifications]);

  useEffect(() => {
    loadNotifications();
    const onFocus = () => loadNotifications();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') loadNotifications();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') loadNotifications();
    }, 20000);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      clearInterval(timer);
    };
  }, [loadNotifications]);

  const handleMarkRead = async (n) => {
    if (n.is_read) return;
    try {
      await apiRequest(`/notifications/${n.id}/read`, { method: 'POST' });
      setNotifications((prev) =>
        prev.map((item) => (item.id === n.id ? { ...item, is_read: true } : item))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
      await loadNotifications();
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;
    try {
      await apiRequest('/notifications/read-all', { method: 'POST' });
      setNotifications((prev) => prev.map((item) => ({ ...item, is_read: true })));
      setUnreadCount(0);
      await loadNotifications();
    } catch {
      // ignore
    }
  };

  const handleDismiss = async (id) => {
    setClearing(true);
    try {
      if (id == null) {
        await apiRequest('/notifications/dismiss-all', { method: 'POST' });
        setNotifications([]);
        setUnreadCount(0);
      } else {
        await apiRequest(`/notifications/${id}/dismiss`, { method: 'POST' });
        setNotifications((prev) => {
          const target = prev.find((item) => item.id === id);
          if (target && !target.is_read) {
            setUnreadCount((c) => Math.max(0, c - 1));
          }
          return prev.filter((item) => item.id !== id);
        });
      }
      await loadNotifications();
    } catch {
      // ignore
    } finally {
      setClearing(false);
    }
  };

  return (
    <>
      {onRefresh && (
        <RefreshButton
          onRefresh={() => {
            queryClient.invalidateQueries();
            onRefresh();
          }}
        />
      )}
      <ThemeToggle />

      <div className="portal-menu-wrap">
        <button
          type="button"
          className="portal-icon-btn"
          onClick={() => {
            setOpen((o) => !o);
            if (!open) loadNotifications();
          }}
          title="Notifications"
          aria-label="Notifications"
        >
          <Bell size={16} />
          {unreadCount > 0 && (
            <span className="portal-notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
          )}
        </button>

        {open && (
          <div className="notif-dropdown" role="dialog" aria-label="Notifications">
            <div className="notif-header">
              <div className="notif-title-row">
                <h3>Notifications</h3>
                {unreadCount > 0 && (
                  <span className="notif-unread-pill">{unreadCount} new</span>
                )}
              </div>
              <div className="notif-header-actions">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    className="notif-text-btn"
                    onClick={handleMarkAllRead}
                  >
                    <Check size={14} /> Mark all read
                  </button>
                )}
                {notifications.length > 0 && (
                  <button
                    type="button"
                    className="notif-text-btn"
                    disabled={clearing}
                    onClick={() => handleDismiss(null)}
                  >
                    Clear all
                  </button>
                )}
                {canSend && (
                  <button
                    type="button"
                    className="notif-text-btn is-primary"
                    onClick={() => {
                      setOpen(false);
                      setShowSendModal(true);
                    }}
                  >
                    <Megaphone size={14} /> New broadcast
                  </button>
                )}
              </div>
            </div>

            <div className="notif-list" aria-busy={clearing}>
              {notifications.length === 0 ? (
                <div className="notif-empty">
                  <Bell size={28} className="notif-empty-icon" />
                  <p>No notifications yet</p>
                  <span>Important announcements and alerts will appear here.</span>
                </div>
              ) : (
                notifications.slice(0, 5).map((n) => (
                  <div
                    key={n.id}
                    className={`notif-list-entry${n.is_read ? '' : ' is-unread'}`}
                  >
                    <button
                      type="button"
                      className="notif-item"
                      onClick={() => {
                        if (!n.is_read) handleMarkRead(n);
                      }}
                    >
                      <span className="notif-item-icon">{getSeverityIcon(n.severity)}</span>
                      <span className="notif-item-body">
                        <span className="notif-item-top">
                          <span className="notif-item-title">{n.title}</span>
                          <span className="notif-item-time">
                            {formatNotifTimestamp(n.created_at)}
                          </span>
                        </span>
                        <span className="notif-item-message">{n.message}</span>
                        {(n.sender_name || n.author_name) && (
                          <span className="notif-item-meta">
                            By {n.sender_name || n.author_name}
                          </span>
                        )}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="notif-item-clear"
                      aria-label={`Clear notification: ${n.title}`}
                      title="Clear notification"
                      disabled={clearing}
                      onClick={() => handleDismiss(n.id)}
                    >
                      <X size={16} aria-hidden="true" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {onViewAll && (
              <button
                type="button"
                className="notif-view-all"
                onClick={() => {
                  setOpen(false);
                  onViewAll();
                }}
              >
                View all notifications
              </button>
            )}
          </div>
        )}
      </div>

      <NewAnnouncementModal
        open={showSendModal}
        onClose={() => setShowSendModal(false)}
        onSuccess={loadNotifications}
      />
    </>
  );
}
