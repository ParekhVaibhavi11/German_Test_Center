import React, { useEffect, useState } from 'react';
import { LogOut } from 'lucide-react';
import { isAnyModalOpen } from '../components/common/RefreshButton';
import { testService } from '../services/testService';
import { fetchProfile } from '../pages/profile/api/profileApi.js';
import { getAuthToken, setAuthToken } from '../shared/api/client.js';
import AuthPage from '../pages/auth/AuthPage';
import AppShell from './AppShell/AppShell.jsx';
import ExamWorkspace from '../pages/exam/ExamWorkspace.jsx';
import { useExamFlow } from '../pages/exam/hooks/useExamFlow.js';
import { StatusState } from '../components/common/StatusState.jsx';
import { setGreetingDue } from '../components/companion/companionPreference.js';
import { sayFarewell } from '../components/companion/companionFarewell.js';
import LogoutConfirmModal from '../components/LogoutConfirmModal.jsx';

function StudentSession({ user, onLogout, onUserUpdated }) {
  const flow = useExamFlow(user);
  const portal = (
    <AppShell
      user={user}
      tests={testService.getAvailableTests()}
      initialSection={flow.portalSection}
      returnKey={flow.portalReturnKey}
      finishedAttempt={flow.completedAttempt}
      loadingTestId={flow.loadingTestId}
      onSelectTest={flow.startSelectedTest}
      onUserUpdated={(updated) => {
        onUserUpdated(updated);
        flow.updateProfile(updated);
      }}
      onLogout={onLogout}
    />
  );
  return <ExamWorkspace flow={flow} portal={portal} user={user} onLogout={onLogout} />;
}

function App() {
  const [authUser, setAuthUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(() => Boolean(getAuthToken()));
  const [approvalCheckResult, setApprovalCheckResult] = useState(null);
  const [checkingApproval, setCheckingApproval] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setAuthChecking(false);
      return;
    }
    fetchProfile()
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

  useEffect(() => {
    if (!authUser?.id || authUser?.status !== 'approved') return undefined;
    const ping = () => {
      if (document.visibilityState === 'visible') {
        fetchProfile({ skipCache: true }).catch(() => {});
      }
    };
    const timer = setInterval(ping, 25000);
    document.addEventListener('visibilitychange', ping);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', ping);
    };
  }, [authUser?.id, authUser?.status]);

  const handleLogout = () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    const displayName = authUser?.studentName || authUser?.name || authUser?.username || '';
    setShowLogoutModal(false);
    setAuthToken(null);
    window.history.replaceState({}, '', '/');
    sayFarewell({
      name: displayName,
      onCovered: () => {
        setIsLoggingOut(false);
        setAuthUser(null);
        setApprovalCheckResult(null);
      },
    });
  };

  if (authChecking) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        Loading...
      </div>
    );
  }

  if (!authUser) {
    return (
      <AuthPage
        onAuthSuccess={(user) => {
          setGreetingDue(true);
          setAuthUser(user);
        }}
      />
    );
  }

  const renderAuthenticatedView = () => {
    if (authUser.role === 'admin') {
      return <AppShell user={authUser} onUserUpdated={setAuthUser} onLogout={handleLogout} />;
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
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              marginBottom: 14,
              flexWrap: 'wrap',
            }}
          >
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
          <p
            style={{
              margin: '0 0 18px 0',
              fontSize: '0.9rem',
              color: 'var(--text-secondary)',
              lineHeight: 1.55,
            }}
          >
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
                    fetchProfile({ skipBuffer: true })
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
    return <AppShell user={authUser} onUserUpdated={setAuthUser} onLogout={handleLogout} />;
  }

  if (authUser.role === 'student') {
    return (
      <StudentSession
        key={authUser.id}
        user={authUser}
        onLogout={handleLogout}
        onUserUpdated={setAuthUser}
      />
    );
  }

    return <StatusState type="error" title="Portal unavailable" message="Unsupported role." />;
  };

  return (
    <>
      {renderAuthenticatedView()}
      <LogoutConfirmModal
        isOpen={showLogoutModal}
        userName={authUser.studentName || authUser.name || authUser.username}
        isLoggingOut={isLoggingOut}
        onCancel={() => !isLoggingOut && setShowLogoutModal(false)}
        onConfirm={confirmLogout}
      />
    </>
  );
}

export default App;
