import { useMemo, useState } from 'react';
import { FileText, Send, Search, ChevronRight } from 'lucide-react';
import { Card, Button, Badge, Empty, useToast } from '../../ui/components';
import { useLang } from '../../lib/i18n';
import { fillTemplate, initials, waLink, isoOffset } from '../../lib/format';
import { newId } from '../../services/adminStore';
import type { Lead, Template } from '../../services/userWorkspace';
import type { Workspace } from '../types';

export default function TemplatePicker({ ws }: { ws: Workspace }) {
  const { t } = useLang();
  const { toast } = useToast();
  const [selected, setSelected] = useState<Template | null>(null);
  const [q, setQ] = useState('');

  const leads = useMemo(() => {
    const term = q.trim().toLowerCase();
    return ws.leads.filter(l => !l.deleted && (!term || l.name.toLowerCase().includes(term) || l.handle.toLowerCase().includes(term))).slice(0, 30);
  }, [ws.leads, q]);

  const send = (lead: Lead) => {
    if (!selected) return;
    const text = fillTemplate(selected.body, lead);
    if (!lead.phone) { toast('Add a phone number to message this lead.', 'err'); return; }
    window.open(waLink(lead.phone, text), '_blank', 'noopener');
    ws.setLeads(prev => prev.map(l => l.id === lead.id ? { ...l, status: 'Message Sent', claimedAt: Date.now() } : l));
    ws.markSent(lead.id, lead.name);
    ws.setFollowups(prev => [...prev, { id: newId(), leadId: lead.id, due: isoOffset(1), time: '10:00', reason: 'Follow up after message', done: false, cancelled: false }]);
    toast(`Message sent to ${lead.name}`, 'ok');
  };

  return (
    <div className="stack">
      <div>
        <h2>Template Picker</h2>
        <div className="small muted">Pick a template, then choose a lead to message</div>
      </div>

      {!selected ? (
        ws.templates.length === 0 ? (
          <Card><Empty icon={<FileText size={30} />} title="No templates" text="Create a template first in the Templates tab." /></Card>
        ) : (
          <div className="list-cards">
            {ws.templates.map(tp => (
              <Card key={tp.id} className="card-hover" onClick={() => setSelected(tp)}>
                <div className="row-between">
                  <span className="strong ellipsis">{tp.name}</span>
                  <Badge tone="primary">{tp.kind}</Badge>
                </div>
                <div className="small muted clamp2 mt-4">{tp.body}</div>
                <div className="row-end mt-8"><ChevronRight size={17} className="muted" /></div>
              </Card>
            ))}
          </div>
        )
      ) : (
        <div className="stack">
          <Card className="stack-sm">
            <div className="row-between">
              <span className="strong">{selected.name}</span>
              <button className="btn btn-ghost btn-sm" onClick={() => setSelected(null)}>Change</button>
            </div>
            <div className="bubble out">{selected.body}</div>
          </Card>

          <div className="input-group">
            <Search size={17} />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder={t('search')} />
          </div>

          <div className="stack-sm">
            {leads.map(lead => (
              <Card key={lead.id} className="row gap-8">
                <div className="lead-avatar">{initials(lead.name)}</div>
                <div className="grow">
                  <div className="strong small ellipsis">{lead.name}</div>
                  <div className="tiny muted">{lead.phone || 'no phone'} · {lead.platform}</div>
                </div>
                <Button sm icon={<Send size={14} />} onClick={() => send(lead)} disabled={!lead.phone}>Send</Button>
              </Card>
            ))}
            {leads.length === 0 && <Empty icon={<Search size={28} />} title="No matching leads" />}
          </div>
        </div>
      )}
    </div>
  );
}
