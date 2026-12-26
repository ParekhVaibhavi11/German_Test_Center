import React, { useSyncExternalStore } from 'react';
import { Moon, Sun } from 'lucide-react';
import './ThemeToggle.css';

import { liquidTransition } from '../utils/liquidTransition';

function toggleTheme(event) {
  const root = document.documentElement;
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  const apply = () => {
    root.dataset.theme = next;
    try {
      localStorage.setItem('bff_theme', next);
    } catch {
      // Browsers with storage disabled can still switch for this page.
    }
  };
  liquidTransition(event.currentTarget, apply, 'theme');
}

function subscribeToTheme(onChange) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

export function ThemeSwitch() {
  const isDark = useSyncExternalStore(
    subscribeToTheme,
    () => document.documentElement.dataset.theme === 'dark',
    () => false
  );
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Dark mode"
      className="theme-switch"
      onClick={toggleTheme}
    >
      <span aria-hidden="true" />
    </button>
  );
}

export default function ThemeToggle() {
  return (
    <button type="button" className="theme-toggle" onClick={toggleTheme}>
      <span>
        <Moon size={19} />
        Switch to dark mode
      </span>
      <span>
        <Sun size={19} />
        Switch to light mode
      </span>
    </button>
  );
}
