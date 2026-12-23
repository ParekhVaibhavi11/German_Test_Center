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
  Menu,
  User,
  Users,
  X,
} from 'lucide-react';
import TeacherDashboardView from './TeacherDashboardPage.jsx';
import PortalNavbarActions from '../../components/common/PortalNavbarActions.jsx';
import { usePortalRoute } from '../../hooks/usePortalRoute.js';
import TeacherBatchesView from './TeacherBatchesPage.jsx';
import TeacherStudentsView from './TeacherStudentsPage.jsx';
import TestLibraryView from '../admin/TestLibraryPage.jsx';
import ExamSessionsView from '../sessions/ExamSessionsPage.jsx';
import WritingReviewView from './WritingReviewPage.jsx';
import ResultsOverviewView from '../reports/ResultsOverviewPage.jsx';
import PracticeHistoryView from '../reports/PracticeHistoryPage.jsx';
import AnalysisReportView from '../reports/AnalysisReportPage.jsx';
import ProfilePage from '../account/ProfilePage.jsx';
import { useOutsideMenuClose } from '../../hooks/useOutsideMenuClose.js';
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
      .join('') || 'T'
  );
}

const VALID_SECTIONS = NAV_GROUPS.flatMap((g) => g.items.map((i) => i.id));

export default function TeacherPortal({ user, onUserUpdated, onLogout }) {
  const [section, setRouteSection] = usePortalRoute('/teacher', VALID_SECTIONS, 'dashboard');
  const [history, setHistory] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedBatchId, setSelectedBatchId] = useState('');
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
        return <TeacherDashboardView user={user} onNavigate={navigateTo} />;
      case 'batches':
        return (
          <TeacherBatchesView
            onSelectBatch={(batchId) => {
              setSelectedBatchId(batchId);
              navigateTo('students');
            }}
          />
        );
      case 'students':
        return <TeacherStudentsView initialBatchId={selectedBatchId} />;
      case 'sessions':
        return <ExamSessionsView />;
      case 'writing':
        return <WritingReviewView />;
      case 'results':
        return <ResultsOverviewView />;
      case 'analysis':
        return <AnalysisReportView role="teacher" />;
      case 'history':
        return <PracticeHistoryView role="teacher" />;
      case 'library':
        return <TestLibraryView />;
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
                <span className="portal-profile-trigger-role">Teacher</span>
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
