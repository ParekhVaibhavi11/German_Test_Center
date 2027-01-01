import * as notificationsApi from './api/notificationsApi.js';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Bell,
  BellRing,
  Check,
  CheckCheck,
  CheckCircle2,
  Info,
  Megaphone,
  Trash2,
  X,
} from 'lucide-react';
import Modal from '../../components/common/Modal.jsx';
import NewAnnouncementModal from './components/NewAnnouncementModal.jsx';
import RemoveNotificationModal from './components/RemoveNotificationModal.jsx';
import './NotificationCenter.css';

const SEVERITY_META = {
  info: { label: 'Info', cls: 'is-info', Icon: Info },
  warning: { label: 'Important', cls: 'is-warning', Icon: AlertTriangle },
  critical: { label: 'Critical', cls: 'is-critical', Icon: AlertOctagon },
  success: { label: 'Update', cls: 'is-success', Icon: CheckCircle2 },
};

function formatRelativeTime(dateStr) {
  if (!dateStr) return '';
  const ts = new Date(dateStr).getTime();
  if (Number.isNaN(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hr ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return '1 day ago';
  if (diffDays < 7) return `${diffDays} days ago`;
  return new Date(dateStr).toLocaleDateString();
}

const ROLE_LABELS = {
  admin: 'Admins',
  teacher: 'Teachers',
  student: 'Students',
};

function getAudienceLabel(item) {
  if (item.target_user_id) return 'Direct';
  const roles = Array.isArray(item.target_roles) && item.target_roles.length > 0
    ? item.target_roles
    : null;
  if (roles) {
    if (roles.length >= 3) return 'For Everyone';
    return `For ${roles.map((r) => ROLE_LABELS[r] || r).join(' & ')}`;
  }
  if (item.target_role === 'all') return 'For Everyone';
  if (item.target_role === 'teacher') return 'For Teachers';
  return 'For Students';
}

export default function NotificationsPage({ user }) {
  const canSend = user?.role === 'admin' || user?.role === 'teacher';
  const isAdmin = user?.role === 'admin';
  const isStudent = user?.role === 'student';

  const [items, setItems] = useState([]);
  const [sentItems, setSentItems] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [removePrompt, setRemovePrompt] = useState(null); // { mode: 'one' | 'all', item?: object }
  const [compose, setCompose] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await notificationsApi.fetchNotifications();
      setItems(data.notifications || []);
      setSentItems(data.sent || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const synchronize = (event) => {
      if (event.detail?.notifications) setItems(event.detail.notifications);
      if (event.detail?.sent) setSentItems(event.detail.sent);
    };
    window.addEventListener('focus', load);
    window.addEventListener('german-notifications-data', synchronize);
    return () => {
      window.removeEventListener('focus', load);
      window.removeEventListener('german-notifications-data', synchronize);
    };
  }, [load]);

  const mutate = async (action) => {
    setBusy(true);
    try {
      await action();
      await load();
      window.dispatchEvent(new Event('german-notifications-changed'));
      return true;
    } catch (err) {
      setError(err.message || 'Action failed');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const unreadCount = useMemo(() => items.filter((item) => !item.is_read).length, [items]);
  const clearableCount = useMemo(
    () => items.filter((item) => !item.expires_at || item.created_by === user?.id).length,
    [items, user?.id]
  );
  const isSentTab = canSend && filter === 'sent';

  const tabs = useMemo(() => {
    const base = [
      { id: 'all', label: 'All' },
      { id: 'unread', label: 'Unread', count: unreadCount },
      { id: 'important', label: 'Important' },
      { id: 'confirm', label: 'Needs confirmation' },
    ];
    if (canSend) {
      base.push({ id: 'sent', label: 'Sent' });
    }
    return base;
  }, [canSend, unreadCount]);

  const visible = useMemo(() => {
    if (isSentTab) return sentItems;
    return items.filter((item) => {
      if (filter === 'unread') return !item.is_read;
      if (filter === 'important') return item.severity === 'warning' || item.severity === 'critical';
      if (filter === 'confirm') return Boolean(item.requires_confirmation && !item.is_confirmed);
      return true;
    });
  }, [filter, isSentTab, items, sentItems]);

  const openItem = (item) => {
    setExpandedId((prev) => (prev === item.id ? null : item.id));
    if (!isSentTab && !item.is_read) {
      mutate(() => notificationsApi.markRead(item.id));
    }
  };

  return (
    <section className="notif-page">
      <header className="notif-page-head">
        <div className="notif-page-heading">
          <span className="notif-page-heading-icon" aria-hidden="true">
            <BellRing size={24} />
          </span>
          <div>
            <h2>Notifications</h2>
            <p>Announcements and updates from your institute.</p>
          </div>
        </div>

        <div className="notif-page-actions">
          <button
            type="button"
            className="notif-btn notif-btn-secondary"
            disabled={busy || unreadCount === 0}
            onClick={() => mutate(notificationsApi.markAllRead)}
          >
            <CheckCheck size={16} />
            Mark all as read
          </button>
          {!isStudent && (
            <button
              type="button"
              className="notif-btn notif-btn-secondary"
              disabled={busy || items.length === 0}
              onClick={() => setRemovePrompt({ mode: 'all' })}
            >
              Clear all
            </button>
          )}
          {canSend && (
            <button
              type="button"
              className="notif-btn notif-btn-primary"
              onClick={() => setCompose(true)}
            >
              <Megaphone size={16} />
              New announcement
            </button>
          )}
        </div>
      </header>

      <div className="notif-inbox-panel">
        <div className="notif-inbox-toolbar">
          <div className="notif-inbox-label">
            <h3>Inbox</h3>
            {unreadCount > 0 && <span className="notif-inbox-count">{unreadCount} unread</span>}
          </div>
        </div>

        <div className="notif-page-filters" role="tablist" aria-label="Filter notifications">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              className={`notif-filter${filter === tab.id ? ' is-active' : ''}`}
              onClick={() => setFilter(tab.id)}
            >
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && tab.count > 0 && (
                <span className="notif-filter-count">{tab.count}</span>
              )}
            </button>
          ))}
        </div>

        {error && (
          <div className="notif-inbox-status notif-inbox-error" role="alert">
            <span className="notif-status-icon">
              <AlertTriangle size={22} />
            </span>
            <div>
              <h3>Could not load notifications</h3>
              <p>{error}</p>
            </div>
            <button type="button" className="notif-btn notif-btn-secondary" onClick={load}>
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="notif-inbox-status" role="status">
            <span className="notif-status-icon">
              <Bell size={22} />
            </span>
            <div>
              <h3>Loading notifications…</h3>
              <p>Fetching your latest announcements and updates.</p>
            </div>
          </div>
        ) : !visible.length ? (
          <div className="notif-page-empty">
            <span className="notif-empty-symbol" aria-hidden="true">
              <Bell size={32} />
            </span>
            <h3>
              {isSentTab
                ? 'No sent announcements'
                : filter === 'unread'
                  ? 'All caught up'
                  : 'No notifications'}
            </h3>
            <p>
              {isSentTab
                ? 'Announcements you send will appear here.'
                : 'You have no notifications in this view right now.'}
            </p>
          </div>
        ) : (
          <ul className="notif-page-list">
            {visible.map((item) => {
              const sev = SEVERITY_META[item.severity] || SEVERITY_META.info;
              const SevIcon = sev.Icon;
              const isUnread = !isSentTab && !item.is_read;
              const isOpen = expandedId === item.id;
              const isSender = item.created_by === user?.id;
              const isTargetedRecipient =
                item.target_user_id === user?.id ||
                (Array.isArray(item.target_roles) && item.target_roles.includes(user?.role)) ||
                item.target_role === 'all' ||
                item.target_role === user?.role;
              const showConfirmationAction =
                !isSentTab && item.requires_confirmation && isTargetedRecipient;
              const showSenderConfirmations =
                item.requires_confirmation && (isSentTab || isSender);
              const canDeleteSent = isSentTab && (item.expires_at ? isSender : isAdmin || isSender);
              const canClearItem = !isSentTab && !isStudent && (!item.expires_at || isSender);
              const isExpired = Boolean(item.expires_at && Date.parse(item.expires_at) <= Date.now());

              return (
                <li
                  key={item.id}
                  className={`notif-card ${sev.cls}${isUnread ? ' is-unread' : ''}${isOpen ? ' is-open' : ''}`}
                >
                  <button type="button" className="notif-card-main" onClick={() => openItem(item)}>
                    <span className="notif-card-icon" aria-hidden="true">
                      <SevIcon size={18} />
                    </span>
                    <span className="notif-card-body">
                      <span className="notif-card-top">
                        <span className="notif-card-title">{item.title}</span>
                        <span className="notif-card-time-wrap">
                          <time className="notif-card-time" dateTime={item.created_at}>
                            {formatRelativeTime(item.created_at)}
                          </time>
                          {isUnread && <span className="notif-card-dot" aria-label="Unread" />}
                        </span>
                      </span>
                      <span className="notif-card-message">{item.message}</span>
                      <span className="notif-card-meta">
                        <span className={`notif-chip ${sev.cls}`}>{sev.label}</span>
                        {item.category && <span className="notif-chip">{item.category}</span>}
                        {item.expires_at && (
                          <span className={`notif-chip ${isExpired ? 'is-critical' : ''}`}>
                            {isExpired
                              ? 'Expired'
                              : `Expires ${new Date(item.expires_at).toLocaleDateString()}`}
                          </span>
                        )}
                        {showConfirmationAction && (
                          <span
                            className={`notif-chip ${item.is_confirmed ? 'is-success' : 'is-warning'}`}
                          >
                            {item.is_confirmed ? 'Confirmed' : 'Needs confirmation'}
                          </span>
                        )}
                        <span>
                          {getAudienceLabel(item)}
                          {Array.isArray(item.target_batch_ids) && item.target_batch_ids.length > 0
                            ? ` (${item.target_batch_ids.length} batch${item.target_batch_ids.length === 1 ? '' : 'es'})`
                            : ''}
                          {item.sender_name ? ` · By ${item.sender_name}` : ''}
                        </span>
                        {isSentTab && (
                          <span className="notif-chip">{item.read_count || 0} read</span>
                        )}
                        {showSenderConfirmations && (
                          <span
                            className={`notif-chip ${(item.confirmed_count || 0) > 0 ? 'is-success' : 'is-warning'}`}
                          >
                            {item.confirmed_count || 0} confirmed
                          </span>
                        )}
                      </span>
                      {showSenderConfirmations && isOpen && (
                        <div
                          style={{
                            marginTop: 10,
                            paddingTop: 10,
                            borderTop: '1px solid var(--border-subtle, #e2e8f0)',
                            fontSize: '0.78rem',
                            color: 'var(--text-secondary, #475569)',
                          }}
                        >
                          <div style={{ fontWeight: 600, marginBottom: 4, color: 'var(--text-primary, #0f172a)' }}>
                            Confirmed by ({item.confirmed_count || 0})
                          </div>
                          {Array.isArray(item.confirmed_by) && item.confirmed_by.length > 0 ? (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                              {item.confirmed_by.map((c) => (
                                <span key={c.id} className="notif-chip is-success">
                                  {c.name}
                                  {c.role ? ` (${c.role})` : ''}
                                  {c.confirmed_at ? ` · ${formatRelativeTime(c.confirmed_at)}` : ''}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span style={{ color: 'var(--text-muted, #64748b)' }}>
                              No confirmations yet
                            </span>
                          )}
                        </div>
                      )}
                    </span>
                  </button>

                  <div className="notif-card-actions">
                    {showConfirmationAction && !item.is_confirmed && (
                      <button
                        type="button"
                        className="notif-text-btn is-primary"
                        disabled={busy}
                        onClick={() => mutate(() => notificationsApi.confirm(item.id))}
                      >
                        <Check size={14} />
                        Confirm
                      </button>
                    )}
                    {isSentTab ? (
                      canDeleteSent && (
                        <button
                          type="button"
                          className="notif-text-btn"
                          disabled={busy}
                          onClick={() => setDeleteTarget(item)}
                        >
                          <Trash2 size={14} />
                          Delete
                        </button>
                      )
                    ) : (
                      !isStudent && (
                        <button
                          type="button"
                          className="notif-text-btn"
                          disabled={busy}
                          onClick={() => setRemovePrompt({ mode: 'one', item })}
                        >
                          <X size={14} />
                          Remove
                        </button>
                      )
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <Modal
        open={Boolean(deleteTarget)}
        title="Delete announcement?"
        onClose={busy ? undefined : () => setDeleteTarget(null)}
      >
        <p className="notif-preview-message">
          This will permanently remove <strong>{deleteTarget?.title}</strong> for all recipients.
        </p>
        <div className="notif-modal-actions">
          <button
            type="button"
            className="notif-btn notif-btn-secondary"
            disabled={busy}
            onClick={() => setDeleteTarget(null)}
          >
            Cancel
          </button>
          <button
            type="button"
            className="notif-btn notif-btn-primary"
            disabled={busy}
            onClick={async () => {
              const targetId = deleteTarget.id;
              if (await mutate(() => notificationsApi.remove(targetId))) {
                setItems((prev) => prev.filter((item) => item.id !== targetId));
                setSentItems((prev) => prev.filter((item) => item.id !== targetId));
                setDeleteTarget(null);
              }
            }}
          >
            {busy ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </Modal>

      {!isStudent && (
        <RemoveNotificationModal
          prompt={removePrompt}
          user={user}
          busy={busy}
          onClose={() => setRemovePrompt(null)}
          onApply={async (scope) => {
            const currentPrompt = removePrompt;
            const prevItems = items;
            const prevSentItems = sentItems;

            setRemovePrompt(null);
            if (currentPrompt.mode === 'all') {
              if (scope === 'me') {
                setItems([]);
              } else if (scope === 'all') {
                setItems([]);
                setSentItems((prev) =>
                  isAdmin ? [] : prev.filter((item) => item.created_by !== user?.id)
                );
              }
            } else {
              const targetId = currentPrompt.item.id;
              if (scope === 'me') {
                setItems((prev) => prev.filter((item) => item.id !== targetId));
              } else if (scope === 'all') {
                setItems((prev) => prev.filter((item) => item.id !== targetId));
                setSentItems((prev) => prev.filter((item) => item.id !== targetId));
              }
            }

            const ok = await mutate(async () => {
              if (currentPrompt.mode === 'all') {
                await notificationsApi.dismissAll(scope);
              } else if (scope === 'me') {
                await notificationsApi.dismiss(currentPrompt.item.id);
              } else if (scope === 'students') {
                await notificationsApi.dismissForStudents(currentPrompt.item.id);
              } else {
                await notificationsApi.remove(currentPrompt.item.id);
              }
            });

            if (!ok) {
              setItems(prevItems);
              setSentItems(prevSentItems);
            }
          }}
        />
      )}

      <NewAnnouncementModal
        open={compose}
        user={user}
        onClose={() => setCompose(false)}
        onSuccess={load}
      />
    </section>
  );
}
