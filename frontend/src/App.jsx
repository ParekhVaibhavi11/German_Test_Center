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
import ModuleTransitionPage from './features/exam/ModuleTransitionPage';
import { WritingExam } from './features/writing/WritingExam';
import AttemptResultPage from './features/reports/AttemptResultPage';
import {
  fetchAttemptDetail,
  startOrResumeAttempt,
  submitAttemptModule,
} from './features/exam/api/attempts.api';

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
  const [activeAttempt, setActiveAttempt] = useState(null);
  const [examFlow, setExamFlow] = useState(null);
  const [nextModule, setNextModule] = useState(null);
  const [completedAttempt, setCompletedAttempt] = useState(null);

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

  const startSelectedTest = async (testId, targetModule = null, options = {}) => {
    setLoadingTestId(testId);
    try {
      const loaded = await testService.getTestById(testId);
      attemptService.saveSelectedTestId(testId);
      setCurrentTest(loaded);
      setModuleStatuses(attemptService.getModuleStatuses(loaded));
      setCompletedAttempt(null);
      setNextModule(null);

      const mode = options?.mode || 'practice';
      const sessionId = options?.sessionId || null;

      // Build ordered sequence: listening -> reading -> writing -> any extra modules (e.g., grammar)
      const preferredOrder = ['listening', 'reading', 'writing'];
      const available = (loaded.modules || []).filter((m) => Boolean(loaded[m]));
      const ordered = [
        ...preferredOrder.filter((m) => available.includes(m)),
        ...available.filter((m) => !preferredOrder.includes(m)),
      ];
      const sequence = targetModule && available.includes(targetModule) ? [targetModule] : ordered;

      setExamFlow({
        mode,
        sessionId,
        sequence,
        index: 0,
      });

      // Start/resume DB attempt in background (do not block if offline/unauthenticated)
      try {
        const res = await startOrResumeAttempt({
          paperId: testId,
          sessionId,
          mode,
        });
        setActiveAttempt(res?.attempt || null);
      } catch (attemptErr) {
        console.warn('Could not persist attempt start:', attemptErr?.message || attemptErr);
        setActiveAttempt(null);
      }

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
      } else {
        setPendingModule(sequence[0] || targetModule || null);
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
    if (examFlow?.sequence?.length) {
      setPendingModule(examFlow.sequence[0]);
      setScreen('instructions');
    } else {
      setScreen('home');
    }
  };

  const completeModule = async (moduleId, reason) => {
    if (!currentTest) return;
    setModuleStatuses((previous) => {
      const next = {
        ...previous,
        [moduleId]: { reason, completedAt: new Date().toISOString() },
      };
      attemptService.saveModuleStatuses(currentTest, next);
      return next;
    });

    const seq = examFlow?.sequence || [];
    const currentIndex = seq.indexOf(moduleId);
    const hasNext = currentIndex >= 0 && currentIndex + 1 < seq.length;
    const isFinal = !hasNext;

    if (activeAttempt?.id) {
      try {
        const answers =
          moduleId === 'writing'
            ? attemptService.getWritingResponses(currentTest.writing) || {}
            : attemptService.getModuleAnswers(currentTest[moduleId]) || {};
        const subRes = await submitAttemptModule(activeAttempt.id, {
          module: moduleId,
          responses: answers,
          isFinal,
        });
        if (subRes?.attempt) {
          setActiveAttempt(subRes.attempt);
        }
      } catch (err) {
        console.warn('Could not persist module submission:', err?.message || err);
      }
    }

    if (hasNext) {
      const upcoming = seq[currentIndex + 1];
      setExamFlow((prev) => (prev ? { ...prev, index: currentIndex + 1 } : prev));
      setNextModule(upcoming);
      setScreen('transition');
      return;
    }

    if (activeAttempt?.id) {
      try {
        const detail = await fetchAttemptDetail(activeAttempt.id);
        setCompletedAttempt(detail?.attempt || activeAttempt);
      } catch {
        setCompletedAttempt(activeAttempt);
      }
    } else {
      setCompletedAttempt({
        paper_id: currentTest.id,
        paper_name: currentTest.name || currentTest.title || currentTest.id,
        paper_level: currentTest.level || '',
        student_name: studentProfile?.name || authUser?.name || '',
        mode: examFlow?.mode || 'practice',
        status: 'pending_review',
        objective_score: 0,
        objective_max: 0,
        writing_score: null,
        writing_max: null,
        writing_feedback: null,
        started_at: new Date().toISOString(),
        submitted_at: new Date().toISOString(),
      });
    }
    setScreen('result');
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
    const firstMod = pendingModule || examFlow?.sequence?.[0] || null;
    return (
      <TestInstructionsPage
        testBundle={currentTest}
        targetModule={firstMod}
        onBack={() => setScreen('select')}
        onProceed={() => {
          if (firstMod && currentTest[firstMod]) {
            setScreen(firstMod);
          } else {
            setScreen('home');
          }
        }}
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
      <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
        <ModuleTransitionPage
          moduleName={nextModule}
          durationMinutes={durationMinutes}
          mode={examFlow?.mode || 'practice'}
          onStart={() => {
            setScreen(nextModule);
            setNextModule(null);
          }}
        />
      </div>
    );
  }

  if (screen === 'result' && completedAttempt) {
    return (
      <div style={{ minHeight: '100vh', background: '#f8fafc', padding: 24 }}>
        <div style={{ maxWidth: 960, margin: '0 auto' }}>
          <AttemptResultPage
            attempt={completedAttempt}
            onBack={() => {
              setCompletedAttempt(null);
              setActiveAttempt(null);
              setExamFlow(null);
              setScreen('select');
            }}
          />
        </div>
      </div>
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
