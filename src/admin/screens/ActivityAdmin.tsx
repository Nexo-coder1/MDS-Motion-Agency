import { useMemo, useState } from 'react';
import { Activity as ActivityIcon, Users, Shield } from 'lucide-react';
import { Card, Badge, Empty, Segmented } from '../../ui/components';
import type { Store } from '../types';

const CATS = ['Lead', 'Message', 'Follow-up', 'Project', 'Payment', 'Admin', 'Team', 'Finance'];

export default function ActivityAdmin({ store, initialUid }: { store: Store; initialUid?: string }) {
  const { db } = store;
  const [view, setView] = useState<'user' | 'global'>('user');
  const [uid, setUid] = useState(initialUid ?? db.users[0]?.id ?? '');

  const userMap = useMemo(() => new Map(db.users.map(u => [u.id, u.name || u.email] as const)), [db.users]);

  const rows = useMemo(() => {
    if (view === 'global') return db.acts;
    return db.acts.filter(a => a.by === uid);
  }, [db.acts, view, uid]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const a of rows) c[a.cat ?? 'Admin'] = (c[a.cat ?? 'Admin'] ?? 0) + 1;
    return c;
  }, [rows]);

  const fmt = (a: { _ts?: number; at: string }) => a._ts ? new Date(a._ts).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : a.at;

  return (
    <div className="stack">
      <div>
        <h2>Activity Logs</h2>
        <div className="small muted">Audit trail without exposing lead personal data</div>
      </div>

      <Segmented options={[{ value: 'user', label: 'By user' }, { value: 'global', label: 'Global log' }]} value={view} onChange={v => setView(v as 'user' | 'global')} />

      {view === 'user' && (
        <Card className="stack-sm">
          <div className="row gap-8">
            <Users size={16} className="muted" />
            <select className="input" value={uid} onChange={e => setUid(e.target.value)}>
              {db.users.length === 0 && <option value="">No users</option>}
              {db.users.map(u => <option key={u.id} value={u.id}>{u.name || u.email} ({u.role})</option>)}
            </select>
          </div>
          <div className="row gap-6 wrap">
            {CATS.filter(c => counts[c]).map(c => (
              <Badge key={c} tone="primary">{c}: {counts[c]}</Badge>
            ))}
            {rows.length === 0 && <span className="small muted">No activity recorded for this user.</span>}
          </div>
        </Card>
      )}

      <Card className="stack-sm" style={{ padding: 10 }}>
        <div className="row gap-6" style={{ padding: '4px 6px' }}>
          <Shield size={14} className="muted" />
          <span className="tiny faint">Lead names and phone numbers are hidden. Only categories, actors and timestamps are shown.</span>
        </div>
        {rows.length === 0 ? (
          <Empty icon={<ActivityIcon size={28} />} title="No activity" text="Actions will appear here as the team works." />
        ) : (
          rows.slice(0, 100).map(a => (
            <div key={a.id} className="row gap-10" style={{ padding: '8px 6px', borderBottom: '1px solid var(--border)' }}>
              <div className="icon-wrap" style={{ width: 30, height: 30, borderRadius: 9, display: 'grid', placeItems: 'center', background: 'var(--surface-2)', color: 'var(--primary)', flex: 'none' }}>
                <ActivityIcon size={14} />
              </div>
              <div className="grow">
                <div className="small strong">{a.cat ?? 'Activity'} event</div>
                <div className="tiny muted">{view === 'global' ? (userMap.get(a.by) ?? a.by ?? 'System') : (userMap.get(uid) ?? 'User')} · {fmt(a)}</div>
              </div>
            </div>
          ))
        )}
      </Card>
    </div>
  );
}
