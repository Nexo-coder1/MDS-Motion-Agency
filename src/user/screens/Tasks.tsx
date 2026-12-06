import { useMemo, useState, type ReactElement } from 'react';
import { ClipboardList, Plus, Check, Trash2, CalendarClock, Target } from 'lucide-react';
import { Card, Button, Field, Badge, Empty, Modal, useToast, Progress } from '../../ui/components';
import { useLang } from '../../lib/i18n';
import { isoOffset, todayStr, fmtDate } from '../../lib/format';
import { newId } from '../../services/adminStore';
import type { Workspace, Nav } from '../types';

export default function Tasks({ ws, nav }: { ws: Workspace; nav: Nav }) {
  const { t, lang } = useLang();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ reason: '', due: todayStr, time: '10:00' });
  const [target, setTarget] = useState(Number(localStorage.getItem('mds.dailyTarget') || 10) || 10);

  const leadById = useMemo(() => new Map(ws.leads.map(l => [l.id, l])), [ws.leads]);
  const active = ws.followups.filter(f => !f.done && !f.cancelled);
  const groups = {
    overdue: active.filter(f => f.due < todayStr).sort((a, b) => a.due.localeCompare(b.due)),
    today: active.filter(f => f.due === todayStr),
    upcoming: active.filter(f => f.due > todayStr).sort((a, b) => a.due.localeCompare(b.due)),
    done: ws.followups.filter(f => f.done && !f.cancelled).slice(0, 20),
  };

  const sentToday = ws.activity.filter(a => a.kind === 'messageSent' && (a._ts ?? 0) >= new Date(new Date().setHours(0, 0, 0, 0)).getTime()).length;

  const add = () => {
    if (!form.reason.trim()) { toast('Add a task description.', 'err'); return; }
    ws.setFollowups(prev => [...prev, { id: newId(), leadId: '', due: form.due, time: form.time, reason: form.reason.trim(), done: false, cancelled: false }]);
    setOpen(false);
    setForm({ reason: '', due: todayStr, time: '10:00' });
    toast('Task added', 'ok');
  };

  const toggle = (id: string) => ws.setFollowups(prev => prev.map(f => f.id === id ? { ...f, done: !f.done } : f));
  const remove = (id: string) => ws.setFollowups(prev => prev.filter(f => f.id !== id));
  const saveTarget = (v: number) => {
    const n = Math.max(1, Math.min(100, v || 1));
    setTarget(n);
    localStorage.setItem('mds.dailyTarget', String(n));
  };

  const Row = ({ f }: { f: Workspace['followups'][number] }) => {
    const lead = leadById.get(f.leadId);
    return (
      <div className="row gap-8" style={{ padding: '8px 0' }}>
        <button className="btn-icon" style={f.done ? { background: 'var(--ok-bg)', color: 'var(--ok)', borderColor: 'transparent' } : undefined} onClick={() => toggle(f.id)} aria-label="Toggle">
          <Check size={16} />
        </button>
        <button className="grow" style={{ background: 'none', border: 0, textAlign: 'left', padding: 0 }} onClick={() => lead && nav.openLead(lead.id)}>
          <div className={`strong${f.done ? ' muted' : ''}`} style={f.done ? { textDecoration: 'line-through' } : undefined}>{f.reason || 'Follow-up'}</div>
          <div className="small muted row gap-6"><CalendarClock size={12} /> {fmtDate(f.due)} {f.time}{lead ? ` · ${lead.name}` : ''}</div>
        </button>
        <button className="btn-icon plain" onClick={() => remove(f.id)} aria-label="Delete"><Trash2 size={15} /></button>
      </div>
    );
  };

  return (
    <div className="stack">
      <div className="row-between">
        <div>
          <h2>{t('tasks')}</h2>
          <div className="small muted">{active.length} {lang === 'hi' ? 'बाकी टास्क' : 'open tasks'}</div>
        </div>
        <Button sm icon={<Plus size={16} />} onClick={() => setOpen(true)}>Add task</Button>
      </div>

      <Card className="stack-sm">
        <div className="row-between">
          <span className="strong row gap-6"><Target size={16} /> {t('dailyTarget')}</span>
          <span className="strong">{sentToday} / {target}</span>
        </div>
        <Progress value={Math.min(100, Math.round((sentToday / target) * 100))} />
        <div className="row gap-8">
          <input type="range" min={1} max={50} value={target} onChange={e => saveTarget(Number(e.target.value))} style={{ flex: 1, accentColor: 'var(--primary)' }} />
          <Badge tone="primary">{target} msgs/day</Badge>
        </div>
      </Card>

      {groups.overdue.length > 0 && <Group title="Overdue" tone="err" items={groups.overdue} Row={Row} />}
      {groups.today.length > 0 && <Group title="Today" tone="warn" items={groups.today} Row={Row} />}
      {groups.upcoming.length > 0 && <Group title="Upcoming" tone="info" items={groups.upcoming} Row={Row} />}
      {groups.done.length > 0 && <Group title="Completed" tone="ok" items={groups.done} Row={Row} />}

      {active.length === 0 && groups.done.length === 0 && (
        <Card><Empty icon={<ClipboardList size={32} />} title="No tasks yet" text="Add a task or schedule a follow-up from a lead." action={<Button sm icon={<Plus size={15} />} onClick={() => setOpen(true)}>Add task</Button>} /></Card>
      )}

      <Modal open={open} title="New task" onClose={() => setOpen(false)} footer={<><Button variant="secondary" onClick={() => setOpen(false)}>{t('cancel')}</Button><Button onClick={add}>{t('save')}</Button></>}>
        <Field label="Task"><input value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} placeholder="Follow up with…" /></Field>
        <div className="form-grid">
          <Field label="Due date"><input type="date" value={form.due} onChange={e => setForm(f => ({ ...f, due: e.target.value }))} /></Field>
          <Field label="Time"><input type="time" value={form.time} onChange={e => setForm(f => ({ ...f, time: e.target.value }))} /></Field>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={() => setForm(f => ({ ...f, due: isoOffset(1) }))}>Set to tomorrow</button>
      </Modal>
    </div>
  );
}

function Group({ title, tone, items, Row }: { title: string; tone: 'ok' | 'warn' | 'err' | 'info'; items: Workspace['followups']; Row: (p: { f: Workspace['followups'][number] }) => ReactElement }) {
  return (
    <Card className="stack-sm">
      <div className="row-between"><span className="strong">{title}</span><Badge tone={tone}>{items.length}</Badge></div>
      <div>
        {items.map(f => <Row key={f.id} f={f} />)}
      </div>
    </Card>
  );
}
