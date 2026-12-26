import React from 'react';
import PerformanceBrowse from '../../components/PerformanceBrowse.jsx';
import { AnalysisView } from './components/AnalysisView.jsx';
import { useExamTrend } from './hooks/useExamTrend.js';
import '../../shared/styles/performance.css';

function TrendLoader({ studentId = null, subject = null, onBack = null }) {
  const { points, papers, loaded } = useExamTrend(studentId);
  return (
    <AnalysisView
      points={points}
      papers={papers}
      loaded={loaded}
      subject={subject}
      onBack={onBack}
    />
  );
}

export default function AnalysisPage({ role = 'admin', focus }) {
  return (
    <PerformanceBrowse role={role} title="Analysis" action="View analysis" focus={focus}>
      {({ student, onBack }) => (
        <TrendLoader
          key={student?.id || 'own'}
          studentId={student?.id || null}
          subject={student ? student.name || student.studentName || student.username : null}
          onBack={onBack}
        />
      )}
    </PerformanceBrowse>
  );
}
