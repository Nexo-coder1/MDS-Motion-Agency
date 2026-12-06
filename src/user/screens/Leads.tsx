import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Search, Plus, SlidersHorizontal, MessageCircle, Phone, Camera, Briefcase, Mail, Globe,
  Users, ChevronRight, X,
} from 'lucide-react';
import { Card, Button, Badge, Empty, useToast, staggerItem } from '../../ui/components';
import { useLang } from '../../lib/i18n';
import { initials, waLink } from '../../lib/format';
import type { Lead, Platform, Status } from '../../services/userWorkspace';
import type { Workspace, Nav } from '../types';
import { MessageSheet, StatusBadge } from './MessageSheet';

const PLATFORM_ICON: Record<Platform, typeof Globe> = {
  Instagram: Camera, WhatsApp: MessageCircle, LinkedIn: Briefcase, Email: Mail, Other: Globe,
};

const STATUSES: (Status | 'All')[] = ['All', 'New', 'Message Sent', 'Follow-up', 'Replied', 'Interested', 'Call Booked', 'Negotiation', 'Won', 'Lost'];

export default function Leads({ ws, nav }: { ws: Workspace; nav: Nav }) {
  const { t, lang } = useLang();
  const { toast } = useToast();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<Status | 'All'>('All');
  const [platform, setPlatform] = useState<Platform | 'All'>('All');
  const [showFilters, setShowFilters] = useState(false);
  const [msgLead, setMsgLead] = useState<Lead | null>(null);

  const leads = useMemo(() => {
    const term = q.trim().toLowerCase();
    return ws.leads
      .filter(l => !l.deleted && !l.archived)
      .filter(l => status === 'All' || l.status === status)
      .filter(l => platform === 'All' || l.platform === platform)
      .filter(l => !term || [l.name, l.handle, l.phone, l.niche].some(v => v.toLowerCase().includes(term)))
      .sort((a, b) => (b.claimedAt ?? 0) - (a.claimedAt ?? 0));
  }, [ws.leads, q, status, platform]);

  const quickWhatsApp = (lead: Lead) => {
    if (!lead.phone) { toast('No phone number saved for this lead.', 'err'); return; }
    const text = `Hi ${lead.name}, this is MDS Motion Agency. We help brands grow with premium video content. Would you be open to a quick chat?`;
    window.open(waLink(lead.phone, text), '_blank', 'noopener');
    ws.setLeads(prev => prev.map(l => l.id === lead.id ? { ...l, status: 'Message Sent', claimedAt: Date.now() } : l));
    ws.markSent(lead.id, lead.name);
    toast(`Opening WhatsApp for ${lead.name}`, 'ok');
  };

  return (
    <div className="stack">
      <div className="row-between">
        <div>
          <h2>{t('leads')}</h2>
          <div className="small muted">{leads.length} {lang === 'hi' ? 'लीड्स' : 'leads'}</div>
        </div>
        <Button sm icon={<Plus size={16} />} onClick={() => nav.go('add')}>{t('addLead')}</Button>
      </div>

      <div className="row gap-8">
        <div className="input-group grow">
          <Search size={17} />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder={t('search')} />
          {q && <button className="btn-icon plain" style={{ width: 24, height: 24 }} onClick={() => setQ('')} aria-label="Clear"><X size={15} /></button>}
        </div>
        <button className={`btn-icon${showFilters ? ' active' : ''}`} style={showFilters ? { background: 'var(--pink)', borderColor: 'var(--pink)' } : undefined} onClick={() => setShowFilters(s => !s)} aria-label={t('filters')}>
          <SlidersHorizontal size={18} />
        </button>
      </div>

      {showFilters && (
        <Card className="stack-sm">
          <div>
            <div className="field-label" style={{ marginBottom: 6 }}>{t('platform')}</div>
            <div className="row gap-6 wrap">
              {(['All', 'Instagram', 'WhatsApp', 'LinkedIn', 'Email', 'Other'] as const).map(p => (
                <button key={p} className={`chip${platform === p ? ' on' : ''}`} onClick={() => setPlatform(p)}>{p}</button>
              ))}
            </div>
          </div>
        </Card>
      )}

      <div className="seg" style={{ alignSelf: 'flex-start' }}>
        {STATUSES.map(s => (
          <button key={s} className={status === s ? 'on' : ''} onClick={() => setStatus(s)}>{s === 'All' ? t('all') : s}</button>
        ))}
      </div>

      {leads.length === 0 ? (
        <Card>
          <Empty
            icon={<Users size={32} />}
            title={t('noLeads')}
            text={lang === 'hi' ? 'पहली लीड जोड़कर शुरुआत करें।' : 'Add your first lead to get started.'}
            action={<Button sm icon={<Plus size={15} />} onClick={() => nav.go('add')}>{t('addLead')}</Button>}
          />
        </Card>
      ) : (
        <div className="list-cards">
          {leads.map(lead => (
            <motion.div key={lead.id} variants={staggerItem} initial="hidden" animate="show">
              <Card className="lead-card">
                <div className="lead-top" onClick={() => nav.openLead(lead.id)} style={{ cursor: 'pointer' }}>
                  <div className="lead-avatar">{initials(lead.name)}</div>
                  <div className="grow">
                    <div className="row gap-8">
                      <span className="lead-name ellipsis">{lead.name}</span>
                      <PlatformIcon platform={lead.platform} />
                    </div>
                    <div className="lead-meta">
                      <span>{lead.handle || lead.phone || 'No contact'}</span>
                      {lead.niche && <><span>·</span><span>{lead.niche}</span></>}
                    </div>
                    <div className="row gap-6 mt-8">
                      <StatusBadge status={lead.status} />
                      <Badge tone="neutral">{lead.priority}</Badge>
                    </div>
                  </div>
                  <ChevronRight size={18} className="muted" />
                </div>
                <div className="lead-actions">
                  <button className="lead-action wa" onClick={() => quickWhatsApp(lead)}><MessageCircle size={15} /> {t('whatsapp')}</button>
                  <button className="lead-action msg" onClick={() => setMsgLead(lead)}><MessageCircle size={15} /> {t('message')}</button>
                  <a className="lead-action call" href={lead.phone ? `tel:${lead.phone}` : undefined} onClick={e => { if (!lead.phone) { e.preventDefault(); toast('No phone number saved.', 'err'); } }}><Phone size={15} /> {t('call')}</a>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      <MessageSheet open={!!msgLead} onClose={() => setMsgLead(null)} ws={ws} lead={msgLead} />
    </div>
  );
}

function PlatformIcon({ platform }: { platform: Platform }) {
  const Icon = PLATFORM_ICON[platform] ?? Globe;
  return (
    <span className="badge badge-neutral" title={platform} style={{ padding: 4 }}>
      <Icon size={14} />
    </span>
  );
}
