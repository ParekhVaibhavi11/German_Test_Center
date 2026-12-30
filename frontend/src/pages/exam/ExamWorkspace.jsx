import React, { useEffect } from 'react';
import { TopBarLayout } from '../../layouts/TopBarLayout.jsx';
import { exitFullscreen } from './utils/fullscreen.js';
import { testService } from '../../services/testService.js';
import { TestSelectionPage } from '../practice/TestSelectionPage.jsx';
import { RegistrationPage } from '../auth/RegistrationPage';
import { HomePage } from './LegacyHomePage';
import { ObjectiveExam } from './components/runner/ExamRunner.jsx';
import ModuleTransitionPage from './ModuleTransitionPage';
import { WritingExam } from './components/writing/WritingExam.jsx';
import AttemptResultPage from '../results/components/ResultDetail.jsx';

export default function ExamWorkspace({ flow, portal, user, onLogout }) {
  const {
    screen, setScreen, studentProfile, pendingModule, currentTest, initialTestId, loadingTestId,
    moduleStatuses, activeAttempt, completedAttempt, submissionError, isSubmitting, examFlow,
    nextModule, startSelectedTest, saveProfile, proceed, startNext, exitToLibrary,
    returnFromResult, handleExamWarning, completeModule, retrySubmission, clearSubmissionError,
  } = flow;

  useEffect(() => {
    if (screen === 'result' || screen === 'select' || screen === 'home') {
      exitFullscreen();
    }
  }, [screen]);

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

  if (screen === 'transition' && nextModule) {
    const modData = currentTest[nextModule];
    const durationMinutes =
      modData?.durationMinutes ??
      currentTest?.config?.durations?.[nextModule] ??
      currentTest?.durations?.[nextModule] ??
      (modData?.durationSeconds ? Math.round(modData.durationSeconds / 60) : null) ??
      (nextModule === 'writing' ? 20 : 25);
    const needsExamStart = examFlow?.mode === 'exam' && !activeAttempt?.id;
    const isAttemptActive = Boolean(activeAttempt?.id);
    return (
      <>
        {submissionBanner}
        <ModuleTransitionPage
          moduleName={nextModule}
          testBundle={currentTest}
          durationMinutes={durationMinutes}
          mode={examFlow?.mode || 'practice'}
          sequence={examFlow?.sequence || []}
          backLabel={examFlow?.mode === 'exam' ? 'Back to Exam sessions' : 'Home'}
          sessionTitle={examFlow?.sessionTitle}
          batchName={examFlow?.batchName}
          isAttemptActive={isAttemptActive}
          warningCount={activeAttempt?.warning_count || 0}
          onWarning={handleExamWarning}
          onAutoSubmit={() => completeModule(nextModule, 'autoSubmitted', {})}
          onSubmitAndLeave={() => completeModule(nextModule, 'submitted', {})}
          onBack={exitToLibrary}
          onStart={needsExamStart ? proceed : startNext}
          isStarting={flow.isStarting}
          startError={flow.startError}
        />
      </>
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
          attempt={activeAttempt}
          sequence={examFlow?.sequence}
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
        attempt={activeAttempt}
        sequence={examFlow?.sequence}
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
