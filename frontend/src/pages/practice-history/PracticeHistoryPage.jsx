import React, { useState } from 'react';
import PerformanceBrowse from '../../components/PerformanceBrowse.jsx';
import { PracticeHistoryView } from './components/PracticeHistoryView.jsx';

export default function PracticeHistoryPage({ role = 'admin' }) {
  return (
    <PerformanceBrowse
      role={role}
      title={role === 'admin' ? 'Exam history' : 'Practice history'}
      action="View history"
    >
      {(scope) => <PracticeHistoryView key={scope.student?.id || 'own'} role={role} {...scope} />}
    </PerformanceBrowse>
  );
}
