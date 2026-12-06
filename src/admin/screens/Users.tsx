import { useMemo, useState } from 'react';
import { Users as UsersIcon, UserPlus, ShieldBan, ShieldCheck, Mail, Activity as ActivityIcon, Send } from 'lucide-react';
import { Card, Button, Badge, Field, Modal, Empty, useToast } from '../../ui/components';
import { newId, type Role, type User } from '../../services/adminStore';
import type { Store } from '../types';

const ROLES: Role[] = ['Owner', 'Manager', 'Sales', 'Editor', 'Finance'];

export default function Users({ store, onViewActivity }: { store: Store; onViewActivity: (uid: string) => void }) {
  const { db, set } = store;
  const { toast } = useToast();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('Sales');

  const msgCount = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of db.acts) {
      if (a.kind === 'messageSent' && a.by) m.set(a.by, (m.get(a.by) ?? 0) + 1);
    }
    return m;
  }, [db.acts]);

  const leadCount = (uid: string) => db.leads.filter(l => l.owner === uid && !l.deleted).length;

  const toggleBlock = (u: User) => {
    const next = u.status === 'Suspended' ? 'Active' : 'Suspended';
    set(d => ({ ...d, users: d.users.map(x => x.id === u.id ? { ...x, status: next } : x) }));
    toast(`${u.name || u.email} ${next === 'Suspended' ? 'blocked' : 'unblocked'}`, 'ok');
  };

  const invite = () => {
    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email)) { toast('Enter a valid email address.', 'err'); return; }
    set(d => ({ ...d, invites: [{ id: newId(), email: email.trim(), role, sent: 'Just now' }, ...d.invites] }));
    toast(`Invitation created for ${email.trim()}`, 'ok');
    setEmail('');
    setInviteOpen(false);
  };

  const removeInvite = (id: string) => set(d => ({ ...d, invites: d.invites.filter(i => i.id !== id) }));

  return (
    <div className="stack">
      <div className="row-between">
        <div>
          <h2>Users Management</h2>
          <div className="small muted">{db.users.length} users · {db.users.filter(u => u.status === 'Active').length} active</div>
        </div>
        <Button sm icon={<UserPlus size={16} />} onClick={() => setInviteOpen(true)}>Invite user</Button>
      </div>

      {db.users.length === 0 ? (
        <Card><Empty icon={<UsersIcon size={32} />} title="No users yet" text="Invite your team to start managing leads." action={<Button sm icon={<UserPlus size={15} />} onClick={() => setInviteOpen(true)}>Invite user</Button>} /></Card>
      ) : (
        <div className="list-cards">
          {db.users.map(u => (
            <Card key={u.id} className="stack-sm">
              <div className="row gap-10">
                <div className="lead-avatar" style={{ width: 40, height: 40 }}>{(u.name || u.email || '?').slice(0, 1).toUpperCase()}</div>
                <div className="grow">
                  <div className="row gap-6">
                    <span className="strong ellipsis">{u.name || 'Unnamed user'}</span>
                    <Badge tone={u.status === 'Active' ? 'ok' : u.status === 'Suspended' ? 'err' : 'warn'}>{u.status}</Badge>
                  </div>
                  <div className="tiny muted ellipsis">{u.email}</div>
                </div>
                <Badge tone="primary">{u.role}</Badge>
              </div>
              <div className="row gap-12 small">
                <span className="row gap-4"><UsersIcon size={14} className="muted" /> {leadCount(u.id)} leads</span>
                <span className="row gap-4"><Send size={14} className="muted" /> {msgCount.get(u.id) ?? u.msgs} msgs</span>
              </div>
              <div className="row gap-6">
                <Button sm variant="secondary" icon={<ActivityIcon size={14} />} onClick={() => onViewActivity(u.id)}>Activity</Button>
                <Button sm variant={u.status === 'Suspended' ? 'secondary' : 'danger'} icon={u.status === 'Suspended' ? <ShieldCheck size={14} /> : <ShieldBan size={14} />} onClick={() => toggleBlock(u)}>
                  {u.status === 'Suspended' ? 'Unblock' : 'Block'}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {db.invites.length > 0 && (
        <Card className="stack-sm">
          <span className="strong row gap-6"><Mail size={16} /> Pending invitations</span>
          {db.invites.map(inv => (
            <div key={inv.id} className="row gap-8" style={{ padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
              <div className="grow">
                <div className="small strong ellipsis">{inv.email}</div>
                <div className="tiny muted">{inv.role} · sent {inv.sent}</div>
              </div>
              <Button sm variant="ghost" onClick={() => removeInvite(inv.id)}>Revoke</Button>
            </div>
          ))}
        </Card>
      )}

      <Modal open={inviteOpen} title="Invite a user" onClose={() => setInviteOpen(false)} footer={<><Button variant="secondary" onClick={() => setInviteOpen(false)}>Cancel</Button><Button onClick={invite} icon={<UserPlus size={15} />}>Create invite</Button></>}>
        <Field label="Email address"><input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="teammate@example.com" /></Field>
        <Field label="Role">
          <select value={role} onChange={e => setRole(e.target.value as Role)}>
            {ROLES.map(r => <option key={r}>{r}</option>)}
          </select>
        </Field>
        <p className="small muted">The invited user signs up from the login screen using this email. The Owner can activate their access here.</p>
      </Modal>
    </div>
  );
}
