import React, { useState } from 'react';
import StudentTestLibraryView from '../practice/PracticePage.jsx';
import StudentAssignedExamsView from '../sessions/components/StudentSessions.jsx';
import StudentResultsView from '../exam-results/StudentResultsPage.jsx';
import PracticeHistoryView from '../practice-history/PracticeHistoryPage.jsx';
import AnalysisReportView from '../analysis/AnalysisPage.jsx';
import ProfilePage from '../profile/ProfilePage.jsx';

export default function StudentPortal({
  user,
  onUserUpdated,
  onLogout,
  section,
  navigateTo,
  refreshKey,
  groups,
  tests = [],
  loadingTestId,
  onSelectTest,
}) {
  const [practiceLevel, setPracticeLevel] = useState('A1');

  const renderContent = () => {
    switch (section) {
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
        return <StudentResultsView user={user} />;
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
        return <ProfilePage user={user} onUserUpdated={onUserUpdated} onLogout={onLogout} />;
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
            <div
              className="portal-section-card"
              style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}
            >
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
