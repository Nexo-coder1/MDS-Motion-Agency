import { useMemo, useRef, useState } from 'react';
import { Upload, FileSpreadsheet, FileText, ScanLine, Hash, Download, Check, Trash2, Loader2 } from 'lucide-react';
import { Card, Button, Field, Badge, Empty, useToast } from '../../ui/components';
import { useLang } from '../../lib/i18n';
import { parseDelimited, extractPhones, validatePhone } from '../../lib/format';
import { newId } from '../../services/adminStore';
import { OWNER_LABEL, type Lead, type Platform } from '../../services/userWorkspace';
import type { Workspace, Nav } from '../types';

interface Parsed {
  name: string;
  phone: string;
  handle: string;
  platform: Platform;
  niche: string;
  notes: string;
  source: string;
}

type Tab = 'sheet' | 'pdf' | 'ocr' | 'numbers';

const KEYS: Record<string, keyof Parsed> = {
  name: 'name', fullname: 'name', client: 'name', business: 'name', company: 'name',
  phone: 'phone', mobile: 'phone', number: 'phone', contact: 'phone', whatsapp: 'phone', tel: 'phone',
  handle: 'handle', username: 'handle', instagram: 'handle', ig: 'handle', profile: 'handle',
  platform: 'platform', niche: 'niche', category: 'niche', industry: 'niche', notes: 'notes', note: 'notes', remark: 'notes',
};

function normalizePlatform(v: string): Platform {
  const s = (v || '').toLowerCase();
  if (s.includes('insta')) return 'Instagram';
  if (s.includes('whats')) return 'WhatsApp';
  if (s.includes('linked')) return 'LinkedIn';
  if (s.includes('mail') || s.includes('@')) return 'Email';
  return 'Other';
}

function rowsToParsed(rows: string[][], source: string): Parsed[] {
  if (!rows.length) return [];
  const header = rows[0].map(h => h.trim().toLowerCase().replace(/[^a-z]/g, ''));
  const hasHeader = header.some(h => h in KEYS);
  const dataRows = hasHeader ? rows.slice(1) : rows;
  const idx: Partial<Record<keyof Parsed, number>> = {};
  if (hasHeader) header.forEach((h, i) => { const key = KEYS[h]; if (key && idx[key] === undefined) idx[key] = i; });

  return dataRows.map((r, i) => {
    const get = (k: keyof Parsed) => (idx[k] !== undefined ? (r[idx[k] as number] ?? '').trim() : '');
    const name = get('name') || (hasHeader ? '' : (r[0] ?? '').trim());
    const phone = get('phone') || (hasHeader ? '' : (r[1] ?? '').trim());
    const handle = get('handle') || (hasHeader ? '' : (r[2] ?? '').trim());
    const niche = get('niche') || (hasHeader ? '' : (r[3] ?? '').trim());
    if (!name && !phone && !handle) return null;
    const check = validatePhone(phone);
    return {
      name: name || (phone ? `Lead ${phone.slice(-4)}` : `Lead ${i + 1}`),
      phone: check.valid ? (check.e164 ?? phone) : phone,
      handle: handle || phone,
      platform: normalizePlatform(get('platform')),
      niche,
      notes: get('notes'),
      source,
    } as Parsed;
  }).filter((x): x is Parsed => x !== null);
}

function toLeads(parsed: Parsed[]): Lead[] {
  return parsed.map(p => ({
    id: newId(),
    name: p.name,
    platform: p.platform,
    handle: p.handle || p.phone,
    phone: p.phone,
    source: p.source,
    status: 'New',
    priority: 'Medium',
    owner: OWNER_LABEL,
    claimedAt: Date.now(),
    archived: false,
    deleted: false,
    score: 50,
    niche: p.niche,
    notes: p.notes,
    custom: {},
    activity: [`Imported via ${p.source}`],
  }));
}

export default function Import({ ws, nav, initialTab = 'sheet' }: { ws: Workspace; nav: Nav; initialTab?: Tab }) {
  const { t, lang } = useLang();
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>(initialTab);
  const [parsed, setParsed] = useState<Parsed[]>([]);
  const [busy, setBusy] = useState(false);
  const [rawText, setRawText] = useState('');
  const [numbersText, setNumbersText] = useState('');
  const sheetRef = useRef<HTMLInputElement>(null);
  const pdfRef = useRef<HTMLInputElement>(null);
  const ocrRef = useRef<HTMLInputElement>(null);

  const tabs: { k: Tab; label: string; icon: typeof Upload }[] = [
    { k: 'sheet', label: 'CSV / Excel', icon: FileSpreadsheet },
    { k: 'pdf', label: 'PDF', icon: FileText },
    { k: 'ocr', label: 'Screenshot OCR', icon: ScanLine },
    { k: 'numbers', label: 'Bulk Numbers', icon: Hash },
  ];

  const handleSheet = async (file: File) => {
    setBusy(true);
    try {
      const isExcel = /\.(xlsx|xls)$/i.test(file.name);
      if (isExcel) {
        const XLSX = await import('xlsx');
        const buf = await file.arrayBuffer();
        const wb = XLSX.read(buf, { type: 'array' });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, raw: false }) as unknown as string[][];
        setParsed(rowsToParsed(rows, file.name));
      } else {
        const text = await file.text();
        setParsed(rowsToParsed(parseDelimited(text), file.name));
      }
      toast('File parsed. Review and import.', 'ok');
    } catch (err) {
      toast(`Could not read file: ${(err as Error).message}`, 'err');
    } finally {
      setBusy(false);
    }
  };

  const handlePdf = async (file: File) => {
    setBusy(true);
    try {
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
      const buf = await file.arrayBuffer();
      const doc = await pdfjs.getDocument({ data: buf }).promise;
      let text = '';
      for (let p = 1; p <= doc.numPages; p++) {
        const page = await doc.getPage(p);
        const content = await page.getTextContent();
        text += content.items.map(it => (it as { str?: string }).str ?? '').join(' ') + '\n';
      }
      const phones = extractPhones(text);
      setParsed(phones.map(ph => ({ name: `Lead ${ph.slice(-4)}`, phone: ph, handle: ph, platform: 'WhatsApp' as Platform, niche: '', notes: text.slice(0, 300), source: file.name })));
      if (!phones.length) toast('No phone numbers found in this PDF.', 'info');
    } catch (err) {
      toast(`Could not read PDF: ${(err as Error).message}`, 'err');
    } finally {
      setBusy(false);
    }
  };

  const handleOcr = async (file: File) => {
    setBusy(true);
    try {
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('eng');
      const { data } = await worker.recognize(file);
      await worker.terminate();
      const phones = extractPhones(data.text);
      const lines = data.text.split('\n').map(l => l.trim()).filter(Boolean);
      const rows: Parsed[] = (phones.length ? phones : lines.slice(0, 20)).map((val) => {
        const isPhone = /^\+?\d[\d\s\-().]{6,}\d$/.test(val);
        const phone = isPhone ? (validatePhone(val).e164 ?? val) : '';
        return {
          name: isPhone ? `Lead ${val.slice(-4)}` : val.slice(0, 60),
          phone,
          handle: phone || val.slice(0, 40),
          platform: 'Instagram' as Platform,
          niche: '',
          notes: data.text.slice(0, 300),
          source: `OCR: ${file.name}`,
        };
      });
      setParsed(rows);
      toast(`Extracted ${rows.length} entries.`, 'ok');
    } catch (err) {
      toast(`OCR failed: ${(err as Error).message}`, 'err');
    } finally {
      setBusy(false);
    }
  };

  const parseNumbers = () => {
    const lines = numbersText.split('\n').map(l => l.trim()).filter(Boolean);
    const rows: Parsed[] = [];
    for (const line of lines) {
      const parts = line.split(/[,;\t]/).map(p => p.trim());
      const phoneRaw = parts.find(p => /\d{7,}/.test(p.replace(/\D/g, ''))) ?? parts[0];
      const check = validatePhone(phoneRaw);
      if (!check.valid || !phoneRaw) continue;
      const name = parts.find(p => p !== phoneRaw && !/\d{7,}/.test(p)) || `Lead ${phoneRaw.slice(-4)}`;
      rows.push({ name, phone: check.e164 ?? phoneRaw, handle: check.e164 ?? phoneRaw, platform: 'WhatsApp', niche: '', notes: '', source: 'Bulk numbers' });
    }
    setParsed(rows);
    if (!rows.length) toast('No valid phone numbers found.', 'err');
  };

  const importAll = () => {
    if (!parsed.length) return;
    ws.addLeads(toLeads(parsed));
    ws.log('Lead', `Imported ${parsed.length} leads`);
    toast(`${parsed.length} leads imported`, 'ok');
    setParsed([]);
    setNumbersText('');
    nav.go('leads');
  };

  const sampleCsv = 'name,phone,platform,niche,notes\nAcme Studio,+919876543210,Instagram,Real estate,Interested in reels\n';

  const total = parsed.length;
  const withPhone = useMemo(() => parsed.filter(p => p.phone).length, [parsed]);

  return (
    <div className="stack">
      <div className="row-between">
        <div>
          <h2>{t('addLead')} · Import</h2>
          <div className="small muted">{lang === 'hi' ? 'फ़ाइल ब्राउज़र में प्रोसेस होती है, सर्वर पर अपलोड नहीं होती' : 'Files are processed in your browser and never uploaded'}</div>
        </div>
        <Button sm variant="secondary" icon={<Download size={15} />} onClick={() => { const blob = new Blob([sampleCsv], { type: 'text/csv' }); const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = 'mds-leads-template.csv'; a.click(); URL.revokeObjectURL(u); }}>Template</Button>
      </div>

      <div className="seg" style={{ alignSelf: 'flex-start' }}>
        {tabs.map(tb => {
          const Icon = tb.icon;
          return <button key={tb.k} className={tab === tb.k ? 'on' : ''} onClick={() => { setTab(tb.k); setParsed([]); }} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Icon size={14} /> {tb.label}</button>;
        })}
      </div>

      {tab === 'sheet' && (
        <Card className="stack">
          <input ref={sheetRef} type="file" accept=".csv,.tsv,.txt,.xlsx,.xls" hidden onChange={e => { const f = e.target.files?.[0]; if (f) void handleSheet(f); e.target.value = ''; }} />
          <button className="card" style={{ borderStyle: 'dashed', padding: 28, textAlign: 'center', background: 'var(--surface-2)' }} onClick={() => sheetRef.current?.click()} disabled={busy}>
            {busy ? <Loader2 size={28} className="muted" style={{ margin: '0 auto', animation: 'spin 1s linear infinite' }} /> : <Upload size={28} className="muted" style={{ margin: '0 auto' }} />}
            <div className="strong mt-8">Choose CSV or Excel file</div>
            <div className="small muted mt-4">Columns: name, phone, platform, niche, notes</div>
          </button>
          <Field label="Or paste CSV rows">
            <textarea rows={5} value={rawText} onChange={e => setRawText(e.target.value)} placeholder={'name,phone,platform,niche\nAcme,+919876543210,Instagram,Real estate'} />
          </Field>
          <Button variant="secondary" sm onClick={() => setParsed(rowsToParsed(parseDelimited(rawText), 'Pasted CSV'))} disabled={!rawText.trim()}>Parse pasted rows</Button>
        </Card>
      )}

      {tab === 'pdf' && (
        <Card className="stack">
          <input ref={pdfRef} type="file" accept=".pdf" hidden onChange={e => { const f = e.target.files?.[0]; if (f) void handlePdf(f); e.target.value = ''; }} />
          <button className="card" style={{ borderStyle: 'dashed', padding: 28, textAlign: 'center', background: 'var(--surface-2)' }} onClick={() => pdfRef.current?.click()} disabled={busy}>
            {busy ? <Loader2 size={28} className="muted" style={{ margin: '0 auto', animation: 'spin 1s linear infinite' }} /> : <FileText size={28} className="muted" style={{ margin: '0 auto' }} />}
            <div className="strong mt-8">Choose a PDF file</div>
            <div className="small muted mt-4">Phone numbers are extracted automatically</div>
          </button>
        </Card>
      )}

      {tab === 'ocr' && (
        <Card className="stack">
          <input ref={ocrRef} type="file" accept="image/*" hidden onChange={e => { const f = e.target.files?.[0]; if (f) void handleOcr(f); e.target.value = ''; }} />
          <button className="card" style={{ borderStyle: 'dashed', padding: 28, textAlign: 'center', background: 'var(--surface-2)' }} onClick={() => ocrRef.current?.click()} disabled={busy}>
            {busy ? <Loader2 size={28} className="muted" style={{ margin: '0 auto', animation: 'spin 1s linear infinite' }} /> : <ScanLine size={28} className="muted" style={{ margin: '0 auto' }} />}
            <div className="strong mt-8">Upload a screenshot</div>
            <div className="small muted mt-4">On-device OCR extracts names and phone numbers</div>
          </button>
          {busy && <div className="notice info">Running OCR — this can take a few seconds…</div>}
        </Card>
      )}

      {tab === 'numbers' && (
        <Card className="stack">
          <Field label="Paste phone numbers" hint="One per line. Optionally add a name: Name, +919876543210">
            <textarea rows={7} value={numbersText} onChange={e => setNumbersText(e.target.value)} placeholder={'Acme Studio, +919876543210\n+919812345678\nRiya, 9876501234'} />
          </Field>
          <Button variant="secondary" sm onClick={parseNumbers} disabled={!numbersText.trim()}>Parse numbers</Button>
        </Card>
      )}

      {total > 0 && (
        <Card className="stack-sm">
          <div className="row-between">
            <span className="strong">Preview</span>
            <div className="row gap-6"><Badge tone="primary">{total} rows</Badge><Badge tone="ok">{withPhone} with phone</Badge></div>
          </div>
          <div className="stack-sm" style={{ maxHeight: 260, overflow: 'auto' }}>
            {parsed.slice(0, 50).map((p, i) => (
              <div key={i} className="row gap-8" style={{ padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
                <div className="grow">
                  <div className="small strong ellipsis">{p.name}</div>
                  <div className="tiny muted">{p.phone || 'no phone'} · {p.platform}</div>
                </div>
                <button className="btn-icon plain" onClick={() => setParsed(prev => prev.filter((_, j) => j !== i))} aria-label="Remove"><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
          <div className="row-end">
            <Button variant="secondary" sm onClick={() => setParsed([])}>Clear</Button>
            <Button sm icon={<Check size={15} />} onClick={importAll}>Import {total} leads</Button>
          </div>
        </Card>
      )}

      {total === 0 && (
        <Empty icon={<Upload size={30} />} title="No rows yet" text="Upload a file or paste data above to preview before importing." />
      )}
    </div>
  );
}
