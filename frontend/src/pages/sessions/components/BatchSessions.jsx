import React, { useState } from 'react';
import {
  CalendarPlus,
  ChevronLeft,
  ClipboardList,
  MoreVertical,
  Search,
  Users,
  XCircle,
} from 'lucide-react';
import { useOutsideMenuClose } from '../../../hooks/useOutsideMenuClose.js';
import '../../../shared/styles/directory.css';

const countText = (n, one, many = `${one}s`) =>
  `${Number(n || 0).toLocaleString()} ${Number(n || 0) === 1 ? one : many}`;

function statusMeta(status) {
  if (status === 'open') return { label: 'Open now', cls: 'is-active' };
  if (status === 'upcoming') return { label: 'Upcoming', cls: 'is-upcoming' };
  if (status === 'cancelled') return { label: 'Cancelled', cls: 'is-cancelled' };
  return { label: 'Ended', cls: 'is-inactive' };
}

export default function BatchSessions({
  batch,
  sessions,
  counts,
  statusTab,
  onStatusTabChange,
  search,
  onSearchChange,
  loading,
  error,
  formatDateTime,
  onBack,
  onSchedule,
  onOpenParticipants,
  onCancel,
}) {
  const [openMenuId, setOpenMenuId] = useState(null);
  useOutsideMenuClose(openMenuId !== null, () => setOpenMenuId(null));

  const tabs = [
    { id: 'all', label: 'All', count: counts?.all ?? 0 },
    { id: 'upcoming', label: 'Upcoming', count: counts?.upcoming ?? 0 },
    { id: 'open', label: 'Open now', count: counts?.open ?? 0 },
    { id: 'ended', label: 'Ended', count: counts?.ended ?? 0 },
    { id: 'cancelled', label: 'Cancelled', count: counts?.cancelled ?? 0 },
  ];

  return (
    <section className="ud">
      <div style={{ padding: '16px 22px 0' }}>
        <button
          type="button"
          onClick={onBack}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            background: 'none',
            border: 0,
            padding: 0,
            color: 'var(--ud-accent)',
            font: 'inherit',
            fontSize: 13.5,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          <ChevronLeft size={15} /> All batches
        </button>
      </div>

      <header className="ud-head" style={{ paddingTop: 10 }}>
        <div>
          <h2 className="ud-title">{batch?.name}</h2>
          <p className="ud-sub">
            {countText(counts?.all ?? 0, 'exam')} · {counts?.upcoming ?? 0} upcoming ·{' '}
            {counts?.open ?? 0} open now · {countText(batch?.student_count ?? 0, 'student')} · times in Asia/Kolkata
          </p>
        </div>
        <button type="button" className="ud-create" onClick={onSchedule}>
          <CalendarPlus size={16} /> Schedule exam
        </button>
      </header>

      <div className="ud-tabs" role="tablist" aria-label="Filter exam sessions by status">
        {tabs.map((tab) => {
          const isCurrent = statusTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              className={`ud-tab ${isCurrent ? 'is-current' : ''}`}
              onClick={() => {
                onStatusTabChange(tab.id);
                setOpenMenuId(null);
              }}
            >
              <span>{tab.label}</span>
              <span className="ud-tab-count">{tab.count}</span>
            </button>
          );
        })}
      </div>

      <div className="ud-filters">
        <div className="ud-search">
          <Search size={15} aria-hidden="true" />
          <input
            type="text"
            value={search}
            placeholder="Search exam papers"
            aria-label="Search exam papers"
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
        {search && (
          <button type="button" className="ud-clear" onClick={() => onSearchChange('')}>
            Clear search
          </button>
        )}
      </div>

      {error && (
        <p className="ud-error" role="alert">
          {error}
        </p>
      )}

      <div className="ud-table-wrap">
        <table className="ud-table">
          <thead>
            <tr>
              <th scope="col">Exam</th>
              <th scope="col">Starts</th>
              <th scope="col">Length</th>
              <th scope="col">Participants</th>
              <th scope="col">Status</th>
              <th scope="col">
                <span className="ud-sr">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((s) => {
              const meta = statusMeta(s.status);
              const isMenuOpen = openMenuId === s.id;
              const canCancel = s.status !== 'cancelled' && s.status !== 'ended';

              return (
                <tr key={s.id} className="ud-row">
                  <td>
                    <div className="ud-cell-user">
                      <span className="ud-avatar" aria-hidden="true">
                        <ClipboardList size={16} />
                      </span>
                      <div className="ud-identity">
                        <button
                          type="button"
                          className="ud-name"
                          onClick={() => onOpenParticipants(s)}
                        >
                          {s.title}
                        </button>
                        <span className="ud-email">Whole batch</span>
                      </div>
                    </div>
                  </td>
                  <td className="ud-cell-batch">{formatDateTime(s.start_time)}</td>
                  <td className="ud-cell-batch">{s.duration_minutes} min</td>
                  <td className="ud-cell-batch">{countText(s.participant_count ?? 0, 'student')}</td>
                  <td>
                    <span className={`ud-status ${meta.cls}`}>{meta.label}</span>
                  </td>
                  <td className="ud-cell-actions">
                    <div className="ud-menu-wrap portal-menu-wrap">
                      <button
                        type="button"
                        className="ud-menu-btn"
                        aria-label={`Actions for ${s.title}`}
                        aria-haspopup="menu"
                        aria-expanded={isMenuOpen}
                        onClick={() => setOpenMenuId(isMenuOpen ? null : s.id)}
                      >
                        <MoreVertical size={16} />
                      </button>
                      {isMenuOpen && (
                        <div className="ud-menu" role="menu">
                          <button
                            type="button"
                            className="ud-menu-item"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenuId(null);
                              onOpenParticipants(s);
                            }}
                          >
                            <Users size={15} />
                            <span>Attendance &amp; results</span>
                          </button>
                          {canCancel && (
                            <button
                              type="button"
                              className="ud-menu-item is-danger"
                              role="menuitem"
                              onClick={() => {
                                setOpenMenuId(null);
                                onCancel(s.id);
                              }}
                            >
                              <XCircle size={15} />
                              <span>Cancel exam</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {!sessions.length && (
          <div className="ud-empty">
            <strong>
              {loading
                ? 'Loading exam sessions…'
                : search
                  ? 'No exam matches that search'
                  : 'No exam sessions yet'}
            </strong>
            <p>
              {loading
                ? 'One moment.'
                : search
                  ? 'Try a different paper name.'
                  : 'Click Schedule exam to add one for this batch.'}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
