import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard, Users, Activity as ActivityIcon, FileText, Tags, Settings, LogOut,
  MoreVertical, ChevronRight, Shield,
} from 'lucide-react';
import { useAdminStore } from '../services/adminStore';
import { useToast, IconButton, Sheet, Button, Spinner } from '../ui/components';
import { ThemeToggle } from '../ui/ThemeToggle';
import { SECTION_LABELS, type Section } from './types';
import Overview from './screens/Overview';
import UsersScreen from './screens/Users';
import ActivityAdmin from './screens/ActivityAdmin';
import TemplatesAdmin from './screens/TemplatesAdmin';
import CategoriesAdmin from './screens/CategoriesAdmin';
import AppSettings from './screens/AppSettings';

const ITEMS: { section: Section; icon: typeof LayoutDashboard }[] = [
  { section: 'overview', icon: LayoutDashboard },
  { section: 'users', icon: Users },
  { section: 'activity', icon: ActivityIcon },
  { section: 'templates', icon: FileText },
  { section: 'categories', icon: Tags },
  { section: 'settings', icon: Settings },
];

export default function AdminApp({ onSignOut }: { onSignOut: () => void }) {
  const store = useAdminStore();
  const { toast } = useToast();
  const [section, setSection] = useState<Section>('overview');
  const [activityUid, setActivityUid] = useState<string | undefined>();
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    if (!store.error) return;
    toast(store.error, 'err');
    store.clearError();
  }, [store.error]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (s: Section) => { setSection(s); setMoreOpen(false); };

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="brand" style={{ paddingBottom: 16 }}>
          <span className="logo" style={{ borderRadius: 11 }}><Shield size={18} /></span>
          <div>
            <div className="brand-name">MDS Admin</div>
            <div className="brand-sub">Owner console</div>
          </div>
        </div>
        <div className="stack-sm">
          {ITEMS.map(it => {
            const Icon = it.icon;
            return (
              <button key={it.section} className={`nav-item${section === it.section ? ' active' : ''}`} onClick={() => go(it.section)}>
                <Icon size={18} /> {SECTION_LABELS[it.section]}
              </button>
            );
          })}
        </div>
        <div style={{ marginTop: 'auto' }}>
          <div className="row-between" style={{ padding: '8px 12px' }}>
            <span className="tiny muted">Theme</span>
            <ThemeToggle />
          </div>
          <button className="nav-item" onClick={onSignOut}><LogOut size={18} /> Sign out</button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="topbar">
          <div className="brand" style={{ gap: 8 }}>
            <span className="logo" style={{ borderRadius: 11 }}><Shield size={18} /></span>
            <div className="page-title">{SECTION_LABELS[section]}</div>
          </div>
          <div className="top-actions">
            <div className="desktop-theme"><ThemeToggle /></div>
            <IconButton label="More sections" onClick={() => setMoreOpen(true)}><MoreVertical size={18} /></IconButton>
            <IconButton label="Sign out" onClick={onSignOut}><LogOut size={18} /></IconButton>
          </div>
        </header>

        <main className="admin-content">
          <div className="page">
            {store.loading ? (
              <Spinner label="Loading workspace…" />
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={section + (activityUid ?? '')}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: [0.22, 0.8, 0.25, 1] }}
                >
                  {section === 'overview' ? <Overview store={store} />
                    : section === 'users' ? <UsersScreen store={store} onViewActivity={uid => { setActivityUid(uid); setSection('activity'); }} />
                    : section === 'activity' ? <ActivityAdmin store={store} initialUid={activityUid} />
                    : section === 'templates' ? <TemplatesAdmin store={store} />
                    : section === 'categories' ? <CategoriesAdmin />
                    : <AppSettings />}
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </main>
      </div>

      <nav className="admin-mobile-nav">
        {ITEMS.filter(i => ['overview', 'users', 'activity', 'templates', 'settings'].includes(i.section)).map(it => {
          const Icon = it.icon;
          return (
            <button key={it.section} className={section === it.section ? 'on' : ''} onClick={() => go(it.section)}>
              <Icon size={19} />
              <span>{SECTION_LABELS[it.section]}</span>
            </button>
          );
        })}
      </nav>

      <Sheet open={moreOpen} title="Admin sections" onClose={() => setMoreOpen(false)}>
        <div className="stack-sm">
          {ITEMS.map(it => {
            const Icon = it.icon;
            return (
              <button key={it.section} className="list-row" onClick={() => go(it.section)}>
                <div className="icon-wrap"><Icon size={17} /></div>
                <span className="grow strong small">{SECTION_LABELS[it.section]}</span>
                <ChevronRight size={16} className="muted" />
              </button>
            );
          })}
          <Button variant="secondary" block icon={<LogOut size={16} />} onClick={onSignOut}>Sign out</Button>
        </div>
      </Sheet>
    </div>
  );
}
