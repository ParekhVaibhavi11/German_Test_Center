import React, { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarClock,
  ChevronDown,
  FileCheck2,
  FolderTree,
  GraduationCap,
  History,
  Layers,
  LogOut,
  Menu,
  User,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import UsersView from './UsersPage.jsx';
import PortalNavbarActions from '../../components/common/PortalNavbarActions.jsx';
import { usePortalRoute } from '../../hooks/usePortalRoute.js';
import BatchesView from './BatchesPage.jsx';
import BatchDetailsPage from './BatchDetailsPage.jsx';
import CategoriesView from './CategoriesPage.jsx';
import TestLibraryView from './TestLibraryPage.jsx';
import ExamSessionsView from '../sessions/ExamSessionsPage.jsx';
import ResultsOverviewView from '../reports/ResultsOverviewPage.jsx';
import PracticeHistoryView from '../reports/PracticeHistoryPage.jsx';
import AnalysisReportView from '../reports/AnalysisReportPage.jsx';
import ProfilePage from '../account/ProfilePage.jsx';
import { useOutsideMenuClose } from '../../hooks/useOutsideMenuClose.js';
import '../../styles/portal.css';

const NAV_GROUPS = [
  {
    label: 'PEOPLE',
    items: [
      { id: 'users', label: 'Users', icon: Users },
      { id: 'teachers', label: 'Teachers', icon: GraduationCap },
      { id: 'students', label: 'Students', icon: UserRound },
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
    label: 'HISTORY',
    items: [{ id: 'history', label: 'Exam history', icon: History }],
  },
  {
    label: 'ACCOUNT',
    items: [{ id: 'profile', label: 'My profile', icon: User }],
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

const VALID_SECTIONS = NAV_GROUPS.flatMap((g) => g.items.map((i) => i.id));

export default function AdminPortal({ user, onUserUpdated, onLogout }) {
  const [section, setRouteSection, subPath] = usePortalRoute('/admin', VALID_SECTIONS, 'library');
  const [history, setHistory] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  useOutsideMenuClose(profileMenuOpen, () => setProfileMenuOpen(false));

  const navigateTo = (nextTarget) => {
    if (nextTarget !== section || subPath) {
      setHistory((prev) => [...prev, subPath ? `${section}/${subPath}` : section]);
      setRouteSection(nextTarget);
    }
    setSidebarOpen(false);
  };

  const goBack = () => {
    if (history.length > 0) {
      const prev = history[history.length - 1];
      setHistory((h) => h.slice(0, -1));
      setRouteSection(prev);
    } else {
      setRouteSection('users');
    }
    setSidebarOpen(false);
  };

  return (
    <div className="portal-shell">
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
            <div className="portal-user-title">{user.name}</div>
            <div className="portal-user-sub">Admin Portal</div>
          </div>
          <div className="portal-topbar-context">
            <GraduationCap size={17} />
            <span>German A1 CBT Practice</span>
          </div>
        </div>

        <div className="portal-topbar-actions">
          <PortalNavbarActions user={user} onRefresh={() => setRefreshKey((k) => k + 1)} />

          <div className="portal-menu-wrap">
            <button
              type="button"
              className="portal-profile-trigger"
              onClick={() => setProfileMenuOpen((o) => !o)}
            >
              <span className="portal-avatar" style={{ width: 30, height: 30, fontSize: '0.75rem' }}>
                {getInitials(user.name)}
              </span>
              <span className="portal-profile-trigger-meta">
                <span className="portal-profile-trigger-name">{user.name}</span>
                <span className="portal-profile-trigger-role">Admin</span>
              </span>
              <ChevronDown size={14} color="#64748b" />
            </button>

            {profileMenuOpen && (
              <div className="portal-menu-dropdown" style={{ minWidth: 215 }}>
                <div className="portal-menu-header">
                  <div style={{ fontWeight: 700, fontSize: '0.84rem', color: 'var(--text-primary)' }}>{user.name}</div>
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
                  onClick={onLogout}
                >
                  <LogOut size={14} />
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="portal-body">
        {sidebarOpen && (
          <div
            className="portal-sidebar-backdrop"
            onClick={() => setSidebarOpen(false)}
          />
        )}
        <aside className={`portal-sidebar ${sidebarOpen ? 'open' : ''}`}>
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

        <main className="portal-main">
          {section === 'users' && <UsersView key={`users-${refreshKey}`} initialTab="all" />}
          {section === 'teachers' && <UsersView key={`teachers-${refreshKey}`} initialTab="teacher" />}
          {section === 'students' && <UsersView key={`students-${refreshKey}`} initialTab="student" />}
          {section === 'batches' && subPath ? (
            <BatchDetailsPage
              key={`batch-${subPath}-${refreshKey}`}
              batchId={Number(subPath)}
              onBack={() => navigateTo('batches')}
            />
          ) : section === 'batches' ? (
            <BatchesView
              key={`batches-${refreshKey}`}
              onOpenBatch={(id) => navigateTo(`batches/${id}`)}
            />
          ) : null}
          {section === 'sessions' && <ExamSessionsView key={`sessions-${refreshKey}`} />}
          {section === 'library' && <TestLibraryView key={`library-${refreshKey}`} />}
          {section === 'categories' && <CategoriesView key={`categories-${refreshKey}`} />}
          {section === 'results' && <ResultsOverviewView key={`results-${refreshKey}`} role="admin" />}
          {section === 'analysis' && <AnalysisReportView key={`analysis-${refreshKey}`} role="admin" />}
          {section === 'history' && <PracticeHistoryView key={`history-${refreshKey}`} role="admin" />}
          {section === 'profile' && (
            <ProfilePage key={`profile-${refreshKey}`} user={user} onUserUpdated={onUserUpdated} />
          )}
          {!['users', 'teachers', 'students', 'batches', 'sessions', 'library', 'categories', 'results', 'analysis', 'history', 'profile'].includes(section) && (
            <div className="portal-card" style={{ padding: 32 }}>
              <h2 style={{ marginTop: 0 }}>Coming Next</h2>
              <p style={{ color: 'var(--text-muted)', marginBottom: 0 }}>
                This section ({section}) will be built next after you verify Users &amp; Approvals.
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
