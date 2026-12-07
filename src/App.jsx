import React, { useState } from 'react';
import { testService } from './services/testService';
import { attemptService } from './services/attemptService';
import { TestSelectionPage } from './features/catalog/TestSelectionPage';
import { RegistrationPage } from './features/registration/RegistrationPage';
import { HomePage } from './features/dashboard/HomePage';
import { ObjectiveExam } from './features/exam/ObjectiveExam';
import { WritingExam } from './features/writing/WritingExam';

function App() {
  const [studentProfile, setStudentProfile] = useState(() => attemptService.getProfile());
  const [screen, setScreen] = useState('select');
  const [initialTestId] = useState(() => attemptService.getSelectedTestId());
  const [currentTest, setCurrentTest] = useState(null);
  const [loadingTestId, setLoadingTestId] = useState(null);
  const [moduleStatuses, setModuleStatuses] = useState({});

  const startSelectedTest = async (testId) => {
    setLoadingTestId(testId);
    try {
      const loaded = await testService.getTestById(testId);
      attemptService.saveSelectedTestId(testId);
      setCurrentTest(loaded);
      setModuleStatuses(attemptService.getModuleStatuses(loaded));
      setScreen(studentProfile ? 'home' : 'registration');
    } catch (error) {
      console.error(error);
      attemptService.clearSelectedTestId();
      alert('Could not load this test. Please check the test files.');
    } finally {
      setLoadingTestId(null);
    }
  };

  const saveProfile = (profile) => {
    attemptService.saveProfile(profile);
    setStudentProfile(profile);
    setScreen('home');
  };

  const completeModule = (moduleId, reason) => {
    if (!currentTest) return;
    setModuleStatuses((previous) => {
      const next = {
        ...previous,
        [moduleId]: { reason, completedAt: new Date().toISOString() }
      };
      attemptService.saveModuleStatuses(currentTest, next);
      return next;
    });
    setScreen('home');
  };

  if (screen === 'select' || !currentTest) {
    return (
      <TestSelectionPage
        tests={testService.getAvailableTests()}
        initialTestId={initialTestId}
        onStart={startSelectedTest}
        loadingTestId={loadingTestId}
      />
    );
  }

  if (screen === 'registration') {
    return <RegistrationPage initialProfile={studentProfile} onSubmit={saveProfile} />;
  }

  if (screen === 'home') {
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

  if (screen === 'writing') {
    return (
      <WritingExam
        test={currentTest.writing}
        testBundle={currentTest}
        profile={studentProfile}
        onBack={() => setScreen('home')}
        onComplete={(reason) => completeModule('writing', reason)}
      />
    );
  }

  return (
    <ObjectiveExam
      test={currentTest[screen]}
      testBundle={currentTest}
      profile={studentProfile}
      onBack={() => setScreen('home')}
      onComplete={(reason) => completeModule(screen, reason)}
    />
  );
}

export default App;
