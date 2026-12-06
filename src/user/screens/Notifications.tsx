import { useState } from 'react';
import { Bell, BellRing, CheckCheck, Users, MessageCircle, CalendarClock, FileText, Wallet } from 'lucide-react';
import { Card, Button, Empty, Badge, useToast } from '../../ui/components';
import { useLang } from '../../lib/i18n';
import type { Workspace } from '../types';

const CAT_ICON: Record<string, typeof Bell> = { Lead: Users, Message: MessageCircle, 'Follow-up': CalendarClock, Project: FileText, Payment: Wallet };

export default function Notifications({ ws }: { ws: Workspace }) {
  const { t } = useLang();
  const { toast } = useToast();
  const [pushOn, setPushOn] = useState(typeof Notification !== 'undefined' && Notification.permission === 'granted');
  const unread = ws.notices.filter(n => !n.read).length;

  const markAll = () => {
    ws.setNotices(prev => prev.map(n => ({ ...n, read: true })));
    toast('All notifications marked read', 'ok');
  };

  const enablePush = async () => {
    if (typeof Notification === 'undefined') { toast('Notifications are not supported on this browser.', 'err'); return; }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      setPushOn(true);
      new Notification('MDS Motion', { body: 'Push notifications are now enabled on this device.' });
      toast('Push notifications enabled', 'ok');
    } else {
      toast('Notification permission was not granted.', 'err');
    }
  };

  return (
    <div className="stack">
      <div className="row-between">
        <div>
          <h2>{t('notifications')}</h2>
          <div className="small muted">{unread} unread</div>
        </div>
        {unread > 0 && <Button sm variant="secondary" icon={<CheckCheck size={15} />} onClick={markAll}>Mark all read</Button>}
      </div>

      {!pushOn && (
        <Card className="row-between">
          <div className="row gap-10">
            <div className="stat-ic"><BellRing size={17} /></div>
            <div>
              <div className="strong small">Enable push notifications</div>
              <div className="tiny muted">Get alerts for follow-ups and replies.</div>
            </div>
          </div>
          <Button sm onClick={enablePush}>Enable</Button>
        </Card>
      )}

      {ws.notices.length === 0 ? (
        <Card><Empty icon={<Bell size={32} />} title="No notifications" text="You're all caught up." /></Card>
      ) : (
        <Card className="stack-sm" style={{ padding: 8 }}>
          {ws.notices.map(n => {
            const Icon = CAT_ICON[n.cat] ?? Bell;
            return (
              <button
                key={n.id}
                className={`list-row${n.read ? '' : ' unread'}`}
                onClick={() => ws.setNotices(prev => prev.map(x => x.id === n.id ? { ...x, read: true } : x))}
              >
                <div className="icon-wrap"><Icon size={16} /></div>
                <div className="grow">
                  <div className="small strong">{n.text}</div>
                  <div className="tiny muted">{n.cat}</div>
                </div>
                {!n.read && <Badge tone="primary">New</Badge>}
              </button>
            );
          })}
        </Card>
      )}
    </div>
  );
}
