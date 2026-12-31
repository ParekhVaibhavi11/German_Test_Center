import React from 'react';
import PerformanceBrowse from '../../components/PerformanceBrowse.jsx';
import { PracticeHistoryView } from './components/PracticeHistoryView.jsx';

export default function PracticeHistoryPage({
  role = 'admin',
  focus,
  onResume = null,
  onRetake = null,
  busy = false,
}) {
  return (
    <PerformanceBrowse
      role={role}
      title="Practice history"
      action="View practice"
      focus={focus}
      includePracticeStats
    >
      {(scope) => (
        <PracticeHistoryView
          key={scope.student?.id || 'own'}
          role={role}
          onResume={onResume}
          onRetake={onRetake}
          busy={busy}
          {...scope}
        />
      )}
    </PerformanceBrowse>
  );
}
