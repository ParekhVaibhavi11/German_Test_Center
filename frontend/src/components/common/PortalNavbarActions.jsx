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
import * as notificationsApi from '../../pages/notifications/api/notificationsApi.js';
import { useOutsideMenuClose } from '../../hooks/useOutsideMenuClose.js';
import RefreshButton from './RefreshButton.jsx';
import ThemeToggle from '../ThemeToggle.jsx';
import NewAnnouncementModal from '../../pages/notifications/components/NewAnnouncementModal.jsx';
import RemoveNotificationModal from '../../pages/notifications/components/RemoveNotificationModal.jsx';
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
  const isStudent = user?.role === 'student';
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showSendModal, setShowSendModal] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [removePrompt, setRemovePrompt] = useState(null); // { mode: 'one' | 'all', item?: object }

  useOutsideMenuClose(open, () => setOpen(false));

  const loadNotifications = useCallback(async () => {
    try {
      const data = await notificationsApi.fetchNotifications();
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
    const stopStream = notificationsApi.subscribeNotificationStream({
      onEvent: () => loadNotifications(),
    });
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') loadNotifications();
    }, 60000);
    return () => {
      stopStream();
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      clearInterval(timer);
    };
  }, [loadNotifications]);

  const handleMarkRead = async (n) => {
    if (n.is_read) return;
    try {
      await notificationsApi.markRead(n.id);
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
      await notificationsApi.markAllRead();
      setNotifications((prev) => prev.map((item) => ({ ...item, is_read: true })));
      setUnreadCount(0);
      await loadNotifications();
    } catch {
      // ignore
    }
  };

  const handleScopedRemove = async (scope) => {
    if (!removePrompt || isStudent) return;
    const currentPrompt = removePrompt;
    const prevNotifications = notifications;
    const prevUnread = unreadCount;

    setRemovePrompt(null);
    if (currentPrompt.mode === 'all' && (scope === 'me' || scope === 'all')) {
      setNotifications([]);
      setUnreadCount(0);
      window.dispatchEvent(
        new CustomEvent('german-notifications-data', {
          detail: { notifications: [] },
        })
      );
    } else if (currentPrompt.mode === 'one' && (scope === 'me' || scope === 'all')) {
      const targetId = currentPrompt.item.id;
      const nextList = notifications.filter((item) => item.id !== targetId);
      setNotifications(nextList);
      setUnreadCount(nextList.filter((item) => !item.is_read).length);
      window.dispatchEvent(
        new CustomEvent('german-notifications-data', {
          detail: { notifications: nextList },
        })
      );
    }

    setClearing(true);
    try {
      if (currentPrompt.mode === 'all') {
        await notificationsApi.dismissAll(scope);
      } else if (currentPrompt.item) {
        const targetId = currentPrompt.item.id;
        if (scope === 'me') {
          await notificationsApi.dismiss(targetId);
        } else if (scope === 'students') {
          await notificationsApi.dismissForStudents(targetId);
        } else if (scope === 'all') {
          await notificationsApi.remove(targetId);
        }
      }
      window.dispatchEvent(new Event('german-notifications-changed'));
      await loadNotifications();
    } catch {
      setNotifications(prevNotifications);
      setUnreadCount(prevUnread);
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
                {!isStudent && notifications.length > 0 && (
                  <button
                    type="button"
                    className="notif-text-btn"
                    disabled={clearing}
                    onClick={() => {
                      setOpen(false);
                      setRemovePrompt({ mode: 'all' });
                    }}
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
                    {!isStudent && (
                      <button
                        type="button"
                        className="notif-item-clear"
                        aria-label={`Remove notification: ${n.title}`}
                        title="Remove notification"
                        disabled={clearing}
                        onClick={() => {
                          setOpen(false);
                          setRemovePrompt({ mode: 'one', item: n });
                        }}
                      >
                        <X size={16} aria-hidden="true" />
                      </button>
                    )}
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
        user={user}
        onClose={() => setShowSendModal(false)}
        onSuccess={loadNotifications}
      />

      {!isStudent && (
        <RemoveNotificationModal
          prompt={removePrompt}
          user={user}
          busy={clearing}
          onClose={() => setRemovePrompt(null)}
          onApply={handleScopedRemove}
        />
      )}
    </>
  );
}
