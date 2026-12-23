import React, { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarClock,
  ChevronDown,
  FileText,
  History,
  Layers,
  LayoutGrid,
  LogOut,
  Menu,
  User,
  X,
} from 'lucide-react';
import StudentDashboardView from './StudentDashboardPage.jsx';
import PortalNavbarActions from '../../components/common/PortalNavbarActions.jsx';
import { usePortalRoute } from '../../hooks/usePortalRoute.js';
import StudentCoursesView from './StudentCoursesPage.jsx';
import StudentTestLibraryView from './StudentPracticeLibraryPage.jsx';
import StudentAssignedExamsView from './StudentAssignedExamsPage.jsx';
import StudentResultsView from './StudentResultsPage.jsx';
import PracticeHistoryView from '../reports/PracticeHistoryPage.jsx';
import AnalysisReportView from '../reports/AnalysisReportPage.jsx';
import ProfilePage from '../account/ProfilePage.jsx';
import { useOutsideMenuClose } from '../../hooks/useOutsideMenuClose.js';
import { TestSelectionPage } from './TestSelectionPage.jsx';
import '../../styles/portal.css';

const NAV_GROUPS = [
  {
    label: 'OVERVIEW',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
      { id: 'courses', label: 'My courses', icon: Layers },
    ],
  },
  {
    label: 'EXAMS',
    items: [
      { id: 'practice', label: 'Practice tests', icon: BookOpen },
      { id: 'assigned', label: 'Assigned exams', icon: CalendarClock },
    ],
  },
  {
    label: 'PERFORMANCE',
    items: [
      { id: 'results', label: 'My results', icon: FileText },
      { id: 'history', label: 'Attempt history', icon: History },
      { id: 'performance', label: 'My performance', icon: BarChart3 },
    ],
  },
  {
    label: 'ACCOUNT',
    items: [{ id: 'profile', label: 'My profile', icon: User }],
  },
];

function getInitials(name = '') {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || 'S'
  );
}

const VALID_SECTIONS = NAV_GROUPS.flatMap((g) => g.items.map((i) => i.id));

export default function StudentPortal({
  user,
  tests = [],
  initialTestId,
  initialSection = 'dashboard',
  returnKey = 0,
  loadingTestId,
  onSelectTest,
  onUserUpdated,
  onLogout,
}) {
  const [section, setRouteSection] = usePortalRoute('/student', VALID_SECTIONS, 'dashboard', {
    initialSection,
    returnKey,
  });
  const [practiceLevel, setPracticeLevel] = useState('A1');
  const [history, setHistory] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  useOutsideMenuClose(profileMenuOpen, () => setProfileMenuOpen(false));

  const navigateTo = (nextSection) => {
    if (nextSection !== section) {
      setHistory((prev) => [...prev, section]);
      setRouteSection(nextSection);
    }
    setSidebarOpen(false);
  };

  const goBack = () => {
    if (history.length > 0) {
      const prev = history[history.length - 1];
      setHistory((h) => h.slice(0, -1));
      setRouteSection(prev);
    } else {
      setRouteSection('dashboard');
    }
    setSidebarOpen(false);
  };

  const renderContent = () => {
    switch (section) {
      case 'dashboard':
        return (
          <StudentDashboardView
            user={user}
            tests={tests}
            onSelectTest={onSelectTest}
            onNavigate={navigateTo}
            onOpenLevel={(lvl) => {
              setPracticeLevel(lvl);
              navigateTo('practice');
            }}
          />
        );
      case 'courses':
        return (
          <StudentCoursesView
            onOpenLevel={(lvl) => {
              setPracticeLevel(lvl);
              navigateTo('practice');
            }}
            onNavigate={navigateTo}
          />
        );
      case 'assigned':
        return (
          <StudentAssignedExamsView
            onStartExam={(paperId, session) =>
              onSelectTest?.(paperId, null, {
                mode: 'exam',
                sessionId: session?.id || null,
                sessionTitle: session?.title || null,
                sessionDurationMinutes: session?.duration_minutes || null,
                batchName: session?.batch_name || null,
              })
            }
          />
        );
      case 'results':
        return <StudentResultsView />;
      case 'history':
        return <PracticeHistoryView role="student" />;
      case 'performance':
        return <AnalysisReportView role="student" />;
      case 'practice':
        return (
          <StudentTestLibraryView
            initialLevel={practiceLevel}
            onSelectTest={onSelectTest}
            loadingTestId={loadingTestId}
          />
        );
      case 'profile':
        return <ProfilePage user={user} onUserUpdated={onUserUpdated} />;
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
            <div className="portal-section-card" style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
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
            <div className="portal-user-title">Bright Future Foundation</div>
            <div className="portal-user-sub">German CBT</div>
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
                <span className="portal-profile-trigger-role">Student</span>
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
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </aside>

        <main className="portal-main" key={`${section}-${refreshKey}`}>
          {renderContent()}
        </main>
      </div>
    </div>
  );
}
