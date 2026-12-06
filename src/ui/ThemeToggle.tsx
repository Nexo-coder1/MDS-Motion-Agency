import { Moon, Sun, BookOpen } from 'lucide-react';
import { useTheme, type Theme } from './theme';

const OPTIONS: { value: Theme; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'reading', label: 'Reading', icon: BookOpen },
];

export function ThemeToggle({ compact = true }: { compact?: boolean }) {
  const { theme, setTheme } = useTheme();
  const active = theme === 'system' ? 'light' : theme;
  return (
    <div className="seg" role="group" aria-label="Theme" style={compact ? { padding: 3 } : undefined}>
      {OPTIONS.map(o => {
        const Icon = o.icon;
        return (
          <button
            key={o.value}
            type="button"
            className={active === o.value ? 'on' : ''}
            onClick={() => setTheme(o.value)}
            aria-label={o.label}
            title={o.label}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Icon size={15} />
            {!compact && <span>{o.label}</span>}
          </button>
        );
      })}
    </div>
  );
}
