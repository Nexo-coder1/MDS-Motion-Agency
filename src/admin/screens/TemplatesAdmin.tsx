import { useState } from 'react';
import { Plus, FileText, Pencil, Trash2, Power, PowerOff } from 'lucide-react';
import { Card, Button, Field, Badge, Empty, Modal, ConfirmDialog, useToast } from '../../ui/components';
import { newId, type Tpl } from '../../services/adminStore';
import type { Store } from '../types';

const KINDS: Tpl['kind'][] = ['First contact', 'Follow-up', 'Custom'];
const PLATFORMS = ['Instagram', 'WhatsApp', 'LinkedIn', 'Email', 'Other'];

const empty = { name: '', kind: 'First contact' as Tpl['kind'], platform: 'Instagram', lang: 'EN' as 'EN' | 'HI', body: '', active: true };

export default function TemplatesAdmin({ store }: { store: Store }) {
  const { db, set } = store;
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Tpl | null>(null);
  const [form, setForm] = useState(empty);
  const [del, setDel] = useState<Tpl | null>(null);

  const startNew = () => { setEditing(null); setForm(empty); setOpen(true); };
  const startEdit = (tp: Tpl) => { setEditing(tp); setForm({ name: tp.name, kind: tp.kind, platform: tp.platform, lang: tp.lang, body: tp.body, active: tp.active !== false }); setOpen(true); };

  const save = () => {
    if (!form.name.trim() || !form.body.trim()) { toast('Name and body are required.', 'err'); return; }
    if (editing) {
      set(d => ({ ...d, tpls: d.tpls.map(tp => tp.id === editing.id ? { ...tp, ...form, name: form.name.trim() } : tp) }));
      toast('Template updated', 'ok');
    } else {
      set(d => ({ ...d, tpls: [{ id: newId(), ...form, name: form.name.trim() }, ...d.tpls] }));
      toast('Template created', 'ok');
    }
    setOpen(false);
  };

  const toggle = (tp: Tpl) => {
    const active = tp.active === false;
    set(d => ({ ...d, tpls: d.tpls.map(x => x.id === tp.id ? { ...x, active } : x) }));
    toast(`${tp.name} ${active ? 'activated' : 'deactivated'}`, 'ok');
  };

  const remove = () => {
    if (!del) return;
    set(d => ({ ...d, tpls: d.tpls.filter(tp => tp.id !== del.id) }));
    setDel(null);
    toast('Template deleted', 'ok');
  };

  return (
    <div className="stack">
      <div className="row-between">
        <div>
          <h2>Templates Management</h2>
          <div className="small muted">{db.tpls.length} templates · {db.tpls.filter(t => t.active !== false).length} active</div>
        </div>
        <Button sm icon={<Plus size={16} />} onClick={startNew}>New template</Button>
      </div>

      {db.tpls.length === 0 ? (
        <Card><Empty icon={<FileText size={32} />} title="No templates" text="Create reusable outreach templates for your team." action={<Button sm icon={<Plus size={15} />} onClick={startNew}>Create template</Button>} /></Card>
      ) : (
        <div className="list-cards">
          {db.tpls.map(tp => (
            <Card key={tp.id} className="stack-sm">
              <div className="row-between">
                <div className="row gap-6">
                  <span className="strong ellipsis">{tp.name}</span>
                  <Badge tone={tp.active === false ? 'neutral' : 'ok'}>{tp.active === false ? 'Inactive' : 'Active'}</Badge>
                </div>
                <div className="row gap-4">
                  <button className="btn-icon plain" onClick={() => toggle(tp)} aria-label="Toggle">{tp.active === false ? <Power size={16} /> : <PowerOff size={16} />}</button>
                  <button className="btn-icon plain" onClick={() => startEdit(tp)} aria-label="Edit"><Pencil size={16} /></button>
                  <button className="btn-icon plain" onClick={() => setDel(tp)} aria-label="Delete"><Trash2 size={16} /></button>
                </div>
              </div>
              <div className="row gap-6">
                <Badge tone="primary">{tp.kind}</Badge>
                <Badge tone="neutral">{tp.platform}</Badge>
                <Badge tone="info">{tp.lang}</Badge>
              </div>
              <div className="small muted clamp2">{tp.body}</div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} title={editing ? 'Edit template' : 'New template'} onClose={() => setOpen(false)} footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={save}>Save</Button></>}>
        <Field label="Name"><input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></Field>
        <div className="form-grid">
          <Field label="Type">
            <select value={form.kind} onChange={e => setForm(f => ({ ...f, kind: e.target.value as Tpl['kind'] }))}>
              {KINDS.map(k => <option key={k}>{k}</option>)}
            </select>
          </Field>
          <Field label="Platform">
            <select value={form.platform} onChange={e => setForm(f => ({ ...f, platform: e.target.value }))}>
              {PLATFORMS.map(p => <option key={p}>{p}</option>)}
            </select>
          </Field>
          <Field label="Language">
            <select value={form.lang} onChange={e => setForm(f => ({ ...f, lang: e.target.value as 'EN' | 'HI' }))}>
              <option value="EN">English</option>
              <option value="HI">Hinglish</option>
            </select>
          </Field>
          <Field label="Active">
            <select value={form.active ? 'yes' : 'no'} onChange={e => setForm(f => ({ ...f, active: e.target.value === 'yes' }))}>
              <option value="yes">Active</option>
              <option value="no">Inactive</option>
            </select>
          </Field>
        </div>
        <Field label="Body" hint="Use {name}, {niche}, {handle}."><textarea rows={6} value={form.body} onChange={e => setForm(f => ({ ...f, body: e.target.value }))} /></Field>
      </Modal>

      <ConfirmDialog open={!!del} title="Delete template?" message={`Delete “${del?.name}”?`} confirmLabel="Delete" danger onConfirm={remove} onClose={() => setDel(null)} />
    </div>
  );
}
