import React, { useEffect, useState } from 'react';
import UsersView from './UsersPage.jsx';
import BatchesView from './BatchesPage.jsx';
import BatchDetailsPage from './BatchDetailsPage.jsx';
import CategoriesView from './CategoriesPage.jsx';
import TestLibraryView from './TestLibraryPage.jsx';
import ExamSessionsView from '../sessions/ExamSessionsPage.jsx';
import ResultsOverviewView from '../reports/ResultsOverviewPage.jsx';
import PracticeHistoryView from '../reports/PracticeHistoryPage.jsx';
import AnalysisReportView from '../reports/AnalysisReportPage.jsx';
import ProfilePage from '../account/ProfilePage.jsx';

export default function AdminPortal({ user, onUserUpdated, section, navigateTo, refreshKey, subPath }) {
  const [selectedBatchFilter, setSelectedBatchFilter] = useState('');

  useEffect(() => {
    if (section !== 'students') {
      setSelectedBatchFilter('');
    }
  }, [section]);

  return (
    <main className="portal-main">
      {section === 'users' && <UsersView key={`users-${refreshKey}`} initialTab="all" />}
      {section === 'teachers' && <UsersView key={`teachers-${refreshKey}`} initialTab="teacher" />}
      {section === 'students' && (
        <UsersView
          key={`students-${selectedBatchFilter}-${refreshKey}`}
          initialTab="student"
          initialBatchId={selectedBatchFilter}
          onClearBatchFilter={() => setSelectedBatchFilter('')}
        />
      )}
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
          onViewStudents={(id) => {
            setSelectedBatchFilter(String(id));
            navigateTo('students');
          }}
          onNavigate={navigateTo}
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
  );
}
