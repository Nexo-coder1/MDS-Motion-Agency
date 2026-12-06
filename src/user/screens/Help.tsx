import { HelpCircle, MessageCircle, Phone, FileText, Upload, ScanLine, Shield, Database } from 'lucide-react';
import { Card } from '../../ui/components';

export default function Help() {
  const items = [
    { icon: MessageCircle, title: 'Sending WhatsApp messages', text: 'Open a lead and tap Message or WhatsApp. Choose a template, preview it, then send. WhatsApp opens with the message pre-filled; mark it sent to schedule a 24-hour follow-up.' },
    { icon: Phone, title: 'Calling leads', text: 'Use the Call action on a lead card. Your phone app opens with the number dialled.' },
    { icon: FileText, title: 'Templates', text: 'Create reusable messages in Templates. Use {name}, {niche} and {handle} placeholders — they are filled automatically per lead.' },
    { icon: Upload, title: 'Bulk import', text: 'Import leads from CSV, Excel, PDF or screenshots. Files are processed in your browser and discarded afterwards — nothing is uploaded to a server.' },
    { icon: ScanLine, title: 'Screenshot OCR', text: 'Upload a screenshot and the app extracts phone numbers and names using on-device OCR.' },
    { icon: Database, title: 'Your data', text: 'All data is stored in your Firebase Firestore workspace and syncs across devices while you are online.' },
    { icon: Shield, title: 'Privacy', text: 'The Admin Panel only shows aggregate counts and never individual lead names or phone numbers.' },
  ];
  return (
    <div className="stack">
      <div>
        <h2 className="row gap-8"><HelpCircle size={22} /> Help &amp; Support</h2>
        <div className="small muted">Everything you need to run your lead pipeline</div>
      </div>
      <div className="stack-sm">
        {items.map(i => {
          const Icon = i.icon;
          return (
            <Card key={i.title} className="row gap-12" >
              <div className="stat-ic"><Icon size={17} /></div>
              <div>
                <div className="strong small">{i.title}</div>
                <div className="small muted mt-4">{i.text}</div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
