import { useState, type ReactNode } from 'react';
import { updateProfile } from 'firebase/auth';
import {
  User, Settings, Bell, Activity as ActivityIcon, HelpCircle, LogOut, ChevronRight, Mail, Shield,
  MessageCircle, Users, TrendingUp, Pencil, Check,
} from 'lucide-react';
import { Card, Button, Field, Badge, useToast } from '../../ui/components';
import { ThemeToggle } from '../../ui/ThemeToggle';
import { useLang } from '../../lib/i18n';
import { auth } from '../../firebase';
import type { Workspace, Nav } from '../types';

export function Account({ ws, nav, onSignOut }: { ws: Workspace; nav: Nav; onSignOut: () => void }) {
  const { t, lang } = useLang();
  const email = auth.currentUser?.email ?? '';
  const name = auth.currentUser?.displayName || 'Owner';
  const sent = ws.activity.filter(a => a.kind === 'messageSent').length;
  const interested = ws.leads.filter(l => !l.deleted && l.status === 'Interested').length;

  const links: { icon: typeof User; label: string; onClick: () => void }[] = [
    { icon: User, label: t('profile'), onClick: () => nav.go('profile') },
    { icon: Settings, label: t('settings'), onClick: () => nav.go('settings') },
    { icon: Bell, label: t('notifications'), onClick: () => nav.go('notifications') },
    { icon: ActivityIcon, label: t('activity'), onClick: () => nav.go('activity') },
    { icon: HelpCircle, label: t('help'), onClick: () => nav.go('help') },
  ];

  return (
    <div className="stack">
      <h2>{t('account')}</h2>

      <Card className="stack-sm">
        <div className="row gap-12">
          <div className="lead-avatar" style={{ width: 56, height: 56, fontSize: '1.2rem' }}>{name.slice(0, 1).toUpperCase()}</div>
          <div className="grow">
            <div className="strong" style={{ fontSize: '1.05rem' }}>{name}</div>
            <div className="small muted row gap-6"><Mail size={13} /> {email || 'Owner account'}</div>
            <Badge tone="primary">Owner</Badge>
          </div>
        </div>
        <div className="row-between mt-8">
          <span className="small muted">{t('theme')}</span>
          <ThemeToggle compact={false} />
        </div>
      </Card>

      <div className="stats-grid">
        <MiniStat icon={<Users size={16} />} value={ws.leads.filter(l => !l.deleted).length} label={lang === 'hi' ? 'लीड्स' : 'Leads'} />
        <MiniStat icon={<MessageCircle size={16} />} value={sent} label={lang === 'hi' ? 'मैसेज' : 'Messages'} />
        <MiniStat icon={<TrendingUp size={16} />} value={interested} label={t('interested')} />
      </div>

      <Card className="stack-sm" style={{ padding: 8 }}>
        {links.map(l => {
          const Icon = l.icon;
          return (
            <button key={l.label} className="list-row" onClick={l.onClick}>
              <div className="icon-wrap"><Icon size={17} /></div>
              <span className="grow strong small">{l.label}</span>
              <ChevronRight size={17} className="muted" />
            </button>
          );
        })}
      </Card>

      <Button variant="secondary" block icon={<LogOut size={17} />} onClick={onSignOut}>{t('signOut')}</Button>
    </div>
  );
}

export function Profile({ onSignOut }: { onSignOut: () => void }) {
  const { t } = useLang();
  const { toast } = useToast();
  const [name, setName] = useState(auth.currentUser?.displayName || 'Owner');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const email = auth.currentUser?.email ?? '';

  const save = async () => {
    if (!auth.currentUser) return;
    setSaving(true);
    try {
      await updateProfile(auth.currentUser, { displayName: name.trim() });
      toast('Profile updated', 'ok');
      setEditing(false);
    } catch {
      toast('Could not update profile', 'err');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="stack">
      <h2>{t('profile')}</h2>
      <Card className="stack-sm">
        <div className="row gap-12">
          <div className="lead-avatar" style={{ width: 64, height: 64, fontSize: '1.4rem' }}>{name.slice(0, 1).toUpperCase()}</div>
          <div className="grow">
            {editing ? (
              <Field label={t('name')}><input value={name} onChange={e => setName(e.target.value)} /></Field>
            ) : (
              <>
                <div className="strong" style={{ fontSize: '1.1rem' }}>{name}</div>
                <div className="small muted">{email}</div>
                <Badge tone="primary" icon={<Shield size={12} />}>Owner account</Badge>
              </>
            )}
          </div>
          <button className="btn-icon" onClick={() => editing ? void save() : setEditing(true)} disabled={saving} aria-label={editing ? 'Save' : 'Edit'}>
            {editing ? <Check size={18} /> : <Pencil size={17} />}
          </button>
        </div>
        {editing && (
          <div className="row-end">
            <Button variant="secondary" sm onClick={() => { setEditing(false); setName(auth.currentUser?.displayName || 'Owner'); }}>{t('cancel')}</Button>
            <Button sm loading={saving} onClick={() => void save()}>{t('save')}</Button>
          </div>
        )}
      </Card>

      <Card className="stack-sm">
        <div className="kv"><span className="k">{t('email')}</span><span>{email}</span></div>
        <div className="kv"><span className="k">Role</span><span>Owner</span></div>
        <div className="kv"><span className="k">Workspace</span><span>MDS Motion Agency</span></div>
        <div className="kv"><span className="k">Auth provider</span><span>Firebase</span></div>
      </Card>

      <Button variant="secondary" block icon={<LogOut size={17} />} onClick={onSignOut}>{t('signOut')}</Button>
    </div>
  );
}

function MiniStat({ icon, value, label }: { icon: ReactNode; value: number; label: string }) {
  return (
    <div className="stat-card">
      <div className="stat-ic">{icon}</div>
      <div className="stat-val">{value}</div>
      <div className="stat-lab">{label}</div>
    </div>
  );
}
