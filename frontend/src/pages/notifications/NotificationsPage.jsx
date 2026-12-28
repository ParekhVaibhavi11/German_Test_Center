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
import { apiRequest } from '../../shared/api/client.js';
import Modal from '../../components/common/Modal.jsx';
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

function getAudienceLabel(item) {
  if (item.target_user_id) return 'Direct';
  if (item.target_role === 'all') return 'For Everyone';
  if (item.target_role === 'teacher') return 'For Teachers';
  return 'For Students';
}

export default function NotificationsPage({ user }) {
  const canSend = user?.role === 'admin' || user?.role === 'teacher';
  const isAdmin = user?.role === 'admin';

  const [items, setItems] = useState([]);
  const [sentItems, setSentItems] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [compose, setCompose] = useState(false);
  const [busy, setBusy] = useState(false);

  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetRole, setTargetRole] = useState('all');
  const [severity, setSeverity] = useState('info');
  const [category, setCategory] = useState('');
  const [requiresConfirmation, setRequiresConfirmation] = useState(false);
  const [composeError, setComposeError] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await apiRequest('/notifications');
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

  const mutate = async (path, options) => {
    setBusy(true);
    try {
      await apiRequest(path, options);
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
      mutate(`/notifications/${item.id}/read`, { method: 'POST' });
    }
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    if (!title.trim() || !message.trim()) return;
    setBusy(true);
    setComposeError('');
    try {
      await apiRequest('/notifications', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          message: message.trim(),
          targetRole,
          severity,
          category: category.trim() || null,
          requiresConfirmation,
        }),
      });
      setCompose(false);
      setTitle('');
      setMessage('');
      setTargetRole('all');
      setSeverity('info');
      setCategory('');
      setRequiresConfirmation(false);
      await load();
      window.dispatchEvent(new Event('german-notifications-changed'));
    } catch (err) {
      setComposeError(err.message || 'Failed to send announcement');
    } finally {
      setBusy(false);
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
            onClick={() => mutate('/notifications/read-all', { method: 'POST' })}
          >
            <CheckCheck size={16} />
            Mark all as read
          </button>
          <button
            type="button"
            className="notif-btn notif-btn-secondary"
            disabled={busy || items.length === 0}
            onClick={() => mutate('/notifications/dismiss-all', { method: 'POST' })}
          >
            Clear all
          </button>
          {canSend && (
            <button
              type="button"
              className="notif-btn notif-btn-primary"
              onClick={() => {
                setComposeError('');
                setCompose(true);
              }}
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
              const canDeleteSent = isSentTab && (isAdmin || item.created_by === user?.id);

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
                        {item.requires_confirmation && !isSentTab && (
                          <span
                            className={`notif-chip ${item.is_confirmed ? 'is-success' : 'is-warning'}`}
                          >
                            {item.is_confirmed ? 'Confirmed' : 'Needs confirmation'}
                          </span>
                        )}
                        <span>
                          {getAudienceLabel(item)}
                          {item.sender_name ? ` · By ${item.sender_name}` : ''}
                        </span>
                        {isSentTab && (
                          <span className="notif-chip">{item.read_count || 0} read</span>
                        )}
                      </span>
                    </span>
                  </button>

                  <div className="notif-card-actions">
                    {!isSentTab && item.requires_confirmation && !item.is_confirmed && (
                      <button
                        type="button"
                        className="notif-text-btn is-primary"
                        disabled={busy}
                        onClick={() => mutate(`/notifications/${item.id}/confirm`, { method: 'POST' })}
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
                      <button
                        type="button"
                        className="notif-text-btn"
                        disabled={busy}
                        onClick={() => mutate(`/notifications/${item.id}/dismiss`, { method: 'POST' })}
                      >
                        <X size={14} />
                        Clear
                      </button>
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
              if (await mutate(`/notifications/${deleteTarget.id}`, { method: 'DELETE' })) {
                setDeleteTarget(null);
              }
            }}
          >
            {busy ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </Modal>

      <Modal
        open={compose}
        title="New announcement"
        onClose={busy ? undefined : () => setCompose(false)}
      >
        <form className="notif-modal-form" onSubmit={handleCreate}>
          {composeError && (
            <div className="notif-form-error" role="alert">
              {composeError}
            </div>
          )}

          <div className="notif-form-row">
            <div className="notif-form-group">
              <label htmlFor="notif-audience">Audience</label>
              <select
                id="notif-audience"
                value={targetRole}
                onChange={(event) => setTargetRole(event.target.value)}
              >
                <option value="all">Everyone</option>
                <option value="student">Students</option>
                <option value="teacher">Teachers</option>
              </select>
            </div>
            <div className="notif-form-group">
              <label htmlFor="notif-severity">Type</label>
              <select
                id="notif-severity"
                value={severity}
                onChange={(event) => setSeverity(event.target.value)}
              >
                <option value="info">Info</option>
                <option value="warning">Important</option>
                <option value="critical">Critical</option>
                <option value="success">Update</option>
              </select>
            </div>
          </div>

          <div className="notif-form-row">
            <div className="notif-form-group">
              <label htmlFor="notif-category">Category (optional)</label>
              <input
                id="notif-category"
                maxLength={40}
                placeholder="e.g. Exam, Schedule"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              />
            </div>
            <div className="notif-form-checkbox-group">
              <label className="notif-checkbox-label">
                <input
                  type="checkbox"
                  checked={requiresConfirmation}
                  onChange={(event) => setRequiresConfirmation(event.target.checked)}
                />
                Require confirmation
              </label>
              <span className="notif-help-text">Shows in recipients&apos; Needs confirmation tab</span>
            </div>
          </div>

          <div className="notif-form-group">
            <label htmlFor="notif-title">Title</label>
            <input
              id="notif-title"
              required
              maxLength={160}
              placeholder="e.g. Updated test"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>

          <div className="notif-form-group">
            <label htmlFor="notif-message">Message</label>
            <textarea
              id="notif-message"
              required
              rows={4}
              maxLength={2000}
              placeholder="Write your announcement..."
              value={message}
              onChange={(event) => setMessage(event.target.value)}
            />
          </div>

          <div className="notif-modal-actions">
            <button
              type="button"
              className="notif-btn notif-btn-secondary"
              disabled={busy}
              onClick={() => setCompose(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="notif-btn notif-btn-primary"
              disabled={busy || !title.trim() || !message.trim()}
            >
              <Megaphone size={15} />
              {busy ? 'Sending…' : 'Send announcement'}
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
