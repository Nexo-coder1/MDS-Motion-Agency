import { useMemo, useState } from 'react';
import { Activity as ActivityIcon, Users, MessageCircle, CalendarClock, FileText, Wallet, Settings } from 'lucide-react';
import { Card, Empty, Badge } from '../../ui/components';
import { useLang } from '../../lib/i18n';
import type { Workspace } from '../types';

const CAT_ICON: Record<string, typeof ActivityIcon> = {
  Lead: Users, Message: MessageCircle, 'Follow-up': CalendarClock, Project: FileText, Payment: Wallet, Admin: Settings,
};

const FILTERS = ['All', 'Lead', 'Message', 'Follow-up', 'Admin'] as const;

export default function Activity({ ws }: { ws: Workspace }) {
  const { t } = useLang();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All');
  const rows = useMemo(
    () => ws.activity.filter(a => filter === 'All' || a.cat === filter),
    [ws.activity, filter],
  );

  return (
    <div className="stack">
      <div>
        <h2>{t('activity')}</h2>
        <div className="small muted">Everything that happens in your workspace</div>
      </div>

      <div className="seg" style={{ alignSelf: 'flex-start' }}>
        {FILTERS.map(f => <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{f}</button>)}
      </div>

      {rows.length === 0 ? (
        <Card><Empty icon={<ActivityIcon size={32} />} title="No activity yet" text="Your actions across leads, messages and tasks will appear here." /></Card>
      ) : (
        <Card className="stack-sm">
          {rows.map(a => {
            const Icon = CAT_ICON[a.cat] ?? ActivityIcon;
            return (
              <div key={a.id} className="row gap-12" style={{ padding: '9px 0', borderBottom: '1px solid var(--border)' }}>
                <div className="icon-wrap" style={{ width: 34, height: 34, borderRadius: 10, display: 'grid', placeItems: 'center', background: 'var(--surface-2)', color: 'var(--primary)', flex: 'none' }}>
                  <Icon size={16} />
                </div>
                <div className="grow">
                  <div className="small strong">{a.text}</div>
                  <div className="tiny faint">{a.at}</div>
                </div>
                <Badge tone="neutral">{a.cat}</Badge>
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
}
