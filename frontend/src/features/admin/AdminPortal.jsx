import React, { useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  CalendarClock,
  FileCheck2,
  FolderTree,
  GraduationCap,
  History,
  Layers,
  LogOut,
  Menu,
  RefreshCw,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import UsersView from './UsersView.jsx';
import BatchesView from './BatchesView.jsx';
import CategoriesView from './CategoriesView.jsx';
import TestLibraryView from './TestLibraryView.jsx';
import ExamSessionsView from '../sessions/ExamSessionsView.jsx';
import ResultsOverviewView from '../reports/ResultsOverviewView.jsx';
import PracticeHistoryView from '../reports/PracticeHistoryView.jsx';
import AnalysisReportView from '../reports/AnalysisReportView.jsx';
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
  const [section, setSection] = useState('library');
  const [history, setHistory] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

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
      setSection('users');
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
            <div className="portal-user-sub">Admin portal</div>
          </div>
        </div>

        <div className="portal-topbar-actions">
          <button
            type="button"
            className="portal-btn-outline"
            onClick={() => setRefreshKey((k) => k + 1)}
          >
            <RefreshCw size={14} />
            Refresh
          </button>
          <button type="button" className="portal-btn-logout" onClick={onLogout}>
            <LogOut size={15} />
            Log out
          </button>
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
          {section !== 'users' && (
            <button type="button" className="portal-back-btn" onClick={goBack}>
              <ArrowLeft size={14} />
              Back
            </button>
          )}
          {section === 'users' && <UsersView key={`users-${refreshKey}`} initialTab="all" />}
          {section === 'teachers' && <UsersView key={`teachers-${refreshKey}`} initialTab="teacher" />}
          {section === 'students' && <UsersView key={`students-${refreshKey}`} initialTab="student" />}
          {section === 'batches' && <BatchesView key={`batches-${refreshKey}`} />}
          {section === 'sessions' && <ExamSessionsView key={`sessions-${refreshKey}`} />}
          {section === 'library' && <TestLibraryView key={`library-${refreshKey}`} />}
          {section === 'categories' && <CategoriesView key={`categories-${refreshKey}`} />}
          {section === 'results' && <ResultsOverviewView key={`results-${refreshKey}`} />}
          {section === 'analysis' && <AnalysisReportView key={`analysis-${refreshKey}`} role="admin" />}
          {section === 'history' && <PracticeHistoryView key={`history-${refreshKey}`} role="admin" />}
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
          {!['users', 'teachers', 'students', 'batches', 'sessions', 'library', 'categories', 'results', 'analysis', 'history', 'profile'].includes(section) && (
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
