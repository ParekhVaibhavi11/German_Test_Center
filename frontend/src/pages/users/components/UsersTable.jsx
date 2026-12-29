import React from 'react';
import { Check, UserCog, XCircle } from 'lucide-react';
import BulkSelectHeader from '../../../components/common/BulkSelectHeader.jsx';
import { RowMenu } from '../../../components/DirectoryUI.jsx';
import { formatRelativeActivity } from '../../../utils/formatters.js';
import { formatUserRole, userStatusMeta } from '../constants.js';

function getInitials(name = '') {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || 'U'
  );
}

export default function UsersTable({
  rows,
  loading,
  search,
  showActivity = false,
  batchLabel = 'Batch',
  selectedSet,
  allVisibleSelected,
  someVisibleSelected,
  onToggleAll,
  onToggleOne,
  quickSelectOptions,
  removingIds = [],
  onManage,
  onApprove,
  onReject,
}) {
  return (
    <div className="ud-table-wrap">
      <table className="ud-table">
        <thead>
          <tr>
            <th scope="col" style={{ width: 52, paddingRight: 0 }}>
              <BulkSelectHeader
                allSelected={allVisibleSelected}
                someSelected={someVisibleSelected}
                onToggleAll={onToggleAll}
                options={quickSelectOptions}
              />
            </th>
            <th scope="col">User</th>
            <th scope="col">Role</th>
            <th scope="col">{batchLabel}</th>
            <th scope="col">Status</th>
            {showActivity && <th scope="col">Last activity</th>}
            <th scope="col">
              <span className="ud-sr">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((u) => {
            const status = userStatusMeta(u.status);
            const rowBatchLabel =
              u.batches?.length > 0 ? u.batches.map((b) => b.name).join(', ') : '';

            return (
              <tr
                key={u.id}
                className={`ud-row ${removingIds.includes(u.id) ? 'row-removing' : ''} ${
                  selectedSet.has(u.id) ? 'is-selected' : ''
                }`}
              >
                <td style={{ width: 52, paddingRight: 0 }}>
                  <input
                    type="checkbox"
                    className="portal-bulk-checkbox"
                    checked={selectedSet.has(u.id)}
                    onChange={() => onToggleOne(u.id)}
                    aria-label={`Select ${u.name}`}
                  />
                </td>
                <td>
                  <div className="ud-cell-user">
                    <span
                      className={`ud-avatar is-circle ${u.is_online ? 'is-online' : ''}`}
                      aria-hidden="true"
                    >
                      {getInitials(u.name)}
                    </span>
                    <div className="ud-identity">
                      <button
                        type="button"
                        className="ud-name"
                        onClick={() => onManage(u)}
                      >
                        {u.name}
                      </button>
                      <span className="ud-email">{u.email}</span>
                      {!showActivity && u.is_online && <span className="ud-online">Online now</span>}
                    </div>
                  </div>
                </td>
                <td className="ud-cell-batch" style={{ whiteSpace: 'nowrap' }}>
                  {formatUserRole(u)}
                </td>
                <td className="ud-cell-batch">
                  {rowBatchLabel || <span className="ud-muted">—</span>}
                </td>
                <td>
                  <span className={`ud-status ${status.cls}`}>{status.label}</span>
                </td>
                {showActivity && (
                  <td className="ud-cell-batch" style={{ whiteSpace: 'nowrap' }}>
                    {u.is_online ? (
                      <span className="ud-online">Online now</span>
                    ) : (
                      formatRelativeActivity(u.last_activity_at)
                    )}
                  </td>
                )}
                <td className="ud-cell-actions">
                  <RowMenu
                    label={u.name}
                    items={[
                      {
                        key: 'manage',
                        label: 'Manage user',
                        icon: <UserCog size={15} />,
                        onPick: () => onManage(u),
                      },
                      u.status !== 'approved' && {
                        key: 'approve',
                        label: 'Approve user',
                        icon: <Check size={15} />,
                        onPick: () => onApprove(u),
                      },
                      u.status !== 'rejected' && {
                        key: 'reject',
                        label: 'Reject / Deactivate',
                        icon: <XCircle size={15} />,
                        danger: true,
                        onPick: () => onReject(u),
                      },
                    ]}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {!rows.length && (
        <div className="ud-empty">
          <strong>
            {loading
              ? 'Loading users…'
              : search
                ? 'No user matches that search'
                : 'No users found'}
          </strong>
          <p>
            {loading
              ? 'One moment.'
              : search
                ? 'Try a different name or email.'
                : 'Try changing your filters or create a new user.'}
          </p>
        </div>
      )}
    </div>
  );
}
