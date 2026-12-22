import React, { useState } from 'react';
import {
  ArrowLeft,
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
import StudentDashboardView from './StudentDashboardView.jsx';
import StudentCoursesView from './StudentCoursesView.jsx';
import StudentTestLibraryView from './StudentTestLibraryView.jsx';
import StudentAssignedExamsView from './StudentAssignedExamsView.jsx';
import StudentResultsView from './StudentResultsView.jsx';
import PracticeHistoryView from '../reports/PracticeHistoryView.jsx';
import AnalysisReportView from '../reports/AnalysisReportView.jsx';
import { TestSelectionPage } from '../catalog/TestSelectionPage.jsx';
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

export default function StudentPortal({
  user,
  tests = [],
  initialTestId,
  loadingTestId,
  onSelectTest,
  onLogout,
}) {
  const [section, setSection] = useState('dashboard');
  const [practiceLevel, setPracticeLevel] = useState('A1');
  const [history, setHistory] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const navigateTo = (nextSection) => {
    if (nextSection !== section) {
      setHistory((prev) => [...prev, section]);
      setSection(nextSection);
    }
    setSidebarOpen(false);
  };

  const goBack = () => {
    if (history.length > 0) {
      const prev = history[history.length - 1];
      setHistory((h) => h.slice(0, -1));
      setSection(prev);
    } else {
      setSection('dashboard');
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
        return <StudentCoursesView />;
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
        return (
          <div>
            <div className="portal-page-header">
              <div>
                <h1 className="portal-page-title">My profile</h1>
                <p className="portal-page-sub">Your student account details</p>
              </div>
            </div>
            <div className="portal-section-card" style={{ maxWidth: 540, lineHeight: 1.9, fontSize: '0.92rem' }}>
              <div><strong>Name:</strong> {user.name}</div>
              <div><strong>Username:</strong> {user.username || '-'}</div>
              <div><strong>Email:</strong> {user.email}</div>
              <div><strong>Mobile:</strong> {user.mobile || '-'}</div>
              <div><strong>Qualification:</strong> {user.qualification || '-'}</div>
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
                    navigateTo('profile');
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

        <main className="portal-main">
          {section !== 'dashboard' && (
            <button type="button" className="portal-back-btn" onClick={goBack}>
              <ArrowLeft size={14} />
              Back
            </button>
          )}
          {renderContent()}
        </main>
      </div>
    </div>
  );
}
