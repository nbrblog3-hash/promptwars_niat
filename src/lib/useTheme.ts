/**
 * useTheme — Light/Dark mode preference manager.
 *
 * Rules:
 * - Default = 'light' (no localStorage key set → light mode).
 * - Persists to localStorage key 'mz-theme'.
 * - Applies data-theme="dark" attribute to <html> for dark mode.
 * - Light mode: attribute absent (clean default).
 * - Updates <meta name="theme-color"> to match the active canvas.
 */

import { useCallback, useLayoutEffect, useState } from 'react';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'mz-theme';
const DATA_ATTR = 'data-theme';

function readPersistedTheme(): Theme {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
  } catch {
    // localStorage unavailable (private browsing, security policy)
  }
  return 'light';
}

function applyTheme(theme: Theme): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') {
    root.setAttribute(DATA_ATTR, 'dark');
  } else {
    root.removeAttribute(DATA_ATTR);
  }
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) {
    meta.content = theme === 'dark' ? '#06090f' : '#f4f6fb';
  }
}

function persistTheme(theme: Theme): void {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // ignore write failure
  }
}

// Synchronously align DOM before React mounts to prevent any theme flash on persisted reload.
applyTheme(readPersistedTheme());

/**
 * Returns [currentTheme, toggleTheme].
 */
export function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(readPersistedTheme);

  useLayoutEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: Theme = prev === 'light' ? 'dark' : 'light';
      applyTheme(next);
      persistTheme(next);
      return next;
    });
  }, []);

  return [theme, toggleTheme];
}
