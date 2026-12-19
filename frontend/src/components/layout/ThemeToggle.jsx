import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme.js';

export default function ThemeToggle() {
  const { isDark, setPreference } = useTheme();
  const label = `Switch to ${isDark ? 'light' : 'dark'} theme`;
  const Icon = isDark ? Sun : Moon;

  return (
    <button
      type="button"
      className="icon-button"
      aria-label={label}
      title={label}
      onClick={() => setPreference(isDark ? 'light' : 'dark')}
    >
      <Icon size={18} aria-hidden="true" />
    </button>
  );
}
