import React, { useState } from 'react';
import {
  ArrowLeft,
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
import TeacherDashboardView from './TeacherDashboardView.jsx';
import TeacherBatchesView from './TeacherBatchesView.jsx';
import TeacherStudentsView from './TeacherStudentsView.jsx';
import TestLibraryView from '../admin/TestLibraryView.jsx';
import ExamSessionsView from '../sessions/ExamSessionsView.jsx';
import WritingReviewView from './WritingReviewView.jsx';
import ResultsOverviewView from '../reports/ResultsOverviewView.jsx';
import PracticeHistoryView from '../reports/PracticeHistoryView.jsx';
import AnalysisReportView from '../reports/AnalysisReportView.jsx';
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
  const [history, setHistory] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedBatchId, setSelectedBatchId] = useState('');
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
        return <TeacherDashboardView onNavigate={navigateTo} />;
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
