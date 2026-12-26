import React from 'react';
import { ChevronDown, LogOut, User } from 'lucide-react';
import { useOutsideMenuClose } from '../../../hooks/useOutsideMenuClose.js';

function getInitials(name = '', roleLabel) {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || roleLabel[0]
  );
}

export default function ProfileDropdown({
  user,
  roleLabel,
  profileMenuOpen,
  setProfileMenuOpen,
  navigateTo,
  onLogout,
}) {
  useOutsideMenuClose(profileMenuOpen, () => setProfileMenuOpen(false));

  return (
    <div className="portal-menu-wrap">
      <button
        type="button"
        className="portal-profile-trigger"
        aria-expanded={profileMenuOpen}
        onClick={() => setProfileMenuOpen((o) => !o)}
      >
        <span className="portal-avatar" style={{ width: 30, height: 30, fontSize: '0.75rem' }}>
          {getInitials(user.name, roleLabel)}
        </span>
        <span className="portal-profile-trigger-meta">
          <span className="portal-profile-trigger-name">{user.name}</span>
          <span className="portal-profile-trigger-role">{roleLabel}</span>
        </span>
        <ChevronDown size={14} color="#64748b" />
      </button>

      {profileMenuOpen && (
        <div className="portal-menu-dropdown" style={{ minWidth: 215 }}>
          <div className="portal-menu-header">
            <div style={{ fontWeight: 700, fontSize: '0.84rem', color: 'var(--text-primary)' }}>
              {user.name}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{user.email}</div>
          </div>
          <button
            type="button"
            className="portal-menu-item"
            onClick={() => {
              navigateTo('profile');
              setProfileMenuOpen(false);
            }}
          >
            <User size={14} />
            My Profile
          </button>
          <div className="portal-menu-divider" />
          <button
            type="button"
            className="portal-menu-item danger"
            onClick={() => {
              setProfileMenuOpen(false);
              onLogout();
            }}
          >
            <LogOut size={14} />
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
