import React from 'react';
import { GraduationCap, Menu, X } from 'lucide-react';
import PortalNavbarActions from '../../../components/common/PortalNavbarActions.jsx';
import ProfileDropdown from './ProfileDropdown.jsx';

export default function PortalHeader({ user, sidebarOpen, setSidebarOpen, onRefresh, ...profile }) {
  const admin = user.role === 'admin';
  return (
    <header className="portal-topbar">
      <div className="portal-brand">
        <button
          type="button"
          className="portal-menu-toggle"
          onClick={() => setSidebarOpen((o) => !o)}
          aria-label="Toggle navigation menu"
        >
          {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
        <span className="portal-bff-badge">BFF</span>
        <div>
          <div className="portal-user-title">{admin ? user.name : 'Bright Future Foundation'}</div>
          <div className="portal-user-sub">{admin ? 'Admin Portal' : 'German CBT'}</div>
        </div>
        {admin && (
          <div className="portal-topbar-context">
            <GraduationCap size={17} />
            <span>German A1 CBT Practice</span>
          </div>
        )}
      </div>

      <div className="portal-topbar-actions">
        <PortalNavbarActions user={user} onRefresh={onRefresh} />

        <ProfileDropdown user={user} {...profile} />
      </div>
    </header>
  );
}
