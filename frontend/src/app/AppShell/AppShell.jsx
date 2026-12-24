import React from 'react';
import AdminPortal from '../../pages/admin/AdminPortal.jsx';
import TeacherPortal from '../../pages/teacher/TeacherPortal.jsx';
import StudentPortal from '../../pages/student/StudentPortal.jsx';
import { StatusState } from '../../components/common/StatusState.jsx';
import PortalHeader from './Header/PortalHeader.jsx';
import PortalSidebar from './Sidebar/PortalSidebar.jsx';
import { getNavigation } from './navigation/index.js';
import { usePortalShell } from './hooks/usePortalShell.js';
import '../../shared/styles/portal.css';

const portals = { admin: AdminPortal, teacher: TeacherPortal, student: StudentPortal };

export default function AppShell(props) {
  const navigation = getNavigation(props.user?.role);
  if (!navigation) return <StatusState type="error" title="Portal unavailable" message="Unsupported role." />;
  return <Portal key={navigation.basePath} navigation={navigation} {...props} />;
}

function Portal({ user, navigation, initialSection, returnKey, onLogout, ...content }) {
  const { groups, roleLabel } = navigation;
  const { section, navigateTo, sidebarOpen, closeSidebar, subPath, refreshKey, goBack, ...header } =
    usePortalShell(navigation, { initialSection, returnKey });
  const Content = portals[user.role];

  return (
    <div className="portal-shell">
      <PortalHeader user={user} roleLabel={roleLabel} sidebarOpen={sidebarOpen}
        navigateTo={navigateTo} onLogout={onLogout} {...header} />
      <div className="portal-body">
        <PortalSidebar groups={groups} section={section} sidebarOpen={sidebarOpen}
          onClose={closeSidebar} navigateTo={navigateTo} />
        <Content user={user} groups={groups} section={section} subPath={subPath}
          refreshKey={refreshKey} navigateTo={navigateTo} goBack={goBack} {...content} />
      </div>
    </div>
  );
}
