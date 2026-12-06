import { useState } from 'react';
import { Plus, Tags, ArrowUp, ArrowDown, Pencil, Trash2, Check } from 'lucide-react';
import { Card, Button, Field, Badge, Empty, Modal, ConfirmDialog, useToast } from '../../ui/components';
import { useAdminCategories } from '../adminConfig';

export default function CategoriesAdmin() {
  const { categories, add, rename, remove, move } = useAdminCategories();
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [del, setDel] = useState<{ id: string; name: string } | null>(null);

  const create = async () => {
    if (!name.trim()) { toast('Enter a category name.', 'err'); return; }
    try { await add(name.trim()); setName(''); toast('Category added', 'ok'); }
    catch (e) { toast((e as Error).message, 'err'); }
  };

  const saveRename = async () => {
    if (!editing || !editing.name.trim()) return;
    try { await rename(editing.id, editing.name.trim()); setEditing(null); toast('Category renamed', 'ok'); }
    catch (e) { toast((e as Error).message, 'err'); }
  };

  const doDelete = async () => {
    if (!del) return;
    try { await remove(del.id); toast('Category deleted', 'ok'); }
    catch (e) { toast((e as Error).message, 'err'); }
    setDel(null);
  };

  return (
    <div className="stack">
      <div>
        <h2>Categories Management</h2>
        <div className="small muted">Organise lead categories across the workspace</div>
      </div>

      <Card className="row gap-8">
        <Field label="New category">
          <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Real estate" onKeyDown={e => e.key === 'Enter' && void create()} />
        </Field>
        <Button sm icon={<Plus size={15} />} onClick={() => void create()}>Add</Button>
      </Card>

      {categories.length === 0 ? (
        <Card><Empty icon={<Tags size={30} />} title="No categories" text="Add categories to classify your leads." /></Card>
      ) : (
        <Card className="stack-sm" style={{ padding: 8 }}>
          {categories.map((c, i) => (
            <div key={c.id} className="row gap-8" style={{ padding: '8px 6px', borderBottom: '1px solid var(--border)' }}>
              <Badge tone="primary">{i + 1}</Badge>
              <span className="grow strong small">{c.name}</span>
              <button className="btn-icon plain" onClick={() => void move(c.id, -1)} disabled={i === 0} aria-label="Move up"><ArrowUp size={15} /></button>
              <button className="btn-icon plain" onClick={() => void move(c.id, 1)} disabled={i === categories.length - 1} aria-label="Move down"><ArrowDown size={15} /></button>
              <button className="btn-icon plain" onClick={() => setEditing({ id: c.id, name: c.name })} aria-label="Rename"><Pencil size={15} /></button>
              <button className="btn-icon plain" onClick={() => setDel({ id: c.id, name: c.name })} aria-label="Delete"><Trash2 size={15} /></button>
            </div>
          ))}
        </Card>
      )}

      <Modal open={!!editing} title="Rename category" onClose={() => setEditing(null)} footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button icon={<Check size={15} />} onClick={() => void saveRename()}>Save</Button></>}>
        <Field label="Name"><input value={editing?.name ?? ''} onChange={e => setEditing(s => s ? { ...s, name: e.target.value } : s)} /></Field>
      </Modal>

      <ConfirmDialog open={!!del} title="Delete category?" message={`Delete “${del?.name}”?`} confirmLabel="Delete" danger onConfirm={() => void doDelete()} onClose={() => setDel(null)} />
    </div>
  );
}
