import React from 'react';
import { History } from 'lucide-react';

const ACTION_LABELS = {
  BATCH_CREATED: 'Batch Created',
  BATCH_UPDATED: 'Batch Updated',
  BATCH_ARCHIVED: 'Batch Archived',
  BATCH_RESTORED: 'Batch Restored',
  SCHEDULE_ADDED: 'Schedule Added',
  SCHEDULE_REMOVED: 'Schedule Removed',
  MEMBER_ASSIGNED: 'Member Assigned',
  MEMBER_ASSIGNED_OVERRIDE: 'Member Assigned (Override)',
  MEMBER_COURSES_UPDATED: 'Courses Updated',
  MEMBER_REMOVED: 'Member Removed',
  MEMBER_MOVED_OUT: 'Member Transferred',
};

function capitalize(str = '') {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : '';
}

function formatActivityDetails(details) {
  if (!details || typeof details !== 'object') return [];
  const parts = [];

  if (details.memberRole) {
    parts.push(`Role: ${capitalize(details.memberRole)}`);
  }
  if (Array.isArray(details.levels) && details.levels.length > 0) {
    parts.push(`Levels: ${details.levels.join(', ')}`);
  }
  if (details.level) {
    parts.push(`Level: ${details.level}`);
  }
  if (Array.isArray(details.daysOfWeek) && details.daysOfWeek.length > 0) {
    parts.push(`Days: ${details.daysOfWeek.join(', ')}`);
  } else if (Array.isArray(details.days_of_week) && details.days_of_week.length > 0) {
    parts.push(`Days: ${details.days_of_week.join(', ')}`);
  }
  if (details.startTime && details.endTime) {
    parts.push(`Time: ${details.startTime} – ${details.endTime}`);
  } else if (details.start_time && details.end_time) {
    parts.push(`Time: ${String(details.start_time).slice(0, 5)} – ${String(details.end_time).slice(0, 5)}`);
  }
  if (details.movedToBatchName) {
    parts.push(`Moved to: ${details.movedToBatchName}`);
  }
  if (details.conflictsOverridden > 0) {
    parts.push(`Conflicts overridden: ${details.conflictsOverridden}`);
  }
  if (details.name) {
    parts.push(`Name: ${details.name}`);
  }
  if (details.capacity) {
    parts.push(`Capacity: ${details.capacity}`);
  }
  if (details.timing) {
    parts.push(`Timing: ${details.timing}`);
  }
  if (details.status) {
    parts.push(`Status: ${capitalize(details.status)}`);
  }

  return parts;
}

export default function BatchActivityTab({ activity = [] }) {
  return (
    <div className="portal-table-wrap">
      <table className="portal-table">
        <thead>
          <tr>
            <th>Action</th>
            <th>Member</th>
            <th>Details / Reason</th>
            <th>Admin</th>
            <th>Timestamp</th>
          </tr>
        </thead>
        <tbody>
          {activity.length === 0 ? (
            <tr>
              <td colSpan={5} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>
                No audit activity recorded for this batch yet.
              </td>
            </tr>
          ) : (
            activity.map((item) => {
              const detailParts = formatActivityDetails(item.details);
              const actionLabel = ACTION_LABELS[item.action] || item.action;
              return (
                <tr key={item.id}>
                  <td>
                    <span className="portal-badge indigo" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <History size={12} />
                      {actionLabel}
                    </span>
                  </td>
                  <td>{item.target_user_name || '—'}</td>
                  <td style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
                    {item.reason && (
                      <div style={{ color: 'var(--text-primary)', marginBottom: detailParts.length ? 3 : 0 }}>
                        <strong>Reason:</strong> {item.reason}
                      </div>
                    )}
                    {detailParts.length > 0 ? (
                      <div style={{ color: 'var(--text-muted)' }}>{detailParts.join(' · ')}</div>
                    ) : (
                      !item.reason && <span style={{ color: 'var(--text-muted)' }}>—</span>
                    )}
                  </td>
                  <td>{item.actor_name || 'System'}</td>
                  <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                    {new Date(item.created_at).toLocaleString()}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
