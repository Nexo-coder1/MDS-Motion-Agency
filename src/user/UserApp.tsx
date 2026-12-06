import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard, Users, FileText, User, MoreVertical, Bell, Plus, Search, Wrench,
  ClipboardList, Activity as ActivityIcon, Settings as SettingsIcon, HelpCircle, Upload, ScanLine, Hash,
  LogOut, ChevronRight, MessageSquare,
} from 'lucide-react';
import { useWorkspace } from '../services/userWorkspace';
import { useAppConfig } from '../lib/appConfig';
import { useLang } from '../lib/i18n';
import { useToast, Button, IconButton, Sheet, Badge } from '../ui/components';
import { ThemeToggle } from '../ui/ThemeToggle';
import { PAGE_TITLES, type Page, type Nav } from './types';
import Dashboard from './screens/Dashboard';
import Leads from './screens/Leads';
import LeadDetail from './screens/LeadDetail';
import AddLead from './screens/AddLead';
import Templates from './screens/Templates';
import Tasks from './screens/Tasks';
import Activity from './screens/Activity';
import Notifications from './screens/Notifications';
import { Account, Profile } from './screens/Account';
import Settings from './screens/Settings';
import Help from './screens/Help';
import Import from './screens/Import';
import TemplatePicker from './screens/TemplatePicker';

const NAV = [
  { page: 'dashboard' as Page, label: 'Dashboard', icon: LayoutDashboard },
  { page: 'leads' as Page, label: 'Leads', icon: Users },
  { page: 'templates' as Page, label: 'Templates', icon: FileText },
  { page: 'account' as Page, label: 'Account', icon: User },
];

const MORE = [
  { page: 'tasks' as Page, label: 'Tasks', icon: ClipboardList },
  { page: 'activity' as Page, label: 'Activity', icon: ActivityIcon },
  { page: 'notifications' as Page, label: 'Notifications', icon: Bell },
  { page: 'picker' as Page, label: 'Template Picker', icon: MessageSquare },
  { page: 'import' as Page, label: 'Bulk Import', icon: Upload },
  { page: 'bulk' as Page, label: 'Bulk Numbers', icon: Hash },
  { page: 'ocr' as Page, label: 'Screenshot OCR', icon: ScanLine },
  { page: 'settings' as Page, label: 'Settings', icon: SettingsIcon },
  { page: 'help' as Page, label: 'Help & Support', icon: HelpCircle },
];

export default function UserApp({ onSignOut }: { onSignOut: () => void }) {
  const ws = useWorkspace();
  const { config } = useAppConfig();
  const { t } = useLang();
  const { toast } = useToast();
  const [page, setPage] = useState<Page>('dashboard');
  const [openLead, setOpenLead] = useState<string | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    if (!ws.error) return;
    toast(ws.error, 'err');
    ws.clearError();
  }, [ws.error]); // eslint-disable-line react-hooks/exhaustive-deps

  const nav: Nav = {
    go: p => { setPage(p); setOpenLead(null); },
    openLead: id => { setOpenLead(id); setPage('leads'); },
  };

  const unread = ws.notices.filter(n => !n.read).length;
  const title = openLead ? 'Lead Details' : PAGE_TITLES[page];

  if (!config.enabled) {
    return (
      <div className="auth-wrap">
        <div className="auth-card card card-pad-lg center">
          <div className="auth-brand">
            <span className="logo lg"><Wrench size={24} /></span>
            <div className="auth-title">Under maintenance</div>
            <p className="muted small">{config.maintenanceMessage}</p>
          </div>
          <Button variant="secondary" block icon={<LogOut size={16} />} onClick={onSignOut}>{t('signOut')}</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand" style={{ paddingBottom: 18 }}>
          <span className="logo">M</span>
          <div>
            <div className="brand-name">MDS Motion</div>
            <div className="brand-sub">{config.tagline || 'Lead Manager'}</div>
          </div>
        </div>
        <div className="stack-sm">
          {NAV.map(n => {
            const Icon = n.icon;
            return (
              <button key={n.page} className={`nav-item${page === n.page && !openLead ? ' active' : ''}`} onClick={() => nav.go(n.page)}>
                <Icon size={18} /> {n.label}
              </button>
            );
          })}
        </div>
        <div className="nav-section">More</div>
        <div className="stack-sm">
          {MORE.map(n => {
            const Icon = n.icon;
            return (
              <button key={n.page} className={`nav-item${page === n.page && !openLead ? ' active' : ''}`} onClick={() => nav.go(n.page)}>
                <Icon size={18} /> {n.label}
                {n.page === 'notifications' && unread > 0 && <span className="count">{unread}</span>}
              </button>
            );
          })}
        </div>
        <button className="nav-item" style={{ marginTop: 'auto' }} onClick={onSignOut}><LogOut size={18} /> {t('signOut')}</button>
      </aside>

      <div className="main-col">
        <header className="topbar">
          <div className="brand" style={{ gap: 8 }}>
            <span className="logo">M</span>
            <div className="page-title">{title}</div>
          </div>
          <div className="top-actions">
            <div className="desktop-theme"><ThemeToggle /></div>
            <IconButton label="Add lead" onClick={() => nav.go('add')} className="add-btn"><Plus size={18} /></IconButton>
            <IconButton label="Search" onClick={() => nav.go('leads')}><Search size={18} /></IconButton>
            <IconButton label="Notifications" badge={unread} onClick={() => nav.go('notifications')}><Bell size={18} /></IconButton>
            <IconButton label="More" onClick={() => setMoreOpen(true)}><MoreVertical size={18} /></IconButton>
            <button className="avatar" onClick={() => nav.go('account')} aria-label="Account">O</button>
          </div>
        </header>

        {config.banner && <div className="notice info" style={{ margin: '10px 16px 0' }}>{config.banner}</div>}
        {ws.saving && <div className="notice" style={{ margin: '10px 16px 0', fontSize: '.78rem' }}>Saving to your workspace…</div>}

        <main className="content">
          <div className="page">
            <AnimatePresence mode="wait">
              <motion.div
                key={openLead ? `lead-${openLead}` : page}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.22, 0.8, 0.25, 1] }}
              >
                {openLead ? (
                  <LeadDetail ws={ws} leadId={openLead} onBack={() => setOpenLead(null)} />
                ) : page === 'dashboard' ? <Dashboard ws={ws} nav={nav} />
                  : page === 'leads' ? <Leads ws={ws} nav={nav} />
                  : page === 'add' ? <AddLead ws={ws} nav={nav} />
                  : page === 'templates' ? <Templates ws={ws} />
                  : page === 'picker' ? <TemplatePicker ws={ws} />
                  : page === 'tasks' ? <Tasks ws={ws} nav={nav} />
                  : page === 'activity' ? <Activity ws={ws} />
                  : page === 'notifications' ? <Notifications ws={ws} />
                  : page === 'account' ? <Account ws={ws} nav={nav} onSignOut={onSignOut} />
                  : page === 'profile' ? <Profile onSignOut={onSignOut} />
                  : page === 'settings' ? <Settings onSignOut={onSignOut} />
                  : page === 'help' ? <Help />
                  : page === 'import' ? <Import ws={ws} nav={nav} />
                  : page === 'bulk' ? <Import ws={ws} nav={nav} initialTab="numbers" />
                  : page === 'ocr' ? <Import ws={ws} nav={nav} initialTab="ocr" />
                  : <Dashboard ws={ws} nav={nav} />}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>

      <nav className="mobile-nav" aria-label="Bottom navigation">
        {NAV.map(n => {
          const Icon = n.icon;
          const active = page === n.page && !openLead;
          return (
            <button key={n.page} className={active ? 'on' : ''} onClick={() => nav.go(n.page)}>
              <Icon size={21} />
              <span>{n.label}</span>
            </button>
          );
        })}
      </nav>

      <Sheet open={moreOpen} title="More" onClose={() => setMoreOpen(false)}>
        <div className="stack-sm">
          {MORE.map(m => {
            const Icon = m.icon;
            return (
              <button key={m.page} className="list-row" onClick={() => { nav.go(m.page); setMoreOpen(false); }}>
                <div className="icon-wrap"><Icon size={17} /></div>
                <span className="grow strong small">{m.label}</span>
                {m.page === 'notifications' && unread > 0 && <Badge tone="primary">{unread}</Badge>}
                <ChevronRight size={16} className="muted" />
              </button>
            );
          })}
          <div className="row-between" style={{ padding: '8px 12px' }}>
            <span className="small muted">{t('theme')}</span>
            <ThemeToggle />
          </div>
          <Button variant="secondary" block icon={<LogOut size={16} />} onClick={onSignOut}>{t('signOut')}</Button>
        </div>
      </Sheet>
    </div>
  );
}
