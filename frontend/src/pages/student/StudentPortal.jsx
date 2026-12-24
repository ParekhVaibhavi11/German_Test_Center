import React, { useState } from 'react';
import StudentDashboardView from './StudentDashboardPage.jsx';
import StudentCoursesView from './StudentCoursesPage.jsx';
import StudentTestLibraryView from './StudentPracticeLibraryPage.jsx';
import StudentAssignedExamsView from './StudentAssignedExamsPage.jsx';
import StudentResultsView from './StudentResultsPage.jsx';
import PracticeHistoryView from '../reports/PracticeHistoryPage.jsx';
import AnalysisReportView from '../reports/AnalysisReportPage.jsx';
import ProfilePage from '../account/ProfilePage.jsx';

export default function StudentPortal({ user, onUserUpdated, section, navigateTo, refreshKey, groups, tests = [], loadingTestId, onSelectTest }) {
  const [practiceLevel, setPracticeLevel] = useState('A1');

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
        const current = groups.flatMap((g) => g.items).find((i) => i.id === section);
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
    <main className="portal-main" key={`${section}-${refreshKey}`}>
      {renderContent()}
    </main>
  );
}
