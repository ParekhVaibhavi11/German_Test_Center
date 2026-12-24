import React from 'react';

export default function PortalSidebar({ groups, section, sidebarOpen, onClose, navigateTo }) {
  return (
    <>
      {sidebarOpen && (
        <div
          className="portal-sidebar-backdrop"
          onClick={onClose}
        />
      )}
      <aside className={`portal-sidebar ${sidebarOpen ? 'open' : ''}`}>
        {groups.map((group) => (
          <div key={group.label} className="portal-nav-group">
            <div className="portal-nav-label">{group.label}</div>
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`portal-nav-item ${section === item.id ? 'active' : ''}`}
                  onClick={() => navigateTo(item.id)}
                >
                  <Icon size={16} />
                  {item.label}
                </button>
              );
            })}
          </div>
        ))}
      </aside>
    </>
  );
}
