import { useCallback, useEffect, useState } from 'react';

function resolveSectionFromPath(basePath, validSections, fallback) {
  const path = (window.location.pathname || '').replace(/\/+$/, '');
  const prefix = basePath.replace(/\/+$/, '');
  if (path.startsWith(`${prefix}/`)) {
    const seg = path.slice(prefix.length + 1).split('/')[0];
    if (validSections.includes(seg)) {
      return seg;
    }
  }
  return fallback;
}

export function usePortalRoute(basePath, validSections, defaultSection, { initialSection, returnKey = 0 } = {}) {
  const [section, setSection] = useState(() => {
    const fallback = validSections.includes(initialSection) ? initialSection : defaultSection;
    return resolveSectionFromPath(basePath, validSections, fallback);
  });

  // Sync URL when mounting on a non-matching or root path
  useEffect(() => {
    const prefix = basePath.replace(/\/+$/, '');
    const expected = `${prefix}/${section}`;
    const current = (window.location.pathname || '').replace(/\/+$/, '');
    if (current !== expected) {
      window.history.replaceState({ section }, '', expected);
    }
  }, [basePath, section]);

  // Support explicit programmatic return (e.g. exiting test -> practice, result -> dashboard)
  useEffect(() => {
    if (returnKey > 0 && initialSection && validSections.includes(initialSection)) {
      setSection(initialSection);
      const prefix = basePath.replace(/\/+$/, '');
      window.history.pushState({ section: initialSection }, '', `${prefix}/${initialSection}`);
    }
  }, [returnKey, initialSection, basePath, validSections]);

  // Handle browser Back / Forward buttons
  useEffect(() => {
    const onPopState = () => {
      const next = resolveSectionFromPath(basePath, validSections, defaultSection);
      setSection(next);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [basePath, validSections, defaultSection]);

  const navigateTo = useCallback(
    (nextSection) => {
      if (!validSections.includes(nextSection)) return;
      setSection((prev) => {
        if (prev !== nextSection) {
          const prefix = basePath.replace(/\/+$/, '');
          window.history.pushState({ section: nextSection }, '', `${prefix}/${nextSection}`);
        }
        return nextSection;
      });
    },
    [basePath, validSections]
  );

  return [section, navigateTo];
}
