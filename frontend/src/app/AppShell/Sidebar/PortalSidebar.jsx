import React, { useEffect, useRef } from 'react';
import {
  BarChart3,
  GraduationCap,
  History,
  LayoutGrid,
  Library,
  TrendingUp,
  UserRound,
  Users2,
} from 'lucide-react';

const NAV_ICONS = {
  Practice: LayoutGrid,
  Users: Users2,
  Teachers: GraduationCap,
  Students: GraduationCap,
  'Test library': Library,
  'Practice history': History,
  Results: BarChart3,
  Analysis: TrendingUp,
  Profile: UserRound,
};

export default function PortalSidebar({
  groups,
  section,
  sidebarOpen,
  onClose,
  navigateTo,
  unreadCount = 0,
}) {
  const navRef = useRef(null);
  useEffect(() => {
    navRef.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [section, unreadCount > 0]);
  return (
    <>
      {sidebarOpen && <div className="portal-sidebar-backdrop" onClick={onClose} />}
      <nav
        ref={navRef}
        aria-label="Portal navigation"
        className={`portal-sidebar ${sidebarOpen ? 'open' : ''}`}
      >
        {groups.map((group) => (
          <div key={group.label} className="portal-nav-group">
            <div className="portal-nav-label">{group.label}</div>
            {group.items.map((item) => {
              const Icon = NAV_ICONS[item.label] || item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`portal-nav-item ${section === item.id ? 'active' : ''}`}
                  aria-current={section === item.id ? 'page' : undefined}
                  onClick={(event) =>
                    navigateTo(
                      item.id,
                      event.currentTarget,
                      event.detail > 0 ? { x: event.clientX, y: event.clientY } : null
                    )
                  }
                >
                  <Icon size={16} aria-hidden="true" />
                  {item.label}
                  {item.id === 'notifications' && unreadCount > 0 && (
                    <span className="portal-nav-badge" aria-label={`${unreadCount} unread`}>
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>
    </>
  );
}
