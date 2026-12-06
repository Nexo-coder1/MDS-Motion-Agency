import type { Lead } from '../services/userWorkspace';

export const todayStr = new Date().toISOString().slice(0, 10);

export function isoOffset(days: number): string {
  const x = new Date();
  x.setDate(x.getDate() + days);
  return x.toISOString().slice(0, 10);
}

export function greeting(date = new Date()): string {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export function waLink(phone: string, text: string): string {
  const digits = phone.replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function telLink(phone: string): string {
  return `tel:${phone.replace(/\s/g, '')}`;
}

export function fillTemplate(body: string, lead: Pick<Lead, 'name' | 'niche' | 'handle'>): string {
  return body
    .replace(/\{name\}/g, lead.name || 'there')
    .replace(/\{niche\}/g, lead.niche || 'your work')
    .replace(/\{handle\}/g, lead.handle || '');
}

export interface PhoneCheck {
  valid: boolean;
  e164?: string;
  message?: string;
}

/**
 * International phone validation. Accepts an optional + and 7–15 digits (E.164).
 * A bare 10-digit number is normalised to +91 (India) as the agency default.
 */
export function validatePhone(input: string): PhoneCheck {
  const raw = (input || '').trim();
  if (!raw) return { valid: true };
  const plus = raw.startsWith('+');
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) {
    return { valid: false, message: 'Enter a valid phone number (7–15 digits).' };
  }
  const e164 = plus || digits.length > 10 ? `+${digits}` : `+91${digits}`;
  return { valid: true, e164 };
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts[0][0] + (parts[1]?.[0] ?? '')).toUpperCase();
}

export function relativeTime(ms?: number | null): string {
  if (!ms) return '';
  const diff = Date.now() - ms;
  const min = Math.round(diff / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const d = Math.round(hr / 24);
  return `${d}d ago`;
}

export function fmtDate(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function pct(a: number, b: number): number {
  return b > 0 ? Math.round((a / b) * 100) : 0;
}

export function downloadFile(name: string, type: string, content: string): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

/** Minimal CSV/TSV parser with quoted-field support. */
export function parseDelimited(text: string): string[][] {
  const delimiter = text.includes('\t') && !text.includes(',') ? '\t' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === delimiter) { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (c === '\r') { /* ignore */ }
    else field += c;
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  return rows.filter(r => r.some(c => c.trim() !== ''));
}

/** Extracts candidate phone numbers from arbitrary text (OCR / PDF). */
export function extractPhones(text: string): string[] {
  const matches = text.match(/(?:\+?\d[\d\s\-().]{6,}\d)/g) ?? [];
  const out = new Set<string>();
  for (const m of matches) {
    const digits = m.replace(/\D/g, '');
    if (digits.length >= 7 && digits.length <= 15) out.add(`+${digits}`);
  }
  return Array.from(out);
}
