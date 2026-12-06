import { useMemo, useState } from 'react';
import { Plus, FileText, Pencil, Trash2, MessageCircle, Camera, Briefcase, Mail, Globe } from 'lucide-react';
import { Card, Button, Field, Empty, Modal, ConfirmDialog, useToast } from '../../ui/components';
import { useLang } from '../../lib/i18n';
import { newId } from '../../services/adminStore';
import type { Platform, Template } from '../../services/userWorkspace';
import type { Workspace } from '../types';

const PLATFORMS: Platform[] = ['Instagram', 'WhatsApp', 'LinkedIn', 'Email', 'Other'];
const KINDS: Template['kind'][] = ['first', 'follow', 'custom'];

const empty = { name: '', kind: 'first' as Template['kind'], platform: 'Instagram' as Platform, lang: 'en' as 'en' | 'hi', body: '' };

export default function Templates({ ws }: { ws: Workspace }) {
  const { t } = useLang();
  const { toast } = useToast();
  const [filter, setFilter] = useState<'all' | Template['kind']>('all');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Template | null>(null);
  const [form, setForm] = useState(empty);
  const [del, setDel] = useState<Template | null>(null);

  const templates = useMemo(
    () => ws.templates.filter(tp => filter === 'all' || tp.kind === filter),
    [ws.templates, filter],
  );

  const startNew = () => { setEditing(null); setForm(empty); setOpen(true); };
  const startEdit = (tp: Template) => { setEditing(tp); setForm({ name: tp.name, kind: tp.kind, platform: tp.platform, lang: tp.lang, body: tp.body }); setOpen(true); };

  const save = () => {
    if (!form.name.trim() || !form.body.trim()) { toast('Name and message body are required.', 'err'); return; }
    if (editing) {
      ws.setTemplates(prev => prev.map(tp => tp.id === editing.id ? { ...tp, ...form, name: form.name.trim() } : tp));
      toast('Template updated', 'ok');
    } else {
      ws.setTemplates(prev => [{ id: newId(), ...form, name: form.name.trim() }, ...prev]);
      toast('Template created', 'ok');
    }
    setOpen(false);
  };

  const remove = () => {
    if (!del) return;
    ws.setTemplates(prev => prev.filter(tp => tp.id !== del.id));
    setDel(null);
    toast('Template deleted', 'ok');
  };

  return (
    <div className="stack">
      <div className="row-between">
        <div>
          <h2>{t('templates')}</h2>
          <div className="small muted">{ws.templates.length} message templates</div>
        </div>
        <Button sm icon={<Plus size={16} />} onClick={startNew}>New</Button>
      </div>

      <div className="seg" style={{ alignSelf: 'flex-start' }}>
        {(['all', 'first', 'follow', 'custom'] as const).map(k => (
          <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>
            {k === 'all' ? t('all') : k === 'first' ? 'First contact' : k === 'follow' ? 'Follow-up' : 'Custom'}
          </button>
        ))}
      </div>

      {templates.length === 0 ? (
        <Card>
          <Empty icon={<FileText size={32} />} title="No templates yet" text="Create reusable messages with {name} and {niche} placeholders." action={<Button sm icon={<Plus size={15} />} onClick={startNew}>Create template</Button>} />
        </Card>
      ) : (
        <div className="list-cards">
          {templates.map(tp => (
            <Card key={tp.id} className="stack-sm">
              <div className="row-between">
                <div className="row gap-8">
                  <div className="lead-avatar" style={{ width: 34, height: 34 }}><PlatformIcon platform={tp.platform} /></div>
                  <div>
                    <div className="strong ellipsis">{tp.name}</div>
                    <div className="tiny muted">{tp.kind === 'first' ? 'First contact' : tp.kind === 'follow' ? 'Follow-up' : 'Custom'} · {tp.lang === 'en' ? 'EN' : 'HI'}</div>
                  </div>
                </div>
                <div className="row gap-4">
                  <button className="btn-icon plain" onClick={() => startEdit(tp)} aria-label="Edit"><Pencil size={16} /></button>
                  <button className="btn-icon plain" onClick={() => setDel(tp)} aria-label="Delete"><Trash2 size={16} /></button>
                </div>
              </div>
              <div className="bubble clamp2">{tp.body}</div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={open}
        title={editing ? 'Edit template' : 'New template'}
        onClose={() => setOpen(false)}
        footer={<><Button variant="secondary" onClick={() => setOpen(false)}>{t('cancel')}</Button><Button onClick={save}>{t('save')}</Button></>}
      >
        <Field label="Template name"><input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="First outreach — Real estate" /></Field>
        <div className="form-grid">
          <Field label="Type">
            <select value={form.kind} onChange={e => setForm(f => ({ ...f, kind: e.target.value as Template['kind'] }))}>
              {KINDS.map(k => <option key={k} value={k}>{k === 'first' ? 'First contact' : k === 'follow' ? 'Follow-up' : 'Custom'}</option>)}
            </select>
          </Field>
          <Field label={t('platform')}>
            <select value={form.platform} onChange={e => setForm(f => ({ ...f, platform: e.target.value as Platform }))}>
              {PLATFORMS.map(p => <option key={p}>{p}</option>)}
            </select>
          </Field>
          <Field label={t('language')}>
            <select value={form.lang} onChange={e => setForm(f => ({ ...f, lang: e.target.value as 'en' | 'hi' }))}>
              <option value="en">English</option>
              <option value="hi">Hinglish</option>
            </select>
          </Field>
        </div>
        <Field label="Message body" hint="Use {name}, {niche} and {handle} placeholders.">
          <textarea rows={6} value={form.body} onChange={e => setForm(f => ({ ...f, body: e.target.value }))} placeholder={'Hi {name}, I came across your {niche} work…'} />
        </Field>
        {form.body && <div className="bubble out">{form.body}</div>}
      </Modal>

      <ConfirmDialog open={!!del} title="Delete template?" message={`Delete “${del?.name}”?`} confirmLabel="Delete" danger onConfirm={remove} onClose={() => setDel(null)} />
    </div>
  );
}

function PlatformIcon({ platform }: { platform: Platform }) {
  const Icon = platform === 'Instagram' ? Camera : platform === 'LinkedIn' ? Briefcase : platform === 'Email' ? Mail : platform === 'WhatsApp' ? MessageCircle : Globe;
  return <Icon size={16} />;
}

export { PlatformIcon };
