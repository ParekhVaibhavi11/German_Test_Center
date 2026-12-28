import React, { useEffect, useState } from 'react';
import { fetchStudentSessions } from '../../pages/sessions/api/sessionsApi.js';
import Companion from '../../components/companion/Companion.jsx';
import NotificationsPage from '../../pages/notifications/NotificationsPage.jsx';
import AdminPortal from '../../pages/admin/AdminPortal.jsx';
import TeacherPortal from '../../pages/teacher/TeacherPortal.jsx';
import StudentPortal from '../../pages/student/StudentPortal.jsx';
import { StatusState } from '../../components/common/StatusState.jsx';
import PortalHeader from './Header/PortalHeader.jsx';
import PortalSidebar from './Sidebar/PortalSidebar.jsx';
import { getNavigation } from './navigation/index.js';
import { usePortalShell } from './hooks/usePortalShell.js';
import '../../shared/styles/portal.css';
import '../../shared/styles/parity.css';
import '../../shared/styles/performance.css';
import '../../shared/styles/performance-adapters.css';
import './shell.css';

const portals = { admin: AdminPortal, teacher: TeacherPortal, student: StudentPortal };

export default function AppShell(props) {
  const navigation = getNavigation(props.user?.role);
  if (!navigation)
    return <StatusState type="error" title="Portal unavailable" message="Unsupported role." />;
  return <Portal key={navigation.basePath} navigation={navigation} {...props} />;
}

function Portal({
  user,
  navigation,
  initialSection,
  returnKey,
  finishedAttempt,
  onLogout,
  ...content
}) {
  const [companionExams, setCompanionExams] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  useEffect(() => {
    const synchronize = (event) => setUnreadCount(Number(event.detail.unreadCount || 0));
    window.addEventListener('german-notifications-data', synchronize);
    return () => window.removeEventListener('german-notifications-data', synchronize);
  }, []);
  useEffect(() => {
    if (user.role !== 'student') return undefined;
    let active = true;
    fetchStudentSessions()
      .then((data) => {
        if (active)
          setCompanionExams(
            (data.sessions || []).map((session) => ({
              ...session,
              status: ['open', 'upcoming'].includes(session.status) ? 'scheduled' : session.status,
            }))
          );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user.id, user.role, returnKey]);
  const { groups, roleLabel } = navigation;
  const { section, navigateTo, sidebarOpen, closeSidebar, subPath, refreshKey, goBack, ...header } =
    usePortalShell(navigation, { initialSection, returnKey });
  const Content = portals[user.role];

  return (
    <div className="portal-shell">
      <PortalHeader
        user={user}
        roleLabel={roleLabel}
        sidebarOpen={sidebarOpen}
        navigateTo={navigateTo}
        onLogout={onLogout}
        {...header}
      />
      <div className="portal-body">
        <PortalSidebar
          groups={groups}
          section={section}
          sidebarOpen={sidebarOpen}
          onClose={closeSidebar}
          navigateTo={navigateTo}
          unreadCount={unreadCount}
        />
        {section === 'notifications' ? (
          <main className="portal-main">
            <NotificationsPage key={refreshKey} user={user} />
          </main>
        ) : (
          <Content
            onLogout={onLogout}
            user={user}
            groups={groups}
            section={section}
            subPath={subPath}
            refreshKey={refreshKey}
            navigateTo={navigateTo}
            goBack={goBack}
            {...content}
          />
        )}
      </div>
      <Companion
        name={user.studentName || user.name || user.username}
        studentId={user.role === 'student' ? user.id : null}
        onPractise={() => navigateTo('practice')}
        practising={section === 'practice'}
        onExam={() => navigateTo('assigned')}
        viewingExams={section === 'assigned'}
        exams={companionExams}
        finished={finishedAttempt ? { attempt: finishedAttempt, results: [] } : null}
      />
    </div>
  );
}
