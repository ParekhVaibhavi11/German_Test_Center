import React from 'react';
import { History } from 'lucide-react';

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
            activity.map((item) => (
              <tr key={item.id}>
                <td>
                  <span className="portal-badge indigo" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <History size={12} />
                    {item.action}
                  </span>
                </td>
                <td>{item.target_user_name || '—'}</td>
                <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  {item.reason ? <div><strong>Reason:</strong> {item.reason}</div> : null}
                  {item.details && Object.keys(item.details).length > 0 ? (
                    <div style={{ color: 'var(--text-muted)' }}>{JSON.stringify(item.details)}</div>
                  ) : null}
                </td>
                <td>{item.actor_name || 'System'}</td>
                <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                  {new Date(item.created_at).toLocaleString()}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
