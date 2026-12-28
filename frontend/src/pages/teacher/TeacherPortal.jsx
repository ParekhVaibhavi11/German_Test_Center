import React, { useState } from 'react';
import TeacherBatchesView from '../batches/TeacherBatchesPage.jsx';
import TeacherStudentsView from '../users/TeacherStudentsPage.jsx';
import TestLibraryView from '../library/LibraryPage.jsx';
import ExamSessionsView from '../sessions/ExamSessionsPage.jsx';
import WritingReviewView from '../results/WritingReviewPage.jsx';
import ResultsOverviewView from '../exam-results/ExamResultsPage.jsx';
import PracticeHistoryView from '../practice-history/PracticeHistoryPage.jsx';
import AnalysisReportView from '../analysis/AnalysisPage.jsx';
import ProfilePage from '../profile/ProfilePage.jsx';

export default function TeacherPortal({
  user,
  onUserUpdated,
  onLogout,
  section,
  navigateTo,
  refreshKey,
  groups,
}) {
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [performanceFocus, setPerformanceFocus] = useState(null);

  const renderContent = () => {
    switch (section) {
      case 'batches':
        return (
          <TeacherBatchesView
            onSelectBatch={(batchId) => {
              setSelectedBatchId(batchId);
              navigateTo('students');
            }}
            onNavigate={(target, focus) => { setPerformanceFocus(focus || null); navigateTo(target); }}
          />
        );
      case 'students':
        return (
          <TeacherStudentsView
            initialBatchId={selectedBatchId}
            onNavigate={(target, focus) => {
              setPerformanceFocus(focus || null);
              navigateTo(target);
            }}
          />
        );
      case 'sessions':
        return <ExamSessionsView />;
      case 'writing':
        return <WritingReviewView />;
      case 'results':
        return <ResultsOverviewView />;
      case 'analysis':
        return <AnalysisReportView role="teacher" focus={performanceFocus} />;
      case 'history':
        return <PracticeHistoryView role="teacher" />;
      case 'library':
        return <TestLibraryView />;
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
