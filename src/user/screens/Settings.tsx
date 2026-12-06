import { useEffect, useState } from 'react';
import { Sun, Moon, BookOpen, Download, LogOut, Globe, Target, Smartphone, Info, Check } from 'lucide-react';
import { Card, Button, Field, Segmented, useToast } from '../../ui/components';
import { useTheme, type Theme } from '../../ui/theme';
import { useLang } from '../../lib/i18n';
import { PWA_INSTALL_EVENT } from '../../lib/pwa';

const THEME_OPTIONS: { value: Theme; label: string; icon: typeof Sun; bg: string; fg: string; primary: string }[] = [
  { value: 'light', label: 'Light', icon: Sun, bg: '#FFFFFF', fg: '#1D1619', primary: '#800020' },
  { value: 'dark', label: 'Dark', icon: Moon, bg: '#121014', fg: '#FFFFFF', primary: '#B3263F' },
  { value: 'reading', label: 'Reading', icon: BookOpen, bg: '#F7F1E3', fg: '#2B2116', primary: '#800020' },
];

export default function Settings({ onSignOut }: { onSignOut: () => void }) {
  const { theme, setTheme } = useTheme();
  const { lang, setLang, t } = useLang();
  const { toast } = useToast();
  const [target, setTarget] = useState(Number(localStorage.getItem('mds.dailyTarget') || 10) || 10);
  const [installEvt, setInstallEvt] = useState<Event | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail as Event | undefined;
      if (detail) setInstallEvt(detail);
    };
    window.addEventListener(PWA_INSTALL_EVENT, handler);
    return () => window.removeEventListener(PWA_INSTALL_EVENT, handler);
  }, []);

  const install = async () => {
    if (!installEvt) { toast('Use your browser menu → “Install app” to add MDS Motion.', 'info'); return; }
    const evt = installEvt as Event & { prompt?: () => Promise<void> };
    await evt.prompt?.();
    setInstalled(true);
    setInstallEvt(null);
    toast('Installing app…', 'ok');
  };

  const saveTarget = (v: number) => {
    const n = Math.max(1, Math.min(100, v || 1));
    setTarget(n);
    localStorage.setItem('mds.dailyTarget', String(n));
  };

  return (
    <div className="stack">
      <h2>{t('settings')}</h2>

      <Card className="stack">
        <div className="strong row gap-6"><Sun size={16} /> {t('theme')}</div>
        <div className="grid-3">
          {THEME_OPTIONS.map(o => {
            const Icon = o.icon;
            return (
              <button
                key={o.value}
                onClick={() => setTheme(o.value)}
                className="card"
                style={{ background: o.bg, color: o.fg, borderColor: theme === o.value ? o.primary : 'var(--border)', borderWidth: theme === o.value ? 2 : 1, padding: 14, textAlign: 'left', boxShadow: 'none' }}
              >
                <div className="row-between">
                  <Icon size={18} style={{ color: o.primary }} />
                  {theme === o.value && <Check size={16} style={{ color: o.primary }} />}
                </div>
                <div className="strong mt-8" style={{ color: o.fg }}>{o.label}</div>
                <div className="tiny" style={{ color: o.primary, marginTop: 6 }}>● {o.primary}</div>
              </button>
            );
          })}
        </div>
        <label className="row-between">
          <span className="small muted">Follow system appearance</span>
          <button className={`switch${theme === 'system' ? ' on' : ''}`} onClick={() => setTheme(theme === 'system' ? 'light' : 'system')} aria-label="System theme" />
        </label>
      </Card>

      <Card className="stack">
        <div className="strong row gap-6"><Globe size={16} /> {t('language')}</div>
        <Segmented
          options={[{ value: 'en', label: 'English' }, { value: 'hi', label: 'Hinglish' }]}
          value={lang}
          onChange={v => setLang(v as 'en' | 'hi')}
        />
      </Card>

      <Card className="stack-sm">
        <div className="strong row gap-6"><Target size={16} /> {t('dailyTarget')}</div>
        <p className="small muted">Set how many messages you aim to send each day.</p>
        <Field label="Messages per day">
          <input type="number" min={1} max={100} value={target} onChange={e => saveTarget(Number(e.target.value))} />
        </Field>
      </Card>

      <Card className="row-between">
        <div className="row gap-10">
          <div className="stat-ic"><Smartphone size={17} /></div>
          <div>
            <div className="strong small">Install app</div>
            <div className="tiny muted">Add MDS Motion to your home screen.</div>
          </div>
        </div>
        <Button sm variant="secondary" icon={<Download size={15} />} onClick={() => void install()}>{installed ? 'Installed' : 'Install'}</Button>
      </Card>

      <Card className="row gap-10">
        <Info size={17} className="muted" />
        <div className="small muted">MDS Motion Lead Manager · v2.0 · Firebase project <strong>mdsmotion-2dcb6</strong></div>
      </Card>

      <Button variant="secondary" block icon={<LogOut size={17} />} onClick={onSignOut}>{t('signOut')}</Button>
    </div>
  );
}
