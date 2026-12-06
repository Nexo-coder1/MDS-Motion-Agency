import { useEffect, useState } from 'react';
import { Power, Save, Image as ImageIcon, Megaphone, Palette, Wrench } from 'lucide-react';
import { Card, Button, Field, Badge, useToast } from '../../ui/components';
import { useAdminAppConfig } from '../adminConfig';
import type { AppConfig } from '../../lib/appConfig';

export default function AppSettings() {
  const { config, save } = useAdminAppConfig();
  const { toast } = useToast();
  const [form, setForm] = useState<AppConfig>(config);
  const [saving, setSaving] = useState(false);

  useEffect(() => { setForm(config); }, [config]);

  const set = <K extends keyof AppConfig>(k: K, v: AppConfig[K]) => setForm(f => ({ ...f, [k]: v }));

  const submit = async () => {
    setSaving(true);
    try {
      await save(form);
      toast('App settings saved', 'ok');
    } catch (e) {
      toast((e as Error).message, 'err');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="stack">
      <div>
        <h2>App Settings</h2>
        <div className="small muted">Control the user app experience in real time</div>
      </div>

      <Card className="row-between">
        <div className="row gap-10">
          <div className="stat-ic" style={{ color: form.enabled ? 'var(--ok)' : 'var(--err)' }}><Power size={17} /></div>
          <div>
            <div className="strong small">App status</div>
            <div className="tiny muted">When off, users see a maintenance screen.</div>
          </div>
        </div>
        <div className="row gap-8">
          <Badge tone={form.enabled ? 'ok' : 'err'}>{form.enabled ? 'Live' : 'Off'}</Badge>
          <button className={`switch${form.enabled ? ' on' : ''}`} onClick={() => set('enabled', !form.enabled)} aria-label="Toggle app" />
        </div>
      </Card>

      <Card className="stack">
        <div className="strong row gap-6"><Megaphone size={16} /> Messaging</div>
        <Field label="Banner text" hint="Shown at the top of the user app. Leave blank to hide.">
          <input value={form.banner} onChange={e => set('banner', e.target.value)} placeholder="Announcement or notice" />
        </Field>
        <Field label="Tagline"><input value={form.tagline} onChange={e => set('tagline', e.target.value)} placeholder="Lead Management Workspace" /></Field>
        <Field label="Maintenance message"><textarea rows={2} value={form.maintenanceMessage} onChange={e => set('maintenanceMessage', e.target.value)} /></Field>
      </Card>

      <Card className="stack">
        <div className="strong row gap-6"><ImageIcon size={16} /> Branding</div>
        <Field label="Logo URL" hint="Optional. Leave blank to use the default MDS monogram.">
          <input value={form.logoUrl} onChange={e => set('logoUrl', e.target.value)} placeholder="https://…" />
        </Field>
        {form.logoUrl && <img src={form.logoUrl} alt="Logo preview" style={{ width: 56, height: 56, borderRadius: 14, objectFit: 'cover' }} />}
      </Card>

      <Card className="stack">
        <div className="strong row gap-6"><Palette size={16} /> Default appearance</div>
        <Field label="Default theme for new users">
          <select value={form.defaultTheme} onChange={e => set('defaultTheme', e.target.value as AppConfig['defaultTheme'])}>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
            <option value="reading">Reading</option>
          </select>
        </Field>
        <div className="notice info row gap-8"><Wrench size={15} /> Theme is saved per device; this sets the recommended default.</div>
      </Card>

      <Button block icon={<Save size={17} />} loading={saving} onClick={() => void submit()}>Save settings</Button>
    </div>
  );
}
