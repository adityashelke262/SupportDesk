import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { ThemeContext } from './ThemeContext.js';

const STORAGE_KEY = 'theme';
const PREFERENCES = ['light', 'dark', 'system'];

// Old browsers and the test environment do not have matchMedia.
const systemQuery = () => window.matchMedia?.('(prefers-color-scheme: dark)');
const isSystemDark = () => Boolean(systemQuery()?.matches);

function subscribeToSystem(onChange) {
  const query = systemQuery();
  query?.addEventListener('change', onChange);
  return () => query?.removeEventListener('change', onChange);
}

function readPreference() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return PREFERENCES.includes(saved) ? saved : 'system';
  } catch {
    return 'system';
  }
}

// The theme belongs to the device, not the account, so it is kept in the browser.
export default function ThemeProvider({ children }) {
  const [preference, setPreference] = useState(readPreference);
  const systemDark = useSyncExternalStore(subscribeToSystem, isSystemDark);
  const isDark = preference === 'dark' || (preference === 'system' && systemDark);

  useEffect(() => {
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
  }, [isDark]);

  const value = useMemo(
    () => ({
      preference,
      isDark,
      setPreference(next) {
        setPreference(next);
        try {
          localStorage.setItem(STORAGE_KEY, next);
        } catch {
          // Without storage the choice lasts until the page is closed.
        }
      },
    }),
    [preference, isDark],
  );
  return <ThemeContext value={value}>{children}</ThemeContext>;
}
