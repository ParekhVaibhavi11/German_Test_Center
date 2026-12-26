import React from 'react';
import { LogOut } from 'lucide-react';
import PortalNavbarActions from '../../../components/common/PortalNavbarActions.jsx';

export default function PortalHeader({ user, sidebarOpen, setSidebarOpen, onRefresh, ...profile }) {
  return (
    <header className="portal-topbar portal-header">
      <div className="portal-brand">
        <img
          className="portal-brand-logo"
          src="/assets/bff-logo.png"
          alt="Bright Future Foundation"
        />
        <div>
          <a
            className="portal-user-title portal-profile-link"
            href={`/${user.role}/profile`}
            onClick={(event) => {
              if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              profile.navigateTo('profile');
            }}
          >
            {user.studentName || user.name || user.username}
          </a>
          <div className="portal-user-sub">{profile.roleLabel} portal</div>
        </div>
      </div>

      <div className="portal-topbar-actions">
        <PortalNavbarActions
          user={user}
          onRefresh={onRefresh}
          onViewAll={() => profile.navigateTo('notifications')}
        />

        <button
          className="link-button portal-logout"
          aria-label="Log out"
          onClick={profile.onLogout}
        >
          <LogOut size={15} />
          <span>Log out</span>
        </button>
      </div>
    </header>
  );
}
