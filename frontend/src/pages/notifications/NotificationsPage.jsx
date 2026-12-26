import React, { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck, Send, Trash2 } from 'lucide-react';
import { apiRequest } from '../../shared/api/api.js';
import Modal from '../../components/common/Modal.jsx';
import './NotificationCenter.css';

export default function NotificationsPage({ user }) {
  const admin = user.role === 'admin';
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [compose, setCompose] = useState(false);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetRole, setTargetRole] = useState('student');
  const load = useCallback(async () => {
    try {
      const data = await apiRequest('/notifications');
      setItems(data.notifications || []);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    load();
    const synchronize = (event) => setItems(event.detail.notifications || []);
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
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  };
  const openItem = (item) => {
    setSelected(item);
    if (!admin && !item.is_read) mutate(`/notifications/${item.id}/read`, { method: 'POST' });
  };
  const visible = items.filter(
    (item) =>
      (filter === 'all' || (filter === 'read' ? item.is_read : !item.is_read)) &&
      `${item.title} ${item.message}`.toLowerCase().includes(search.toLowerCase())
  );
  return (
    <section className="notif-page">
      <header className="notif-page-head">
        <div className="notif-page-heading">
          <span className="notif-page-heading-icon">
            <Bell size={24} />
          </span>
          <div>
            <h2>Notifications</h2>
            <p>Latest 50 notifications</p>
          </div>
        </div>
        <div className="notif-page-actions">
          {admin ? (
            <button className="notif-btn notif-btn-primary" onClick={() => setCompose(true)}>
              <Send size={16} /> New announcement
            </button>
          ) : (
            <button
              className="notif-btn notif-btn-secondary"
              disabled={busy || !items.some((item) => !item.is_read)}
              onClick={() => mutate('/notifications/read-all', { method: 'POST' })}
            >
              <CheckCheck size={16} /> Mark all read
            </button>
          )}
        </div>
      </header>
      <div className="notif-inbox-panel">
        <div className="notif-inbox-toolbar">
          <div className="notif-inbox-label">
            <h3>{admin ? 'Sent announcements' : 'Inbox'}</h3>
            {!admin && (
              <span className="notif-inbox-count">
                {items.filter((item) => !item.is_read).length} unread
              </span>
            )}
          </div>
        </div>
        <div className="portal-actions">
          <input
            className="portal-input"
            type="search"
            aria-label="Search notifications"
            placeholder="Search notifications"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        {!admin && (
          <div className="notif-page-filters" role="group" aria-label="Filter notifications">
            {['all', 'unread', 'read'].map((value) => (
              <button
                key={value}
                className={`notif-filter${filter === value ? ' is-active' : ''}`}
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
              >
                {value[0].toUpperCase() + value.slice(1)}
              </button>
            ))}
          </div>
        )}
        {error && (
          <div role="alert">
            {error} <button onClick={load}>Retry</button>
          </div>
        )}
        {loading ? (
          <p role="status">Loading notifications…</p>
        ) : !visible.length ? (
          <p>No notifications to display.</p>
        ) : (
          <ul className="notif-page-list">
            {visible.map((item) => (
              <li
                key={item.id}
                className={`notif-card is-info${!admin && !item.is_read ? ' is-unread' : ''}`}
              >
                <button className="notif-card-main" onClick={() => openItem(item)}>
                  <span className="notif-card-icon">
                    <Bell size={18} />
                  </span>
                  <span className="notif-card-body">
                    <span className="notif-card-top">
                      <span className="notif-card-title">{item.title}</span>
                      <time className="notif-card-time" dateTime={item.created_at}>
                        {new Date(item.created_at).toLocaleDateString()}
                      </time>
                    </span>
                    <span className="notif-card-message">{item.message}</span>
                    <span className="notif-card-meta">
                      {item.sender_name && <span>{item.sender_name}</span>}
                      <span className="notif-chip">
                        {admin ? `${item.read_count || 0} read` : item.is_read ? 'Read' : 'Unread'}
                      </span>
                    </span>
                  </span>
                </button>
                {admin && (
                  <button
                    className="notif-btn notif-btn-secondary"
                    disabled={busy}
                    aria-label={`Delete ${item.title}`}
                    onClick={() => setSelected({ ...item, deleting: true })}
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      <Modal
        open={Boolean(selected)}
        title={selected?.deleting ? 'Delete announcement?' : selected?.title}
        onClose={busy ? undefined : () => setSelected(null)}
      >
        {selected?.sender_name && <p className="text-muted">From {selected.sender_name}</p>}
        <p>{selected?.message}</p>
        {selected?.deleting && (
          <button
            className="portal-btn-primary"
            disabled={busy}
            onClick={async () => {
              if (await mutate(`/notifications/${selected.id}`, { method: 'DELETE' }))
                setSelected(null);
            }}
          >
            Delete
          </button>
        )}
        <button className="secondary-button" disabled={busy} onClick={() => setSelected(null)}>
          Close
        </button>
      </Modal>
      <Modal
        open={compose}
        title="New announcement"
        onClose={busy ? undefined : () => setCompose(false)}
      >
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            if (
              await mutate('/notifications', {
                method: 'POST',
                body: JSON.stringify({ title: title.trim(), message: message.trim(), targetRole }),
              })
            ) {
              setCompose(false);
              setTitle('');
              setMessage('');
            }
          }}
        >
          <label>
            Audience
            <select
              className="portal-select"
              value={targetRole}
              onChange={(event) => setTargetRole(event.target.value)}
            >
              <option value="student">Students</option>
              <option value="teacher">Teachers</option>
              <option value="all">Everyone</option>
            </select>
          </label>
          <label>
            Title
            <input
              className="portal-input"
              required
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>
          <label>
            Message
            <textarea
              className="portal-input"
              required
              value={message}
              onChange={(event) => setMessage(event.target.value)}
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <button
            className="portal-btn-primary"
            disabled={busy || !title.trim() || !message.trim()}
          >
            {busy ? 'Sending…' : 'Send'}
          </button>
          <button
            type="button"
            className="secondary-button"
            disabled={busy}
            onClick={() => setCompose(false)}
          >
            Close
          </button>
        </form>
      </Modal>
    </section>
  );
}
