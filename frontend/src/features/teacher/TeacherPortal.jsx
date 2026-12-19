import React, { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarClock,
  ChevronDown,
  ClipboardCheck,
  FileText,
  History,
  Layers,
  LayoutGrid,
  Library,
  LogOut,
  User,
  Users,
} from 'lucide-react';
import TeacherDashboardView from './TeacherDashboardView.jsx';
import '../../styles/portal.css';

const NAV_GROUPS = [
  {
    label: 'OVERVIEW',
    items: [{ id: 'dashboard', label: 'Dashboard', icon: LayoutGrid }],
  },
  {
    label: 'PEOPLE',
    items: [
      { id: 'batches', label: 'My batches', icon: Layers },
      { id: 'students', label: 'My students', icon: Users },
    ],
  },
  {
    label: 'EXAMS',
    items: [
      { id: 'sessions', label: 'Exam sessions', icon: CalendarClock },
      { id: 'library', label: 'Test library', icon: BookOpen },
      { id: 'questions', label: 'Question bank', icon: Library },
      { id: 'writing', label: 'Writing review', icon: ClipboardCheck },
    ],
  },
  {
    label: 'PERFORMANCE',
    items: [
      { id: 'results', label: 'Results', icon: FileText },
      { id: 'analysis', label: 'Analysis', icon: BarChart3 },
    ],
  },
  {
    label: 'PRACTICE',
    items: [{ id: 'history', label: 'Practice history', icon: History }],
  },
];

function getInitials(name = '') {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || 'T'
  );
}

export default function TeacherPortal({ user, onLogout }) {
  const [section, setSection] = useState('dashboard');
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const renderContent = () => {
    switch (section) {
      case 'dashboard':
        return <TeacherDashboardView onNavigate={setSection} />;
      case 'profile':
        return (
          <div>
            <div className="portal-page-header">
              <div>
                <h1 className="portal-page-title">My profile</h1>
                <p className="portal-page-sub">Your teacher account details</p>
              </div>
            </div>
            <div className="portal-section-card" style={{ maxWidth: 540, lineHeight: 1.9, fontSize: '0.92rem' }}>
              <div><strong>Name:</strong> {user.name}</div>
              <div><strong>Username:</strong> {user.username || '-'}</div>
              <div><strong>Email:</strong> {user.email}</div>
              <div><strong>Mobile:</strong> {user.mobile || '-'}</div>
              <div><strong>Role:</strong> {user.role}</div>
              <div><strong>Status:</strong> {user.status || 'active'}</div>
            </div>
          </div>
        );
      default: {
        const current = NAV_GROUPS.flatMap((g) => g.items).find((i) => i.id === section);
        return (
          <div>
            <div className="portal-page-header">
              <div>
                <h1 className="portal-page-title">{current?.label || 'Coming soon'}</h1>
                <p className="portal-page-sub">This module will be connected next.</p>
              </div>
            </div>
            <div className="portal-section-card" style={{ color: '#6b7280', fontSize: '0.9rem' }}>
              No items to display yet.
            </div>
          </div>
        );
      }
    }
  };

  return (
    <div className="portal-shell">
      <header className="portal-topbar">
        <div className="portal-brand">
          <span className="portal-bff-badge">BFF</span>
          <div>
            <div className="portal-user-title">Bright Future Foundation</div>
            <div className="portal-user-sub">German CBT</div>
          </div>
        </div>

        <div className="portal-topbar-actions">
          <div className="portal-menu-wrap">
            <button
              type="button"
              className="portal-btn-outline"
              onClick={() => setProfileMenuOpen((o) => !o)}
              style={{ gap: 8 }}
            >
              <span className="portal-avatar" style={{ width: 26, height: 26, fontSize: '0.72rem' }}>
                {getInitials(user.name)}
              </span>
              <span>{user.name}</span>
              <ChevronDown size={14} />
            </button>

            {profileMenuOpen && (
              <div className="portal-menu-dropdown" style={{ minWidth: 190 }}>
                <button
                  type="button"
                  className="portal-menu-item"
                  onClick={() => {
                    setSection('profile');
                    setProfileMenuOpen(false);
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <User size={14} />
                    My Profile
                  </span>
                </button>
                <button
                  type="button"
                  className="portal-menu-item danger"
                  onClick={onLogout}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <LogOut size={14} />
                    Sign out
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="portal-body">
        <aside className="portal-sidebar">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="portal-nav-group">
              <div className="portal-nav-label">{group.label}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`portal-nav-item ${section === item.id ? 'active' : ''}`}
                    onClick={() => setSection(item.id)}
                  >
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </aside>

        <main className="portal-main">{renderContent()}</main>
      </div>
    </div>
  );
}
