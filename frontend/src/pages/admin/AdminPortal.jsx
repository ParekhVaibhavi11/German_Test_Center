import React, { useEffect, useState } from 'react';
import UsersView from '../users/UsersPage.jsx';
import BatchesView from '../batches/BatchesPage.jsx';
import BatchDetailsPage from '../batches/BatchDetailsPage.jsx';
import CategoriesView from './CategoriesPage.jsx';
import TestLibraryView from '../library/LibraryPage.jsx';
import ExamSessionsView from '../sessions/ExamSessionsPage.jsx';
import ResultsOverviewView from '../exam-results/ExamResultsPage.jsx';
import PracticeHistoryView from '../practice-history/PracticeHistoryPage.jsx';
import AnalysisReportView from '../analysis/AnalysisPage.jsx';
import ProfilePage from '../profile/ProfilePage.jsx';

export default function AdminPortal({
  user,
  onUserUpdated,
  onLogout,
  section,
  navigateTo,
  refreshKey,
  subPath,
}) {
  const [selectedBatchFilter, setSelectedBatchFilter] = useState('');
  const [performanceFocus, setPerformanceFocus] = useState(null);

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
          onNavigate={(target, focus) => { setPerformanceFocus(focus || null); navigateTo(target); }}
        />
      ) : null}
      {section === 'sessions' && <ExamSessionsView key={`sessions-${refreshKey}`} />}
      {section === 'library' && <TestLibraryView key={`library-${refreshKey}`} canDelete />}
      {section === 'categories' && <CategoriesView key={`categories-${refreshKey}`} />}
      {section === 'results' && <ResultsOverviewView key={`results-${refreshKey}`} role="admin" />}
      {section === 'analysis' && <AnalysisReportView key={`analysis-${refreshKey}`} role="admin" focus={performanceFocus} />}
      {section === 'history' && <PracticeHistoryView key={`history-${refreshKey}`} role="admin" />}
      {section === 'profile' && (
        <ProfilePage
          key={`profile-${refreshKey}`}
          user={user}
          onUserUpdated={onUserUpdated}
          onLogout={onLogout}
        />
      )}
      {![
        'users',
        'teachers',
        'students',
        'batches',
        'sessions',
        'library',
        'categories',
        'results',
        'analysis',
        'history',
        'profile',
      ].includes(section) && (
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
