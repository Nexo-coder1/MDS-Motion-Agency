import { useMemo, type ReactNode } from 'react';
import { Users, UserCheck, MessageCircle, CalendarClock, TrendingUp, ShieldCheck, LayoutDashboard, Bell } from 'lucide-react';
import { Card, Badge } from '../../ui/components';
import { useAdminAppConfig } from '../adminConfig';
import type { Store } from '../types';

function startOfToday() { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); }
function startOfWeek() { const d = new Date(); const day = d.getDay(); d.setDate(d.getDate() - day); d.setHours(0, 0, 0, 0); return d.getTime(); }

export default function Overview({ store }: { store: Store }) {
  const { db } = store;
  const { config } = useAdminAppConfig();

  const s = useMemo(() => {
    const today = startOfToday();
    const week = startOfWeek();
    const sent = db.acts.filter(a => a.kind === 'messageSent');
    return {
      totalUsers: db.users.length,
      activeUsers: db.users.filter(u => u.status === 'Active').length,
      msgsToday: sent.filter(a => (a._ts ?? 0) >= today).length,
      msgsWeek: sent.filter(a => (a._ts ?? 0) >= week).length,
      interested: db.leads.filter(l => !l.deleted && l.status === 'Interested').length,
      totalLeads: db.leads.filter(l => !l.deleted).length,
      due: db.fus.filter(f => !f.done && !f.cancelled).length,
      unread: db.notices.filter(n => !n.read).length,
    };
  }, [db]);

  const top = useMemo(
    () => [...db.users].sort((a, b) => b.msgs - a.msgs).slice(0, 5),
    [db.users],
  );

  return (
    <div className="stack">
      <div className="row-between">
        <div>
          <h2>Admin Overview</h2>
          <div className="small muted">Agency-wide performance at a glance</div>
        </div>
        <Badge tone={config.enabled ? 'ok' : 'err'} icon={<ShieldCheck size={12} />}>{config.enabled ? 'App live' : 'App disabled'}</Badge>
      </div>

      <div className="stats-grid">
        <Stat icon={<Users size={18} />} value={s.totalUsers} label="Total users" />
        <Stat icon={<UserCheck size={18} />} value={s.activeUsers} label="Active users" tone="ok" />
        <Stat icon={<MessageCircle size={18} />} value={s.msgsToday} label="Messages today" />
        <Stat icon={<CalendarClock size={18} />} value={s.msgsWeek} label="Messages this week" tone="info" />
        <Stat icon={<TrendingUp size={18} />} value={s.interested} label="Interested leads" tone="ok" />
        <Stat icon={<LayoutDashboard size={18} />} value={s.totalLeads} label="Total leads" />
      </div>

      <div className="grid-2">
        <Card className="stack-sm">
          <div className="row-between"><span className="strong">Team leaderboard</span><Badge tone="neutral">by messages</Badge></div>
          {top.length === 0 ? (
            <p className="small muted">No users yet. Invite your team from the Users section.</p>
          ) : (
            top.map((u, i) => (
              <div key={u.id} className="row gap-10" style={{ padding: '7px 0', borderBottom: '1px solid var(--border)' }}>
                <div className="lead-avatar" style={{ width: 30, height: 30, fontSize: '.8rem' }}>{i + 1}</div>
                <div className="grow">
                  <div className="small strong">{u.name || u.email}</div>
                  <div className="tiny muted">{u.role}</div>
                </div>
                <Badge tone="primary">{u.msgs} msgs</Badge>
              </div>
            ))
          )}
        </Card>

        <Card className="stack-sm">
          <div className="row-between"><span className="strong">Pipeline health</span><Bell size={16} className="muted" /></div>
          <div className="kv"><span className="k">Follow-ups open</span><span>{s.due}</span></div>
          <div className="kv"><span className="k">Interested leads</span><span>{s.interested}</span></div>
          <div className="kv"><span className="k">Unread notifications</span><span>{s.unread}</span></div>
          <div className="kv"><span className="k">Templates</span><span>{db.tpls.length}</span></div>
          <div className="kv"><span className="k">Agency lead limit</span><span>{db.settings.limit}</span></div>
          <p className="tiny faint mt-8">Privacy: individual lead names and phone numbers are never shown to admins.</p>
        </Card>
      </div>
    </div>
  );
}

function Stat({ icon, value, label, tone }: { icon: ReactNode; value: number; label: string; tone?: 'ok' | 'info' }) {
  const color = tone === 'ok' ? 'var(--ok)' : tone === 'info' ? 'var(--info)' : 'var(--primary)';
  return (
    <div className="stat-card">
      <div className="stat-ic" style={{ color }}>{icon}</div>
      <div className="stat-val">{value}</div>
      <div className="stat-lab">{label}</div>
    </div>
  );
}
