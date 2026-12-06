import { useMemo, useState } from 'react';
import { MessageCircle, Send, Phone, Check, FileText } from 'lucide-react';
import { Sheet, Button, Badge, Empty } from '../../ui/components';
import { useToast } from '../../ui/components';
import { useLang } from '../../lib/i18n';
import { fillTemplate, waLink, isoOffset } from '../../lib/format';
import { newId } from '../../services/adminStore';
import type { Lead, Template } from '../../services/userWorkspace';
import type { Workspace } from '../types';

export function MessageSheet({ open, onClose, ws, lead }: { open: boolean; onClose: () => void; ws: Workspace; lead: Lead | null }) {
  const { toast } = useToast();
  const { lang } = useLang();
  const [templateId, setTemplateId] = useState<string>('');
  const [custom, setCustom] = useState('');
  const [step, setStep] = useState<'pick' | 'preview'>('pick');

  const templates = useMemo(() => {
    if (!lead) return [];
    const matches = ws.templates.filter(t => t.platform === lead.platform || t.platform === 'Other');
    return (matches.length ? matches : ws.templates).filter(t => t.lang === lang);
  }, [ws.templates, lead, lang]);

  const chosen: Template | undefined = templates.find(t => t.id === templateId);
  const body = custom || (chosen ? fillTemplate(chosen.body, lead ?? { name: '', niche: '', handle: '' }) : '');
  const phone = lead?.phone ?? '';

  const reset = () => { setStep('pick'); setTemplateId(''); setCustom(''); };

  const send = () => {
    if (!lead) return;
    if (!phone) { toast('Add a phone number to message this lead on WhatsApp.', 'err'); return; }
    window.open(waLink(phone, body), '_blank', 'noopener');
    const now = Date.now();
    ws.setLeads(prev => prev.map(l => l.id === lead.id ? { ...l, status: 'Message Sent', claimedAt: now } : l));
    ws.markSent(lead.id, lead.name);
    ws.setFollowups(prev => [
      ...prev,
      { id: newId(), leadId: lead.id, due: isoOffset(1), time: '10:00', reason: 'Follow up after message', done: false, cancelled: false },
    ]);
    toast(`Message sent to ${lead.name}. Follow-up scheduled for tomorrow.`, 'ok');
    reset();
    onClose();
  };

  if (!lead) return null;

  return (
    <Sheet open={open} title={`Message ${lead.name}`} onClose={() => { reset(); onClose(); }}>
      {step === 'pick' ? (
        <div className="stack">
          <div className="notice info">
            <div className="row gap-8"><Phone size={15} /> {phone || 'No phone number saved'}</div>
          </div>
          <div>
            <div className="field-label" style={{ marginBottom: 8 }}>Choose a template</div>
            {templates.length === 0 ? (
              <Empty icon={<FileText size={28} />} title="No templates" text="Create a template in the Templates tab." />
            ) : (
              <div className="stack-sm">
                {templates.map(t => (
                  <button
                    key={t.id}
                    className="list-row"
                    style={{ border: '1px solid var(--border)', background: templateId === t.id ? 'var(--pink)' : 'transparent' }}
                    onClick={() => { setTemplateId(t.id); setCustom(''); }}
                  >
                    <div className="icon-wrap"><MessageCircle size={17} /></div>
                    <div className="grow">
                      <div className="strong">{t.name}</div>
                      <div className="small muted clamp2">{t.body.slice(0, 90)}</div>
                    </div>
                    {templateId === t.id && <Check size={18} style={{ color: 'var(--primary)' }} />}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div>
            <div className="field-label" style={{ marginBottom: 6 }}>Or write a custom message</div>
            <textarea className="input" rows={3} value={custom} onChange={e => { setCustom(e.target.value); setTemplateId(''); }} placeholder="Type your message…" />
          </div>
          <Button block icon={<Send size={17} />} disabled={!body.trim()} onClick={() => setStep('preview')}>Preview</Button>
        </div>
      ) : (
        <div className="stack">
          <div className="field-label">Preview</div>
          <div className="bubble out">{body}</div>
          <div className="row-between small muted">
            <span>{lead.name}</span>
            <span>{phone}</span>
          </div>
          <div className="row gap-8">
            <Button variant="secondary" block onClick={() => setStep('pick')}>Back</Button>
            <Button block icon={<MessageCircle size={17} />} onClick={send}>Send on WhatsApp</Button>
          </div>
          <p className="tiny faint center">This opens WhatsApp with the message pre-filled. After sending, the lead is marked “Message Sent” and a 24-hour follow-up is scheduled.</p>
        </div>
      )}
    </Sheet>
  );
}

export function statusTone(status: string): 'ok' | 'warn' | 'err' | 'info' | 'primary' | 'neutral' {
  switch (status) {
    case 'Interested': case 'Won': case 'Call Booked': return 'ok';
    case 'Replied': case 'Negotiation': return 'info';
    case 'Follow-up': case 'Message Sent': return 'warn';
    case 'Lost': return 'err';
    case 'New': case 'Claimed': return 'primary';
    default: return 'neutral';
  }
}

export function StatusBadge({ status }: { status: string }) {
  return <Badge tone={statusTone(status)}>{status}</Badge>;
}
