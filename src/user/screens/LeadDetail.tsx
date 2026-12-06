import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft, MessageCircle, Phone, Trash2, Save, CalendarClock, Check, Pencil, MessageSquarePlus,
  Camera, Briefcase, Mail, Globe, Clock,
} from 'lucide-react';
import { Card, Button, Field, Badge, Empty, useToast, ConfirmDialog } from '../../ui/components';
import { useLang } from '../../lib/i18n';
import { fmtDate, initials, validatePhone, waLink, isoOffset } from '../../lib/format';
import { newId } from '../../services/adminStore';
import type { Platform, Priority, Status } from '../../services/userWorkspace';
import type { Workspace } from '../types';
import { MessageSheet, StatusBadge } from './MessageSheet';

const STATUSES: Status[] = ['New', 'Claimed', 'Researching', 'Message Sent', 'Follow-up', 'Replied', 'Interested', 'Call Booked', 'Negotiation', 'Won', 'Lost'];
const PRIORITIES: Priority[] = ['High', 'Medium', 'Low'];
const REPLY_CATS = ['Interested', 'Not interested', 'Pricing enquiry', 'Meeting request', 'General'] as const;

const PLATFORM_ICON: Record<Platform, typeof Globe> = { Instagram: Camera, WhatsApp: MessageCircle, LinkedIn: Briefcase, Email: Mail, Other: Globe };

const REPLY_STATUS: Record<string, Status> = {
  Interested: 'Interested',
  'Not interested': 'Lost',
  'Pricing enquiry': 'Negotiation',
  'Meeting request': 'Call Booked',
};

export default function LeadDetail({ ws, leadId, onBack }: { ws: Workspace; leadId: string; onBack: () => void }) {
  const { t, lang } = useLang();
  const { toast } = useToast();
  const lead = ws.leads.find(l => l.id === leadId);
  const [msgOpen, setMsgOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [replyCat, setReplyCat] = useState<typeof REPLY_CATS[number]>('Interested');
  const [replyText, setReplyText] = useState('');

  const [form, setForm] = useState({ name: '', handle: '', phone: '', niche: '', notes: '', priority: 'Medium' as Priority, status: 'New' as Status, platform: 'Instagram' as Platform });
  const [phoneErr, setPhoneErr] = useState('');

  useEffect(() => {
    if (lead) setForm({ name: lead.name, handle: lead.handle, phone: lead.phone, niche: lead.niche, notes: lead.notes, priority: lead.priority, status: lead.status, platform: lead.platform });
  }, [lead?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const replies = useMemo(() => ws.replies.filter(r => r.leadId === leadId), [ws.replies, leadId]);
  const followups = useMemo(() => ws.followups.filter(f => f.leadId === leadId && !f.cancelled), [ws.followups, leadId]);
  const activity = useMemo(() => ws.activity.filter(a => a.leadId === leadId), [ws.activity, leadId]);

  if (!lead) {
    return (
      <Card>
        <Empty icon={<Globe size={30} />} title="Lead not found" text="This lead may have been deleted." action={<Button sm onClick={onBack}>Back to leads</Button>} />
      </Card>
    );
  }

  const PlatformIcon = PLATFORM_ICON[lead.platform] ?? Globe;

  const save = () => {
    setPhoneErr('');
    const check = validatePhone(form.phone);
    if (!check.valid) { setPhoneErr(check.message ?? 'Invalid phone'); return; }
    ws.setLeads(prev => prev.map(l => l.id === leadId ? {
      ...l, name: form.name.trim() || l.name, handle: form.handle.trim(), phone: check.e164 ?? form.phone.trim(),
      niche: form.niche.trim(), notes: form.notes, priority: form.priority, status: form.status, platform: form.platform,
    } : l));
    ws.log('Lead', `Updated lead ${form.name}`);
    setEditing(false);
    toast('Lead updated', 'ok');
  };

  const changeStatus = (status: Status) => {
    ws.setLeads(prev => prev.map(l => l.id === leadId ? { ...l, status } : l));
    ws.log('Lead', `${lead.name} marked ${status}`);
    toast(`Status set to ${status}`, 'ok');
  };

  const addReply = () => {
    if (!replyText.trim()) return;
    ws.setReplies(prev => [{ id: newId(), leadId, category: replyCat, text: replyText.trim(), at: 'Just now' }, ...prev]);
    const nextStatus = REPLY_STATUS[replyCat];
    if (nextStatus) ws.setLeads(prev => prev.map(l => l.id === leadId ? { ...l, status: nextStatus } : l));
    ws.log('Message', `Reply from ${lead.name}: ${replyCat}`);
    setReplyText('');
    toast('Reply logged', 'ok');
  };

  const scheduleFollowUp = () => {
    ws.setFollowups(prev => [...prev, { id: newId(), leadId, due: isoOffset(1), time: '10:00', reason: 'Manual follow-up', done: false, cancelled: false }]);
    toast('Follow-up scheduled for tomorrow', 'ok');
  };

  const toggleFollowUp = (id: string) => {
    ws.setFollowups(prev => prev.map(f => f.id === id ? { ...f, done: !f.done } : f));
  };

  const remove = () => {
    ws.setLeads(prev => prev.filter(l => l.id !== leadId));
    toast('Lead deleted', 'ok');
    onBack();
  };

  return (
    <div className="stack">
      <div className="row gap-8">
        <button className="btn-icon" onClick={onBack} aria-label="Back"><ArrowLeft size={19} /></button>
        <div className="grow">
          <h2 className="ellipsis">{lead.name}</h2>
          <div className="small muted row gap-6"><PlatformIcon size={13} /> {lead.platform} · {lead.niche || 'No category'}</div>
        </div>
        <button className="btn-icon" onClick={() => setEditing(e => !e)} aria-label="Edit">{editing ? <Check size={18} /> : <Pencil size={18} />}</button>
        <button className="btn-icon" onClick={() => setConfirmDel(true)} aria-label="Delete"><Trash2 size={18} /></button>
      </div>

      <Card className="stack">
        <div className="row-between">
          <div className="row gap-12">
            <div className="lead-avatar" style={{ width: 52, height: 52, fontSize: '1.1rem' }}>{initials(lead.name)}</div>
            <div>
              <StatusBadge status={lead.status} />
              <div className="small muted mt-4">{lead.handle || '—'}</div>
            </div>
          </div>
          <div className="row gap-6">
            <Button sm variant="soft" icon={<MessageCircle size={15} />} onClick={() => setMsgOpen(true)}>{t('message')}</Button>
            {lead.phone && <a className="btn-icon" href={`tel:${lead.phone}`} aria-label="Call"><Phone size={17} /></a>}
          </div>
        </div>

        {editing ? (
          <div className="stack-sm">
            <div className="form-grid">
              <Field label={t('name')}><input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></Field>
              <Field label={t('platform')}>
                <select value={form.platform} onChange={e => setForm(f => ({ ...f, platform: e.target.value as Platform }))}>
                  {(['Instagram', 'WhatsApp', 'LinkedIn', 'Email', 'Other'] as Platform[]).map(p => <option key={p}>{p}</option>)}
                </select>
              </Field>
              <Field label={t('handle')}><input value={form.handle} onChange={e => setForm(f => ({ ...f, handle: e.target.value }))} /></Field>
              <Field label={t('phone')} error={phoneErr}><input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} inputMode="tel" /></Field>
              <Field label={t('category')}><input value={form.niche} onChange={e => setForm(f => ({ ...f, niche: e.target.value }))} /></Field>
              <Field label={t('priority')}>
                <select value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value as Priority }))}>
                  {PRIORITIES.map(p => <option key={p}>{p}</option>)}
                </select>
              </Field>
            </div>
            <Field label={t('notes')}><textarea rows={3} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></Field>
            <div className="row-end">
              <Button variant="secondary" sm onClick={() => setEditing(false)}>{t('cancel')}</Button>
              <Button sm icon={<Save size={15} />} onClick={save}>{t('save')}</Button>
            </div>
          </div>
        ) : (
          <>
            <div className="kv"><span className="k">{t('phone')}</span><span>{lead.phone || '—'}</span></div>
            <div className="kv"><span className="k">{t('category')}</span><span>{lead.niche || '—'}</span></div>
            <div className="kv"><span className="k">{t('priority')}</span><span>{lead.priority}</span></div>
            <div className="kv"><span className="k">{lang === 'hi' ? 'सोर्स' : 'Source'}</span><span>{lead.source || '—'}</span></div>
            {lead.notes && <div className="bubble">{lead.notes}</div>}
          </>
        )}
      </Card>

      <Card className="stack-sm">
        <div className="row-between">
          <span className="strong">{t('status')}</span>
          <span className="small muted">Pipeline</span>
        </div>
        <div className="row gap-6 wrap">
          {STATUSES.map(s => (
            <button key={s} className={`chip${lead.status === s ? ' on' : ''}`} onClick={() => changeStatus(s)}>{s}</button>
          ))}
        </div>
      </Card>

      <Card className="stack-sm">
        <div className="row-between">
          <span className="strong row gap-6"><MessageSquarePlus size={16} /> Log a reply</span>
        </div>
        <div className="row gap-6 wrap">
          {REPLY_CATS.map(c => (
            <button key={c} className={`chip${replyCat === c ? ' on' : ''}`} onClick={() => setReplyCat(c)}>{c}</button>
          ))}
        </div>
        <textarea className="input" rows={2} value={replyText} onChange={e => setReplyText(e.target.value)} placeholder="Paste or type what the lead replied…" />
        <div className="row-end">
          <Button sm variant="secondary" onClick={scheduleFollowUp} icon={<CalendarClock size={15} />}>Schedule follow-up</Button>
          <Button sm onClick={addReply} disabled={!replyText.trim()}>Save reply</Button>
        </div>
      </Card>

      {followups.length > 0 && (
        <Card className="stack-sm">
          <span className="strong row gap-6"><CalendarClock size={16} /> Follow-ups</span>
          {followups.map(f => (
            <div key={f.id} className="row gap-8">
              <button className={`btn-icon${f.done ? ' active' : ''}`} style={f.done ? { background: 'var(--ok-bg)', color: 'var(--ok)', borderColor: 'transparent' } : undefined} onClick={() => toggleFollowUp(f.id)} aria-label="Toggle done">
                <Check size={16} />
              </button>
              <div className="grow">
                <div className={`strong${f.done ? ' muted' : ''}`} style={f.done ? { textDecoration: 'line-through' } : undefined}>{f.reason || 'Follow-up'}</div>
                <div className="small muted row gap-6"><Clock size={12} /> {fmtDate(f.due)} {f.time}</div>
              </div>
              <Badge tone={f.done ? 'ok' : f.due < new Date().toISOString().slice(0, 10) ? 'err' : 'warn'}>{f.done ? 'Done' : 'Pending'}</Badge>
            </div>
          ))}
        </Card>
      )}

      {replies.length > 0 && (
        <Card className="stack-sm">
          <span className="strong">Replies</span>
          {replies.map(r => (
            <div key={r.id} className="stack-sm">
              <div className="row-between">
                <Badge tone="info">{r.category}</Badge>
                <span className="tiny faint">{r.at}</span>
              </div>
              <div className="bubble">{r.text}</div>
            </div>
          ))}
        </Card>
      )}

      {activity.length > 0 && (
        <Card className="stack-sm">
          <span className="strong">{t('activity')}</span>
          {activity.slice(0, 8).map(a => (
            <div key={a.id} className="row gap-8">
              <div className="timeline-dot" style={{ marginTop: 2 }} />
              <div className="grow small">{a.text}</div>
              <span className="tiny faint">{a.at}</span>
            </div>
          ))}
        </Card>
      )}

      {lead.phone && (
        <Button variant="secondary" block icon={<MessageCircle size={17} />} onClick={() => window.open(waLink(lead.phone, `Hi ${lead.name}, `), '_blank', 'noopener')}>
          Open WhatsApp chat
        </Button>
      )}

      <MessageSheet open={msgOpen} onClose={() => setMsgOpen(false)} ws={ws} lead={lead} />
      <ConfirmDialog
        open={confirmDel}
        title="Delete lead?"
        message={`This will permanently delete ${lead.name} and its replies and follow-ups. This cannot be undone.`}
        confirmLabel="Delete"
        danger
        onConfirm={remove}
        onClose={() => setConfirmDel(false)}
      />
    </div>
  );
}
