import { useState } from 'react';
import { flushSync } from 'react-dom';
import { liquidTransition } from '../../../utils/liquidTransition.js';
import { usePortalRoute } from '../../../hooks/usePortalRoute.js';

export function usePortalShell({ basePath, validSections, defaultSection, backFallback }, options) {
  const [section, setRouteSection, subPath] = usePortalRoute(
    basePath,
    validSections,
    defaultSection,
    options
  );
  const [history, setHistory] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const navigateTo = (nextTarget, button = null, origin = null) => {
    const select = () => {
      if (nextTarget !== section || subPath) {
        setHistory((prev) => [...prev, subPath ? `${section}/${subPath}` : section]);
        setRouteSection(nextTarget);
      }
      setSidebarOpen(false);
    };
    liquidTransition(
      nextTarget === section ? null : button,
      () => flushSync(select),
      'navigation',
      origin
    );
  };

  const goBack = () => {
    if (history.length > 0) {
      const prev = history[history.length - 1];
      setHistory((h) => h.slice(0, -1));
      setRouteSection(prev);
    } else {
      setRouteSection(backFallback);
    }
    setSidebarOpen(false);
  };

  return {
    section,
    subPath,
    navigateTo,
    goBack,
    sidebarOpen,
    setSidebarOpen,
    profileMenuOpen,
    setProfileMenuOpen,
    refreshKey,
    closeSidebar: () => setSidebarOpen(false),
    onRefresh: () => setRefreshKey((key) => key + 1),
  };
}
