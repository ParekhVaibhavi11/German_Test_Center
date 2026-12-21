import React, { useEffect, useState } from 'react';
import { LogOut } from 'lucide-react';
import { testService } from './services/testService';
import { attemptService } from './services/attemptService';
import { apiRequest, getAuthToken, setAuthToken } from './services/api';
import AuthPage from './features/auth/AuthPage';
import AdminPortal from './features/admin/AdminPortal';
import TeacherPortal from './features/teacher/TeacherPortal';
import StudentPortal from './features/student/StudentPortal';
import { TestSelectionPage } from './features/catalog/TestSelectionPage';
import { RegistrationPage } from './features/registration/RegistrationPage';
import { HomePage } from './features/dashboard/HomePage';
import { ObjectiveExam } from './features/exam/ObjectiveExam';
import TestInstructionsPage from './features/exam/TestInstructionsPage';
import { WritingExam } from './features/writing/WritingExam';

function App() {
  const [authUser, setAuthUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(() => Boolean(getAuthToken()));
  const [studentProfile, setStudentProfile] = useState(() => attemptService.getProfile());
  const [screen, setScreen] = useState('select');
  const [pendingModule, setPendingModule] = useState(null);
  const [initialTestId] = useState(() => attemptService.getSelectedTestId());
  const [currentTest, setCurrentTest] = useState(null);
  const [loadingTestId, setLoadingTestId] = useState(null);
  const [moduleStatuses, setModuleStatuses] = useState({});

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setAuthChecking(false);
      return;
    }
    apiRequest('/auth/me')
      .then((data) => setAuthUser(data.user))
      .catch(() => setAuthToken(null))
      .finally(() => setAuthChecking(false));
  }, []);

  const handleLogout = () => {
    setAuthToken(null);
    setAuthUser(null);
    setCurrentTest(null);
    setScreen('select');
  };

  if (authChecking) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        Loading...
      </div>
    );
  }

  if (!authUser) {
    return <AuthPage onAuthSuccess={(user) => setAuthUser(user)} />;
  }

  if (authUser.role === 'admin') {
    return <AdminPortal user={authUser} onLogout={handleLogout} />;
  }

  if (authUser.role === 'teacher') {
    return <TeacherPortal user={authUser} onLogout={handleLogout} />;
  }

  const topBar = (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '10px 24px',
        background: '#ffffff',
        borderBottom: '1px solid #e5e7eb',
        fontSize: '0.875rem',
      }}
    >
      <div>
        <strong>BFF German CBT</strong> &bull; {authUser.name} ({authUser.role})
      </div>
      <button
        type="button"
        onClick={handleLogout}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          padding: '6px 12px',
          borderRadius: '8px',
          border: '1px solid #d1d5db',
          background: '#ffffff',
          color: '#111827',
          cursor: 'pointer',
          fontWeight: 600,
        }}
      >
        <LogOut size={15} />
        Log Out
      </button>
    </div>
  );

  if (authUser.role === 'student' && authUser.status === 'pending') {
    return (
      <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
        {topBar}
        <div style={{ maxWidth: 540, margin: '48px auto', padding: '28px', background: '#ffffff', borderRadius: 16, border: '1px solid #e5e7eb' }}>
          <h2 style={{ marginTop: 0 }}>Profile &amp; Approval Status</h2>
          <p style={{ color: '#4b5563', lineHeight: 1.6 }}>
            Your email is verified, and your account is currently <strong>pending admin approval</strong>.
            Once an administrator approves your account, you will see your assigned tests here.
          </p>
          <div style={{ marginTop: 16, fontSize: '0.9rem', color: '#374151', lineHeight: 1.8 }}>
            <div><strong>Name:</strong> {authUser.name}</div>
            <div><strong>Username:</strong> {authUser.username || '-'}</div>
            <div><strong>Email:</strong> {authUser.email}</div>
            <div><strong>Mobile:</strong> {authUser.mobile || '-'}</div>
            <div><strong>Qualification:</strong> {authUser.qualification || '-'}</div>
          </div>
        </div>
      </div>
    );
  }

  const startSelectedTest = async (testId, targetModule = null) => {
    setLoadingTestId(testId);
    try {
      const loaded = await testService.getTestById(testId);
      attemptService.saveSelectedTestId(testId);
      setCurrentTest(loaded);
      setModuleStatuses(attemptService.getModuleStatuses(loaded));

      const effectiveProfile =
        studentProfile ||
        (authUser?.role === 'student'
          ? { name: authUser.name, email: authUser.email, mobile: authUser.mobile || '' }
          : null);

      if (effectiveProfile && !studentProfile) {
        attemptService.saveProfile(effectiveProfile);
        setStudentProfile(effectiveProfile);
      }

      if (!effectiveProfile) {
        setScreen('registration');
      } else if (
        targetModule &&
        loaded.modules?.includes(targetModule) &&
        loaded[targetModule]
      ) {
        setPendingModule(targetModule);
        setScreen('instructions');
      } else {
        setPendingModule(null);
        setScreen('instructions');
      }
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
    if (authUser.role === 'student') {
      return (
        <StudentPortal
          user={authUser}
          tests={testService.getAvailableTests()}
          initialTestId={initialTestId}
          loadingTestId={loadingTestId}
          onSelectTest={startSelectedTest}
          onLogout={handleLogout}
        />
      );
    }
    return (
      <>
        {topBar}
        <TestSelectionPage
          tests={testService.getAvailableTests()}
          initialTestId={initialTestId}
          onStart={startSelectedTest}
          loadingTestId={loadingTestId}
        />
      </>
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
        onBack={() => setScreen('select')}
        onProceed={() => {
          if (pendingModule && currentTest[pendingModule]) {
            setScreen(pendingModule);
          } else {
            setScreen('home');
          }
        }}
      />
    );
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

  if (screen === 'writing' && currentTest.writing) {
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

  if (!currentTest[screen]) {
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
      onBack={() => setScreen('home')}
      onComplete={(reason) => completeModule(screen, reason)}
    />
  );
}

export default App;
