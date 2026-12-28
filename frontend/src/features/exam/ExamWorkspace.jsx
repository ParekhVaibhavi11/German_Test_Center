import React from 'react';
import { TopBarLayout } from '../../layouts/TopBarLayout.jsx';
import { testService } from '../../services/testService.js';
import { TestSelectionPage } from '../../pages/practice/TestSelectionPage.jsx';
import { RegistrationPage } from '../../pages/auth/RegistrationPage';
import { HomePage } from '../../pages/exam/LegacyHomePage';
import { ObjectiveExam } from '../../pages/exam/components/runner/ExamRunner.jsx';
import TestInstructionsPage from '../../pages/exam/TestInstructionsPage';
import ModuleTransitionPage from '../../pages/exam/ModuleTransitionPage';
import { WritingExam } from '../../pages/exam/components/writing/WritingExam.jsx';
import AttemptResultPage from '../../pages/results/components/ResultDetail.jsx';

export default function ExamWorkspace({ flow, portal, user, onLogout }) {
  const {
    screen, setScreen, studentProfile, pendingModule, currentTest, initialTestId, loadingTestId,
    moduleStatuses, activeAttempt, completedAttempt, submissionError, isSubmitting, examFlow,
    nextModule, startSelectedTest, saveProfile, proceed, startNext, exitToLibrary,
    returnFromResult, handleExamWarning, completeModule, retrySubmission, clearSubmissionError,
  } = flow;

  const submissionBanner = submissionError ? (
    <div
      role="alert"
      style={{
        position: 'fixed',
        bottom: 20,
        right: 20,
        zIndex: 9999,
        maxWidth: 420,
        background: '#FEF2F2',
        border: '1px solid #FCA5A5',
        color: '#991B1B',
        borderRadius: 12,
        padding: '14px 16px',
        boxShadow: '0 10px 25px rgba(0,0,0,0.18)',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <div style={{ fontWeight: 600, fontSize: 14 }}>Submission not saved</div>
      <div style={{ fontSize: 13 }}>{submissionError.message}</div>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <button
          type="button"
          onClick={clearSubmissionError}
          disabled={isSubmitting}
          style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid #FCA5A5', background: '#fff', color: '#991B1B', cursor: 'pointer' }}
        >
          Dismiss
        </button>
        <button
          type="button"
          onClick={retrySubmission}
          disabled={isSubmitting}
          style={{ padding: '6px 12px', borderRadius: 8, border: 'none', background: '#991B1B', color: '#fff', cursor: 'pointer', fontWeight: 600 }}
        >
          {isSubmitting ? 'Retrying…' : 'Retry submission'}
        </button>
      </div>
    </div>
  ) : null;

  if (screen === 'select' || screen === 'home' || !currentTest) {
    if (portal) return portal;
    return (
      <TopBarLayout user={user} onLogout={onLogout}>
        <TestSelectionPage
          tests={testService.getAvailableTests()}
          initialTestId={initialTestId}
          onStart={startSelectedTest}
          loadingTestId={loadingTestId}
        />
      </TopBarLayout>
    );
  }

  if (screen === 'registration') {
    return <RegistrationPage initialProfile={studentProfile} onSubmit={saveProfile} />;
  }

  if (screen === 'instructions') {
    return (
      <TestInstructionsPage
        testBundle={currentTest}
        targetModule={pendingModule}
        sessionInfo={
          examFlow?.mode === 'exam'
            ? {
              title: examFlow.sessionTitle,
              durationMinutes: examFlow.sessionDurationMinutes,
              batchName: examFlow.batchName,
            }
            : null
        }
        backLabel="Back to Exam sessions"
        onBack={exitToLibrary}
        onProceed={proceed}
        isStarting={flow.isStarting}
        startError={flow.startError}
        sequence={examFlow?.sequence}
      />
    );
  }

  if (screen === 'transition' && nextModule) {
    const modData = currentTest[nextModule];
    const durationMinutes =
      modData?.durationMinutes ||
      (modData?.durationSeconds ? Math.round(modData.durationSeconds / 60) : null) ||
      (nextModule === 'writing' ? 20 : 25);
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-subtle)' }}>
        <ModuleTransitionPage
          moduleName={nextModule}
          durationMinutes={durationMinutes}
          mode={examFlow?.mode || 'practice'}
          onStart={startNext}
        />
      </div>
    );
  }

  if (screen === 'result' && completedAttempt) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-subtle)', padding: 24 }}>
        <div style={{ maxWidth: 960, margin: '0 auto' }}>
          <AttemptResultPage
            attempt={completedAttempt}
            onBack={returnFromResult}
          />
        </div>
      </div>
    );
  }

  if (screen === 'writing' && currentTest.writing) {
    return (
      <>
        {submissionBanner}
        <WritingExam
          test={currentTest.writing}
          testBundle={currentTest}
          profile={studentProfile}
          isExamMode={examFlow?.mode === 'exam'}
          warningCount={activeAttempt?.warning_count || 0}
          onWarning={handleExamWarning}
          onBack={exitToLibrary}
          onComplete={(reason, answers) => completeModule('writing', reason, answers)}
        />
      </>
    );
  }

  if (!currentTest[screen]) {
    if (portal) return portal;
    return (
      <HomePage
        profile={studentProfile}
        selectedTest={currentTest}
        moduleStatuses={moduleStatuses}
        onStart={setScreen}
        onChangeStudent={() => setScreen('registration')}
        onChangeTest={() => setScreen('select')}
      />
    );
  }

  return (
    <>
      {submissionBanner}
      <ObjectiveExam
        test={currentTest[screen]}
        testBundle={currentTest}
        profile={studentProfile}
        isExamMode={examFlow?.mode === 'exam'}
        warningCount={activeAttempt?.warning_count || 0}
        onWarning={handleExamWarning}
        onBack={exitToLibrary}
        onComplete={(reason, answers) => completeModule(screen, reason, answers)}
      />
    </>
  );
}
