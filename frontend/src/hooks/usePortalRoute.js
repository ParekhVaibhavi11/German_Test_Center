import { useCallback, useEffect, useState } from 'react';

function resolveRouteFromPath(basePath, validSections, fallback) {
  const path = (window.location.pathname || '').replace(/\/+$/, '');
  const prefix = basePath.replace(/\/+$/, '');
  if (path.startsWith(`${prefix}/`)) {
    const rest = path.slice(prefix.length + 1);
    const parts = rest.split('/').filter(Boolean);
    const seg = parts[0];
    if (validSections.includes(seg)) {
      return { section: seg, subPath: parts.slice(1).join('/') };
    }
  }
  return { section: fallback, subPath: '' };
}

export function usePortalRoute(basePath, validSections, defaultSection, { initialSection, returnKey = 0 } = {}) {
  const [route, setRoute] = useState(() => {
    const fallback = validSections.includes(initialSection) ? initialSection : defaultSection;
    return resolveRouteFromPath(basePath, validSections, fallback);
  });

  // Sync URL when mounting on a non-matching or root path
  useEffect(() => {
    const prefix = basePath.replace(/\/+$/, '');
    const expected = route.subPath ? `${prefix}/${route.section}/${route.subPath}` : `${prefix}/${route.section}`;
    const current = (window.location.pathname || '').replace(/\/+$/, '');
    if (current !== expected) {
      window.history.replaceState(route, '', expected);
    }
  }, [basePath, route]);

  // Support explicit programmatic return (e.g. exiting test -> practice, result -> dashboard)
  useEffect(() => {
    if (returnKey > 0 && initialSection && validSections.includes(initialSection)) {
      const next = { section: initialSection, subPath: '' };
      setRoute(next);
      const prefix = basePath.replace(/\/+$/, '');
      window.history.pushState(next, '', `${prefix}/${initialSection}`);
    }
  }, [returnKey, initialSection, basePath, validSections]);

  // Handle browser Back / Forward buttons
  useEffect(() => {
    const onPopState = () => {
      setRoute(resolveRouteFromPath(basePath, validSections, defaultSection));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [basePath, validSections, defaultSection]);

  const navigateTo = useCallback(
    (targetPath) => {
      const parts = String(targetPath || '').split('/').filter(Boolean);
      const nextSection = parts[0];
      const nextSubPath = parts.slice(1).join('/');
      if (!validSections.includes(nextSection)) return;
      setRoute((prev) => {
        if (prev.section !== nextSection || prev.subPath !== nextSubPath) {
          const prefix = basePath.replace(/\/+$/, '');
          const nextUrl = nextSubPath ? `${prefix}/${nextSection}/${nextSubPath}` : `${prefix}/${nextSection}`;
          const next = { section: nextSection, subPath: nextSubPath };
          window.history.pushState(next, '', nextUrl);
          return next;
        }
        return prev;
      });
    },
    [basePath, validSections]
  );

  return [route.section, navigateTo, route.subPath];
}
