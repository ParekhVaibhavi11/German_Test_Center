import React, { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarClock,
  ChevronDown,
  FileCheck2,
  FolderTree,
  History,
  Layers,
  LogOut,
  User,
  Users,
} from 'lucide-react';
import UsersView from './UsersView.jsx';
import BatchesView from './BatchesView.jsx';
import CategoriesView from './CategoriesView.jsx';
import TestLibraryView from './TestLibraryView.jsx';
import '../../styles/portal.css';

const NAV_GROUPS = [
  {
    label: 'PEOPLE',
    items: [
      { id: 'users', label: 'Users', icon: Users },
      { id: 'batches', label: 'Batches', icon: Layers },
    ],
  },
  {
    label: 'EXAMS',
    items: [
      { id: 'sessions', label: 'Exam sessions', icon: CalendarClock },
      { id: 'library', label: 'Test library', icon: BookOpen },
      { id: 'categories', label: 'Categories', icon: FolderTree },
    ],
  },
  {
    label: 'PERFORMANCE',
    items: [
      { id: 'results', label: 'Results', icon: FileCheck2 },
      { id: 'analysis', label: 'Analysis', icon: BarChart3 },
    ],
  },
  {
    label: 'PRACTICE',
    items: [{ id: 'history', label: 'Practice history', icon: History }],
  },
];

function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'A';
}

export default function AdminPortal({ user, onLogout }) {
  const [section, setSection] = useState('users');
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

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
                    {item.label}
                  </button>
                );
              })}
            </div>
          ))}
        </aside>

        <main className="portal-main">
          {section === 'users' && <UsersView />}
          {section === 'batches' && <BatchesView />}
          {section === 'library' && <TestLibraryView />}
          {section === 'categories' && <CategoriesView />}
          {section === 'profile' && (
            <div className="portal-card" style={{ padding: 28, maxWidth: 640 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
                <span className="portal-avatar" style={{ width: 52, height: 52, fontSize: '1.1rem' }}>
                  {getInitials(user.name)}
                </span>
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.25rem' }}>{user.name}</h2>
                  <div style={{ color: '#6b7280', fontSize: '0.85rem' }}>
                    {user.email} &bull; <span className="portal-badge indigo">{user.role}</span>
                  </div>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, fontSize: '0.9rem' }}>
                <div>
                  <div style={{ color: '#6b7280', fontSize: '0.78rem' }}>Username</div>
                  <div style={{ fontWeight: 600 }}>{user.username || '-'}</div>
                </div>
                <div>
                  <div style={{ color: '#6b7280', fontSize: '0.78rem' }}>Mobile</div>
                  <div style={{ fontWeight: 600 }}>{user.mobile || '-'}</div>
                </div>
                <div>
                  <div style={{ color: '#6b7280', fontSize: '0.78rem' }}>Status</div>
                  <div><span className="portal-badge green">{user.status}</span></div>
                </div>
                <div>
                  <div style={{ color: '#6b7280', fontSize: '0.78rem' }}>Qualification</div>
                  <div style={{ fontWeight: 600 }}>{user.qualification || '-'}</div>
                </div>
              </div>
            </div>
          )}
          {!['users', 'batches', 'library', 'categories', 'profile'].includes(section) && (
            <div className="portal-card" style={{ padding: 32 }}>
              <h2 style={{ marginTop: 0 }}>Coming Next</h2>
              <p style={{ color: '#6b7280', marginBottom: 0 }}>
                This section ({section}) will be built next after you verify Users &amp; Approvals.
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
