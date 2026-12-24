import React from 'react';
import { TopBarLayout } from '../../layouts/TopBarLayout.jsx';
import { testService } from '../../services/testService.js';
import { TestSelectionPage } from '../../pages/student/TestSelectionPage';
import { RegistrationPage } from '../../pages/auth/RegistrationPage';
import { HomePage } from '../../pages/exam/LegacyHomePage';
import { ObjectiveExam } from '../../pages/exam/ObjectiveExamPage';
import TestInstructionsPage from '../../pages/exam/TestInstructionsPage';
import ModuleTransitionPage from '../../pages/exam/ModuleTransitionPage';
import { WritingExam } from '../../pages/exam/WritingExamPage';
import AttemptResultPage from '../../pages/reports/AttemptResultPage';

export default function ExamWorkspace({ flow, portal, user, onLogout }) {
  const {
    screen, setScreen, studentProfile, pendingModule, currentTest, initialTestId, loadingTestId,
    moduleStatuses, activeAttempt, completedAttempt, examFlow, nextModule, startSelectedTest,
    saveProfile, proceed, startNext, exitToLibrary, returnFromResult, handleExamWarning, completeModule,
  } = flow;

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
        backLabel="Back to Assigned Exams"
        onBack={exitToLibrary}
        onProceed={proceed}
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
            testBundle={currentTest}
            onBack={returnFromResult}
          />
        </div>
      </div>
    );
  }

  if (screen === 'writing' && currentTest.writing) {
    return (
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
  );
}
