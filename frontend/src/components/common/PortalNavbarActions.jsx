import React, { useCallback, useEffect, useState } from 'react';
import { queryClient } from '../../shared/api/queryCache.js';
import { Bell, CheckCheck, Plus, Send, Trash2 } from 'lucide-react';
import { apiRequest } from '../../shared/api/api.js';
import { clearRequestBuffer } from '../../shared/api/requestBuffer.js';
import { useOutsideMenuClose } from '../../hooks/useOutsideMenuClose.js';
import RefreshButton from './RefreshButton.jsx';
import ThemeToggle from '../ThemeToggle.jsx';

export default function PortalNavbarActions({ user, onRefresh, onViewAll }) {
  const isAdmin = user?.role === 'admin';
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showSendModal, setShowSendModal] = useState(false);
  const [targetRole, setTargetRole] = useState('student');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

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
    window.addEventListener('focus', onFocus);
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') loadNotifications();
    }, 60000);
    return () => {
      window.removeEventListener('focus', onFocus);
      clearInterval(timer);
    };
  }, [loadNotifications]);

  const handleMarkRead = async (n) => {
    if (isAdmin || n.is_read) return;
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
    if (isAdmin || unreadCount === 0) return;
    try {
      await apiRequest('/notifications/read-all', { method: 'POST' });
      setNotifications((prev) => prev.map((item) => ({ ...item, is_read: true })));
      setUnreadCount(0);
      await loadNotifications();
    } catch {
      // ignore
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    setSending(true);
    setError('');
    try {
      await apiRequest('/notifications', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          message: message.trim(),
          targetRole,
        }),
      });
      setTitle('');
      setMessage('');
      setShowSendModal(false);
      await loadNotifications();
    } catch (err) {
      setError(err.message || 'Failed to send notification');
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiRequest(`/notifications/${id}`, { method: 'DELETE' });
      setNotifications((prev) => prev.filter((item) => item.id !== id));
    } catch {
      // ignore
    }
  };

  const audienceLabel = (role) =>
    role === 'all' ? 'Students & Teachers' : role === 'teacher' ? 'Teachers' : 'Students';

  return (
    <>
      {onRefresh && (
        <RefreshButton
          onRefresh={() => {
            queryClient.invalidateQueries();
            clearRequestBuffer();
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
          {!isAdmin && unreadCount > 0 && (
            <span className="portal-notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
          )}
        </button>

        {open && (
          <div className="portal-menu-dropdown portal-notif-dropdown">
            {onViewAll && (
              <button
                className="link-button"
                onClick={() => {
                  setOpen(false);
                  onViewAll();
                }}
              >
                View all notifications
              </button>
            )}
            <div className="portal-notif-head">
              <div>
                <div className="portal-notif-title">Notifications</div>
                <div className="portal-notif-sub">
                  {isAdmin
                    ? `${notifications.length} sent`
                    : unreadCount > 0
                      ? `${unreadCount} unread`
                      : 'All caught up'}
                </div>
              </div>
              {isAdmin ? (
                <button
                  type="button"
                  className="portal-btn-primary"
                  style={{ padding: '5px 10px', fontSize: '0.76rem' }}
                  onClick={() => {
                    setOpen(false);
                    setError('');
                    setShowSendModal(true);
                  }}
                >
                  <Plus size={13} />
                  Send
                </button>
              ) : (
                unreadCount > 0 && (
                  <button
                    type="button"
                    className="portal-btn-outline"
                    style={{ padding: '4px 8px', fontSize: '0.74rem' }}
                    onClick={handleMarkAllRead}
                  >
                    <CheckCheck size={13} />
                    Mark all read
                  </button>
                )
              )}
            </div>

            <div className="portal-notif-list">
              {notifications.length === 0 ? (
                <div className="portal-notif-empty">
                  {isAdmin ? 'No notifications sent yet.' : 'No notifications yet.'}
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`portal-notif-item ${!isAdmin && !n.is_read ? 'unread' : ''}`}
                    onClick={() => handleMarkRead(n)}
                  >
                    <div className="portal-notif-item-top">
                      <span className="portal-notif-item-title">{n.title}</span>
                      {isAdmin ? (
                        <button
                          type="button"
                          className="portal-notif-del"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(n.id);
                          }}
                          title="Delete notification"
                          aria-label="Delete notification"
                        >
                          <Trash2 size={13} />
                        </button>
                      ) : (
                        !n.is_read && <span className="portal-notif-dot" />
                      )}
                    </div>
                    <div className="portal-notif-item-msg">{n.message}</div>
                    <div className="portal-notif-item-meta">
                      {isAdmin ? (
                        <span>To: {audienceLabel(n.target_role)}</span>
                      ) : (
                        <span>From: {n.sender_name || 'Admin'}</span>
                      )}
                      <span>{new Date(n.created_at).toLocaleString()}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {showSendModal && (
        <div className="portal-modal-backdrop" onClick={() => setShowSendModal(false)}>
          <div
            className="portal-modal"
            style={{ maxWidth: 460 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3>Send Notification</h3>
            {error && <div className="auth-alert error">{error}</div>}
            <form onSubmit={handleSend}>
              <div className="auth-field">
                <label>Send To</label>
                <select
                  className="auth-input"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                >
                  <option value="student">Students only</option>
                  <option value="teacher">Teachers only</option>
                  <option value="all">Both (Students &amp; Teachers)</option>
                </select>
              </div>
              <div className="auth-field">
                <label>Title</label>
                <input
                  className="auth-input"
                  required
                  maxLength={160}
                  placeholder="e.g. Exam Schedule Update"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div className="auth-field">
                <label>Message</label>
                <textarea
                  className="auth-input"
                  required
                  rows={4}
                  maxLength={2000}
                  placeholder="Write your announcement for students or teachers..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  style={{ resize: 'vertical', paddingTop: 10 }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
                <button
                  type="button"
                  className="portal-btn-outline"
                  onClick={() => setShowSendModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="portal-btn-primary" disabled={sending}>
                  <Send size={14} />
                  {sending ? 'Sending...' : 'Send Notification'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
