import React, { useEffect, useState } from 'react';
import { LogOut } from 'lucide-react';
import { isAnyModalOpen } from '../components/common/RefreshButton';
import { testService } from '../services/testService';
import { attemptService } from '../services/attemptService';
import { apiRequest, getAuthToken, setAuthToken } from '../services/api';
import AuthPage from '../pages/auth/AuthPage';
import AdminPortal from '../pages/admin/AdminPortal';
import TeacherPortal from '../pages/teacher/TeacherPortal';
import StudentPortal from '../pages/student/StudentPortal';
import { TestSelectionPage } from '../pages/student/TestSelectionPage';
import { RegistrationPage } from '../pages/auth/RegistrationPage';
import { HomePage } from '../pages/exam/LegacyHomePage';
import { ObjectiveExam } from '../pages/exam/ObjectiveExamPage';
import TestInstructionsPage from '../pages/exam/TestInstructionsPage';
import ModuleTransitionPage from '../pages/exam/ModuleTransitionPage';
import { WritingExam } from '../pages/exam/WritingExamPage';
import AttemptResultPage from '../pages/reports/AttemptResultPage';
import {
  fetchAttemptDetail,
  recordAttemptWarning,
  startOrResumeAttempt,
  submitAttemptModule,
} from '../services/api/attempts.api';
import { objectiveRows } from '../utils/report';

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
  const [submittedResponses, setSubmittedResponses] = useState({});
  const [examFlow, setExamFlow] = useState(null);
  const [nextModule, setNextModule] = useState(null);
  const [completedAttempt, setCompletedAttempt] = useState(null);
  const [portalSection, setPortalSection] = useState('dashboard');
  const [portalReturnKey, setPortalReturnKey] = useState(0);
  const [approvalCheckResult, setApprovalCheckResult] = useState(null);
  const [checkingApproval, setCheckingApproval] = useState(false);

  const exitToLibrary = () => {
    const target = examFlow?.mode === 'exam' ? 'assigned' : 'practice';
    setPortalSection(target);
    setPortalReturnKey((k) => k + 1);
    setActiveAttempt(null);
    setExamFlow(null);
    setPendingModule(null);
    setNextModule(null);
    setScreen('select');
  };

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

  useEffect(() => {
    const onBeforeUnload = (e) => {
      if (isAnyModalOpen()) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  const handleLogout = () => {
    setAuthToken(null);
    setAuthUser(null);
    setApprovalCheckResult(null);
    setCurrentTest(null);
    setScreen('select');
    window.history.replaceState({}, '', '/');
  };

  const handleUserUpdated = (updatedUser) => {
    setAuthUser(updatedUser);
    if (updatedUser?.role === 'student') {
      const nextProfile = {
        name: updatedUser.name,
        email: updatedUser.email,
        mobile: updatedUser.mobile || '',
      };
      attemptService.saveProfile(nextProfile);
      setStudentProfile(nextProfile);
    }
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
    return <AdminPortal user={authUser} onUserUpdated={handleUserUpdated} onLogout={handleLogout} />;
  }

  if (authUser.status === 'pending' || authUser.status === 'rejected') {
    const checkedUser = approvalCheckResult;
    const displayStatus = checkedUser?.status || authUser.status;
    const isRejected = displayStatus === 'rejected';
    const isAccepted = displayStatus === 'approved';
    const assignedRole = checkedUser?.role || authUser.role;

    const statusBadgeStyle = isAccepted
      ? { background: '#dcfce7', color: '#166534', border: '1px solid #86efac' }
      : isRejected
        ? { background: '#fee2e2', color: '#991b1b', border: '1px solid #fca5a5' }
        : { background: '#fef3c7', color: '#92400e', border: '1px solid #fcd34d' };

    const statusLabel = isAccepted
      ? `Status: Accepted (${assignedRole === 'teacher' ? 'Teacher' : 'Student'})`
      : isRejected
        ? 'Status: Rejected'
        : 'Status: Pending';

    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          background: 'var(--bg-canvas)',
        }}
      >
        <div
          className="portal-card"
          style={{
            maxWidth: 480,
            width: '100%',
            padding: 28,
            borderTop: `3px solid ${isAccepted ? '#16a34a' : isRejected ? 'var(--accent-red)' : 'var(--accent-blue)'}`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="portal-bff-badge">BFF</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-primary)' }}>
                  Bright Future Foundation
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>German CBT</div>
              </div>
            </div>
            {(checkedUser || isRejected) && (
              <span
                style={{
                  ...statusBadgeStyle,
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  padding: '4px 10px',
                  borderRadius: 999,
                }}
              >
                {statusLabel}
              </span>
            )}
          </div>

          <h2 style={{ margin: '0 0 8px 0', fontSize: '1.25rem', color: 'var(--text-primary)' }}>
            {isAccepted
              ? 'Account Accepted'
              : isRejected
                ? 'Account Deactivated'
                : 'Waiting for Admin Approval'}
          </h2>
          <p style={{ margin: '0 0 18px 0', fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
            {isAccepted
              ? assignedRole === 'teacher'
                ? 'Your account has been accepted as a Teacher. Please log in with email OTP verification to access your Teacher Portal.'
                : 'Your account has been accepted as a Student. No email verification is required — you can open your Student Portal directly.'
              : isRejected
                ? 'Your account has been rejected or deactivated by an administrator. Please contact BFF administration for assistance.'
                : `Hi ${authUser.name}, your account (${authUser.email}) has been verified and sent to the administrator. Once approved and assigned a role (Student or Teacher), you will be able to access your portal.`}
          </p>

          {checkedUser && !isAccepted && !isRejected && (
            <div
              style={{
                marginBottom: 16,
                padding: '10px 12px',
                borderRadius: 8,
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
                fontSize: '0.84rem',
                color: 'var(--text-secondary)',
              }}
            >
              Your request is still <strong>Pending</strong> administrator approval.
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {isAccepted ? (
              assignedRole === 'teacher' ? (
                <button type="button" className="portal-btn-primary" onClick={handleLogout}>
                  Log in with Email Verification
                </button>
              ) : (
                <button
                  type="button"
                  className="portal-btn-primary"
                  onClick={() => {
                    setApprovalCheckResult(null);
                    setAuthUser(checkedUser);
                  }}
                >
                  Open Student Portal
                </button>
              )
            ) : (
              !isRejected && (
                <button
                  type="button"
                  className="portal-btn-primary"
                  disabled={checkingApproval}
                  onClick={() => {
                    setCheckingApproval(true);
                    apiRequest('/auth/me', { skipBuffer: true })
                      .then((data) => {
                        if (data?.user) setApprovalCheckResult(data.user);
                      })
                      .catch(() => {})
                      .finally(() => setCheckingApproval(false));
                  }}
                >
                  {checkingApproval ? 'Checking...' : 'Check Approval Status'}
                </button>
              )
            )}
            <button type="button" className="portal-btn-outline" onClick={handleLogout}>
              <LogOut size={15} />
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (authUser.role === 'teacher') {
    return <TeacherPortal user={authUser} onUserUpdated={handleUserUpdated} onLogout={handleLogout} />;
  }

  const topBar = (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '10px 24px',
        background: 'var(--bg-surface)',
        borderBottom: '1px solid var(--border-color)',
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
          border: '1px solid var(--border-strong)',
          background: 'var(--bg-surface)',
          color: 'var(--text-primary)',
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
      <div style={{ minHeight: '100vh', background: 'var(--bg-subtle)' }}>
        {topBar}
        <div style={{ maxWidth: 540, margin: '48px auto', padding: '28px', background: 'var(--bg-surface)', borderRadius: 16, border: '1px solid var(--border-color)' }}>
          <h2 style={{ marginTop: 0 }}>Profile &amp; Approval Status</h2>
          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            Your email is verified, and your account is currently <strong>pending admin approval</strong>.
            Once an administrator approves your account, you will see your assigned tests here.
          </p>
          <div style={{ marginTop: 16, fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.8 }}>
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
      setSubmittedResponses({});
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
        sessionTitle: options?.sessionTitle || null,
        sessionDurationMinutes: options?.sessionDurationMinutes || null,
        batchName: options?.batchName || null,
        sequence,
        index: 0,
      });

      // For practice mode, start/resume DB attempt immediately; for exam mode, start when student clicks Start Exam on instructions
      if (mode !== 'exam') {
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
      } else {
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
      } else if (mode === 'exam') {
        // Keep pendingModule null for full tests so TestInstructionsPage shows ALL modules & total JSON duration
        setPendingModule(targetModule && available.includes(targetModule) ? targetModule : null);
        setScreen('instructions');
      } else {
        const firstPracticeMod =
          targetModule && available.includes(targetModule) ? targetModule : ordered[0];
        setPendingModule(null);
        setScreen(firstPracticeMod && loaded[firstPracticeMod] ? firstPracticeMod : 'home');
      }
    } catch (error) {
      console.error(error);
      attemptService.clearSelectedTestId();
      alert('Could not load this test. Please check the test files.');
    } finally {
      setLoadingTestId(null);
    }
  };

  const handleExamWarning = async (reason) => {
    setActiveAttempt((prev) =>
      prev ? { ...prev, warning_count: Number(prev.warning_count || 0) + 1 } : prev
    );
    if (activeAttempt?.id) {
      try {
        const res = await recordAttemptWarning(activeAttempt.id, reason);
        if (res?.attempt) {
          setActiveAttempt((prev) =>
            prev
              ? {
                  ...prev,
                  warning_count: res.attempt.warning_count,
                  warning_events: res.attempt.warning_events,
                }
              : prev
          );
        }
      } catch (err) {
        console.warn('Could not persist warning:', err?.message || err);
      }
    }
  };

  const saveProfile = (profile) => {
    attemptService.saveProfile(profile);
    setStudentProfile(profile);
    if (examFlow?.sequence?.length) {
      if (examFlow.mode === 'exam') {
        setPendingModule(null);
        setScreen('instructions');
      } else {
        const firstMod = examFlow.sequence[0];
        setPendingModule(null);
        setScreen(firstMod && currentTest?.[firstMod] ? firstMod : 'home');
      }
    } else {
      setScreen('home');
    }
  };

  const completeModule = async (moduleId, reason, directAnswers = null) => {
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

    const answers =
      directAnswers ??
      (moduleId === 'writing'
        ? attemptService.getWritingResponses(currentTest.writing) || {}
        : attemptService.getModuleAnswers(currentTest[moduleId]) || {});

    let score;
    let maxScore;
    if (moduleId !== 'writing' && currentTest[moduleId]) {
      const rows = objectiveRows(currentTest[moduleId], answers);
      score = rows.reduce((sum, r) => sum + Number(r.marksObtained || 0), 0);
      maxScore = rows.reduce((sum, r) => sum + Number(r.maxMarks || 0), 0);
    }

    const nextSubmittedMap = {
      ...submittedResponses,
      [moduleId]: {
        answers,
        score: score ?? null,
        maxScore: maxScore ?? null,
        submittedAt: new Date().toISOString(),
      },
    };
    setSubmittedResponses(nextSubmittedMap);

    let latestAttempt = activeAttempt;
    if (activeAttempt?.id) {
      try {
        const subRes = await submitAttemptModule(activeAttempt.id, {
          module: moduleId,
          responses: answers,
          score,
          maxScore,
          isFinal,
        });
        if (subRes?.attempt) {
          latestAttempt = subRes.attempt;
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

    if (latestAttempt?.id) {
      try {
        const detail = await fetchAttemptDetail(latestAttempt.id);
        const fetched = detail?.attempt || latestAttempt;
        setCompletedAttempt({
          ...fetched,
          responses_json: {
            ...nextSubmittedMap,
            ...(fetched.responses_json || {}),
          },
        });
      } catch {
        setCompletedAttempt({
          ...latestAttempt,
          responses_json: {
            ...nextSubmittedMap,
            ...(latestAttempt.responses_json || {}),
          },
        });
      }
    } else {
      const totalObjScore = Object.entries(nextSubmittedMap)
        .filter(([k]) => k !== 'writing')
        .reduce((s, [, v]) => s + Number(v?.score || 0), 0);
      const totalObjMax = Object.entries(nextSubmittedMap)
        .filter(([k]) => k !== 'writing')
        .reduce((s, [, v]) => s + Number(v?.maxScore || 0), 0);

      setCompletedAttempt({
        paper_id: currentTest.id,
        paper_name: currentTest.name || currentTest.title || currentTest.id,
        paper_level: currentTest.level || '',
        student_name: studentProfile?.name || authUser?.name || '',
        mode: examFlow?.mode || 'practice',
        status: 'pending_review',
        objective_score: totalObjScore,
        objective_max: totalObjMax,
        writing_score: null,
        writing_max: null,
        writing_feedback: null,
        responses_json: nextSubmittedMap,
        started_at: new Date().toISOString(),
        submitted_at: new Date().toISOString(),
      });
    }
    setScreen('result');
  };

  if (screen === 'select' || screen === 'home' || !currentTest) {
    if (authUser.role === 'student') {
      return (
        <StudentPortal
          user={authUser}
          tests={testService.getAvailableTests()}
          initialTestId={initialTestId}
          initialSection={portalSection}
          returnKey={portalReturnKey}
          loadingTestId={loadingTestId}
          onSelectTest={startSelectedTest}
          onUserUpdated={handleUserUpdated}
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
        onProceed={async () => {
          if (examFlow?.mode === 'exam' && currentTest?.id) {
            try {
              const res = await startOrResumeAttempt({
                paperId: currentTest.id,
                sessionId: examFlow.sessionId || null,
                mode: 'exam',
              });
              setActiveAttempt(res?.attempt || null);
            } catch (attemptErr) {
              console.warn('Could not persist exam attempt start:', attemptErr?.message || attemptErr);
            }
          }
          if (firstMod && currentTest[firstMod]) {
            setScreen(firstMod);
          } else {
            exitToLibrary();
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
      <div style={{ minHeight: '100vh', background: 'var(--bg-subtle)' }}>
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
      <div style={{ minHeight: '100vh', background: 'var(--bg-subtle)', padding: 24 }}>
        <div style={{ maxWidth: 960, margin: '0 auto' }}>
          <AttemptResultPage
            attempt={completedAttempt}
            testBundle={currentTest}
            onBack={() => {
              setCompletedAttempt(null);
              setPortalSection('dashboard');
              setPortalReturnKey((k) => k + 1);
              setActiveAttempt(null);
              setExamFlow(null);
              setPendingModule(null);
              setNextModule(null);
              setScreen('select');
            }}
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
    if (authUser.role === 'student') {
      return (
        <StudentPortal
          user={authUser}
          tests={testService.getAvailableTests()}
          initialTestId={initialTestId}
          initialSection={portalSection}
          returnKey={portalReturnKey}
          loadingTestId={loadingTestId}
          onSelectTest={startSelectedTest}
          onUserUpdated={handleUserUpdated}
          onLogout={handleLogout}
        />
      );
    }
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

export default App;
