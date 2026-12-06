import { useState } from 'react';
import { Plus, UserPlus, Phone, Save } from 'lucide-react';
import { Card, Button, Field, useToast } from '../../ui/components';
import { useLang } from '../../lib/i18n';
import { validatePhone } from '../../lib/format';
import { newId } from '../../services/adminStore';
import { OWNER_LABEL, type Lead, type Platform, type Priority, type Status } from '../../services/userWorkspace';
import { useCategories } from '../../lib/appConfig';
import type { Workspace, Nav } from '../types';

const PLATFORMS: Platform[] = ['Instagram', 'WhatsApp', 'LinkedIn', 'Email', 'Other'];
const PRIORITIES: Priority[] = ['High', 'Medium', 'Low'];
const STATUSES: Status[] = ['New', 'Claimed', 'Researching', 'Message Sent', 'Follow-up', 'Replied', 'Interested', 'Call Booked', 'Negotiation', 'Won', 'Lost'];

export default function AddLead({ ws, nav }: { ws: Workspace; nav: Nav }) {
  const { t } = useLang();
  const { toast } = useToast();
  const categories = useCategories();
  const [form, setForm] = useState({
    name: '', platform: 'Instagram' as Platform, handle: '', phone: '', niche: '',
    priority: 'Medium' as Priority, status: 'New' as Status, source: 'Manual entry', notes: '',
  });
  const [phoneErr, setPhoneErr] = useState('');
  const [nameErr, setNameErr] = useState('');

  const set = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }));

  const submit = () => {
    setNameErr('');
    setPhoneErr('');
    if (!form.name.trim()) { setNameErr('Name is required.'); return; }
    const check = validatePhone(form.phone);
    if (!check.valid) { setPhoneErr(check.message ?? 'Invalid phone'); return; }

    const lead: Lead = {
      id: newId(),
      name: form.name.trim(),
      platform: form.platform,
      handle: form.handle.trim(),
      phone: check.e164 ?? form.phone.trim(),
      source: form.source,
      status: form.status,
      priority: form.priority,
      owner: OWNER_LABEL,
      claimedAt: Date.now(),
      archived: false,
      deleted: false,
      score: 50,
      niche: form.niche.trim(),
      notes: form.notes.trim(),
      custom: {},
      activity: [`Lead created via ${form.source}`],
    };
    ws.addLeads([lead]);
    ws.log('Lead', `Added lead ${lead.name}`);
    toast(`${lead.name} added`, 'ok');
    nav.go('leads');
  };

  return (
    <div className="stack">
      <div>
        <h2>{t('addLead')}</h2>
        <div className="small muted">Add a new lead to your pipeline</div>
      </div>

      <Card className="stack">
        <div className="form-grid">
          <Field label={t('name')} error={nameErr}>
            <input value={form.name} onChange={e => set('name', e.target.value)} placeholder="Client or business name" />
          </Field>
          <Field label={t('platform')}>
            <select value={form.platform} onChange={e => set('platform', e.target.value)}>
              {PLATFORMS.map(p => <option key={p}>{p}</option>)}
            </select>
          </Field>
          <Field label={t('handle')}>
            <input value={form.handle} onChange={e => set('handle', e.target.value)} placeholder="@username or profile URL" />
          </Field>
          <Field label={t('phone')} hint="Include country code for international numbers" error={phoneErr}>
            <input value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+91 98765 43210" inputMode="tel" />
          </Field>
          <Field label={t('category')}>
            <input value={form.niche} onChange={e => set('niche', e.target.value)} placeholder="e.g. Real estate, Fitness" list="cat-list" />
            <datalist id="cat-list">
              {categories.map(c => <option key={c.id} value={c.name} />)}
            </datalist>
          </Field>
          <Field label={t('priority')}>
            <select value={form.priority} onChange={e => set('priority', e.target.value)}>
              {PRIORITIES.map(p => <option key={p}>{p}</option>)}
            </select>
          </Field>
          <Field label={t('status')}>
            <select value={form.status} onChange={e => set('status', e.target.value)}>
              {STATUSES.map(s => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Source">
            <input value={form.source} onChange={e => set('source', e.target.value)} placeholder="Manual entry, Instagram, referral…" />
          </Field>
        </div>
        <Field label={t('notes')}>
          <textarea value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Research notes, context, budget…" rows={4} />
        </Field>
        <div className="row-end">
          <Button variant="secondary" onClick={() => nav.go('leads')}>{t('cancel')}</Button>
          <Button icon={<Save size={17} />} onClick={submit}>{t('save')}</Button>
        </div>
      </Card>

      <Card className="stack-sm">
        <div className="row gap-8"><UserPlus size={18} /> <span className="strong">Tip</span></div>
        <p className="small muted">After adding a lead, use the WhatsApp action on the lead card to send your first message. A 24-hour follow-up is scheduled automatically when you mark a message as sent.</p>
        <div className="row gap-6 wrap">
          <Button sm variant="secondary" icon={<Plus size={15} />} onClick={() => nav.go('import')}>Import from CSV</Button>
          <Button sm variant="secondary" icon={<Phone size={15} />} onClick={() => nav.go('bulk')}>Bulk numbers</Button>
        </div>
      </Card>
    </div>
  );
}
