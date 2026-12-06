import { useMemo, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, MessageCircle, CalendarClock, Target, TrendingDown, Users, ArrowRight,
  Plus, FileText, ScanLine, Upload, Phone, ChevronRight,
} from 'lucide-react';
import { Card, Empty, Button, Badge } from '../../ui/components';
import { useLang } from '../../lib/i18n';
import { greeting, todayStr, fmtDate } from '../../lib/format';
import type { Workspace, Nav } from '../types';

function startOfToday(): number {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
function startOfWeek(): number {
  const d = new Date();
  const day = d.getDay();
  d.setDate(d.getDate() - day);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export default function Dashboard({ ws, nav }: { ws: Workspace; nav: Nav }) {
  const { t, lang } = useLang();

  const stats = useMemo(() => {
    const today = startOfToday();
    const week = startOfWeek();
    const sent = ws.activity.filter(a => a.kind === 'messageSent');
    const sentToday = sent.filter(a => (a._ts ?? 0) >= today).length;
    const sentWeek = sent.filter(a => (a._ts ?? 0) >= week).length;
    const interested = ws.leads.filter(l => !l.deleted && l.status === 'Interested').length;
    const lost = ws.leads.filter(l => !l.deleted && l.status === 'Lost').length;
    const due = ws.followups.filter(f => !f.done && !f.cancelled && f.due <= todayStr);
    return { sentToday, sentWeek, interested, lost, due };
  }, [ws.activity, ws.leads, ws.followups]);

  const target = Number(localStorage.getItem('mds.dailyTarget') || 10) || 10;
  const targetPct = Math.min(100, Math.round((stats.sentToday / target) * 100));

  const leadById = useMemo(() => new Map(ws.leads.map(l => [l.id, l])), [ws.leads]);

  const g = greeting();
  const hello = g === 'Good morning' ? t('goodMorning') : g === 'Good afternoon' ? t('goodAfternoon') : t('goodEvening');

  return (
    <div className="stack" style={{ gap: 16 }}>
      <div>
        <div className="greeting">{hello}, Owner</div>
        <div className="greeting-sub">
          {lang === 'hi' ? 'आज के लीड्स और फॉलो-अप पर नज़र रखें' : "Here's what's happening with your leads today"}
        </div>
      </div>

      <motion.div className="hero" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
        <div className="row-between" style={{ marginBottom: 14 }}>
          <div className="row gap-8">
            <Target size={20} />
            <div>
              <div className="strong">{t('dailyTarget')}</div>
              <div className="small" style={{ opacity: 0.85 }}>{stats.sentToday} / {target} {lang === 'hi' ? 'मैसेज भेजे' : 'messages sent'}</div>
            </div>
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{targetPct}%</div>
        </div>
        <div className="progress-track" style={{ background: 'rgba(255,255,255,.22)' }}>
          <div className="progress-fill" style={{ width: `${targetPct}%`, background: '#fff' }} />
        </div>
      </motion.div>

      <div className="stats-grid">
        <StatCard icon={<MessageCircle size={18} />} label={t('sentToday')} value={stats.sentToday} />
        <StatCard icon={<CalendarClock size={18} />} label={t('sentWeek')} value={stats.sentWeek} />
        <StatCard icon={<Users size={18} />} label={t('interested')} value={stats.interested} tone="ok" />
        <StatCard icon={<CalendarClock size={18} />} label={t('followUpsDue')} value={stats.due.length} tone="warn" />
        <StatCard icon={<TrendingDown size={18} />} label={t('lost')} value={stats.lost} tone="err" />
        <StatCard icon={<LayoutDashboard size={18} />} label={lang === 'hi' ? 'कुल लीड्स' : 'Total leads'} value={ws.leads.filter(l => !l.deleted).length} />
      </div>

      <div className="row gap-8 wrap">
        <Button sm icon={<Plus size={16} />} onClick={() => nav.go('add')}>{t('addLead')}</Button>
        <Button sm variant="secondary" icon={<Upload size={16} />} onClick={() => nav.go('import')}>Import</Button>
        <Button sm variant="secondary" icon={<ScanLine size={16} />} onClick={() => nav.go('ocr')}>OCR</Button>
        <Button sm variant="secondary" icon={<FileText size={16} />} onClick={() => nav.go('templates')}>{t('templates')}</Button>
      </div>

      <div>
        <div className="row-between" style={{ marginBottom: 10 }}>
          <h3>{t('followUpList')}</h3>
          <button className="btn btn-ghost btn-sm" onClick={() => nav.go('tasks')}>View all <ChevronRight size={15} /></button>
        </div>
        {stats.due.length === 0 ? (
          <Card>
            <Empty icon={<CalendarClock size={30} />} title={lang === 'hi' ? 'कोई फॉलो-अप बाकी नहीं' : 'All caught up'} text={lang === 'hi' ? 'आज कोई फॉलो-अप नहीं है।' : 'No follow-ups due right now.'} />
          </Card>
        ) : (
          <div className="stack-sm">
            {stats.due.slice(0, 6).map(f => {
              const lead = leadById.get(f.leadId);
              const overdue = f.due < todayStr;
              return (
                <Card key={f.id} className="card-hover" onClick={() => lead && nav.openLead(lead.id)}>
                  <div className="row">
                    <div className="lead-avatar"><CalendarClock size={19} /></div>
                    <div className="grow">
                      <div className="row gap-8">
                        <span className="strong ellipsis">{lead?.name ?? 'Lead'}</span>
                        {overdue && <Badge tone="err">Overdue</Badge>}
                      </div>
                      <div className="small muted ellipsis">{f.reason || 'Follow up'} · {fmtDate(f.due)}</div>
                    </div>
                    {lead?.phone && (
                      <a className="btn-icon" href={`tel:${lead.phone}`} aria-label="Call" onClick={e => e.stopPropagation()}>
                        <Phone size={17} />
                      </a>
                    )}
                    <ArrowRight size={17} className="muted" />
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, tone }: { icon: ReactNode; label: string; value: number; tone?: 'ok' | 'warn' | 'err' }) {
  const color = tone === 'ok' ? 'var(--ok)' : tone === 'warn' ? 'var(--warn)' : tone === 'err' ? 'var(--err)' : 'var(--primary)';
  return (
    <div className="stat-card">
      <div className="stat-ic" style={{ color }}>{icon}</div>
      <div className="stat-val">{value}</div>
      <div className="stat-lab">{label}</div>
    </div>
  );
}
