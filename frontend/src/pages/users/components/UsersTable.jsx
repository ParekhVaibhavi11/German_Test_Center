import React from 'react';
import { Check, MoreVertical, UserCog, XCircle } from 'lucide-react';
import BulkSelectHeader from '../../../components/common/BulkSelectHeader.jsx';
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
  selectedSet,
  allVisibleSelected,
  someVisibleSelected,
  onToggleAll,
  onToggleOne,
  quickSelectOptions,
  removingIds = [],
  openMenuId,
  setOpenMenuId,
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
            <th scope="col">Batch</th>
            <th scope="col">Status</th>
            <th scope="col">
              <span className="ud-sr">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((u) => {
            const status = userStatusMeta(u.status);
            const batchLabel =
              u.batches?.length > 0 ? u.batches.map((b) => b.name).join(', ') : '';
            const isMenuOpen = openMenuId === u.id;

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
                      {u.is_online && <span className="ud-online">Online now</span>}
                    </div>
                  </div>
                </td>
                <td className="ud-cell-batch">{formatUserRole(u)}</td>
                <td className="ud-cell-batch">
                  {batchLabel || <span className="ud-muted">—</span>}
                </td>
                <td>
                  <span className={`ud-status ${status.cls}`}>{status.label}</span>
                </td>
                <td className="ud-cell-actions">
                  <div className="ud-menu-wrap portal-menu-wrap">
                    <button
                      type="button"
                      className="ud-menu-btn"
                      aria-label={`Actions for ${u.name}`}
                      aria-haspopup="menu"
                      aria-expanded={isMenuOpen}
                      onClick={() => setOpenMenuId(isMenuOpen ? null : u.id)}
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
                            onManage(u);
                          }}
                        >
                          <UserCog size={15} />
                          <span>Manage user</span>
                        </button>
                        {u.status !== 'approved' && (
                          <button
                            type="button"
                            className="ud-menu-item"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenuId(null);
                              onApprove(u);
                            }}
                          >
                            <Check size={15} />
                            <span>Approve user</span>
                          </button>
                        )}
                        {u.status !== 'rejected' && (
                          <button
                            type="button"
                            className="ud-menu-item is-danger"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenuId(null);
                              onReject(u);
                            }}
                          >
                            <XCircle size={15} />
                            <span>Reject / Deactivate</span>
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
