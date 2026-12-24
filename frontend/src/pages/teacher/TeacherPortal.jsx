import React, { useState } from 'react';
import TeacherDashboardView from './TeacherDashboardPage.jsx';
import TeacherBatchesView from './TeacherBatchesPage.jsx';
import TeacherStudentsView from './TeacherStudentsPage.jsx';
import TestLibraryView from '../admin/TestLibraryPage.jsx';
import ExamSessionsView from '../sessions/ExamSessionsPage.jsx';
import WritingReviewView from './WritingReviewPage.jsx';
import ResultsOverviewView from '../reports/ResultsOverviewPage.jsx';
import PracticeHistoryView from '../reports/PracticeHistoryPage.jsx';
import AnalysisReportView from '../reports/AnalysisReportPage.jsx';
import ProfilePage from '../account/ProfilePage.jsx';

export default function TeacherPortal({ user, onUserUpdated, section, navigateTo, refreshKey, groups }) {
  const [selectedBatchId, setSelectedBatchId] = useState('');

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
