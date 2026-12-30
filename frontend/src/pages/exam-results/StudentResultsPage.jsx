import React from 'react';
import ExamResultsPage from './ExamResultsPage.jsx';
export default function StudentResultsPage({ user = null }) {
  return <ExamResultsPage role="student" studentName={user?.name || ''} />;
}
