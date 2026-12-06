/*
 * User App data layer (Owner workspace).
 *
 * The User App keeps its own record shapes. This file converts them to and from the shared Firestore records
 * that the Admin Panel also uses (same collections, same field names where they overlap), and exposes the same
 * setter API the User App screens already use.
 *
 * Rules:
 * - A record the User App does not change is written back exactly as it was read (no defaults are added).
 * - Fields the User App does not know are kept, never dropped.
 * - Setter calls made during one event (for example a reply that also changes a lead and adds a follow-up)
 *   are merged into ONE store action, so they are saved together or not at all.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ensureOwnerUserDoc,
  newId,
  useAdminStore,
  type Act,
  type Client as StoreClient,
  type Db,
  type FU,
  type Lead as StoreLead,
  type Notice as StoreNotice,
  type Project as StoreProject,
  type Reply as StoreReply,
  type Tpl as StoreTpl,
} from './adminStore';
import { OWNER_UID } from './auth';

/* ---------- User App types (kept from the previous screens) ---------- */

export type Status = 'New' | 'Claimed' | 'Researching' | 'Message Sent' | 'Follow-up' | 'Replied' | 'Interested' | 'Call Booked' | 'Negotiation' | 'Won' | 'Lost';
export type Priority = 'High' | 'Medium' | 'Low';
export type Platform = 'Instagram' | 'WhatsApp' | 'LinkedIn' | 'Email' | 'Other';
export type Lang = 'en' | 'hi';
export type Theme = 'dark' | 'light' | 'reading' | 'system';

export interface Lead {
  id: string; name: string; platform: Platform; handle: string; phone: string;
  source: string; status: Status; priority: Priority; owner: string;
  claimedAt?: number; archived: boolean; deleted: boolean; score: number;
  scoreOverride?: number; niche: string; notes: string; custom: Record<string, string>;
  activity: string[];
}
export interface Template { id: string; name: string; kind: 'first' | 'follow' | 'custom'; platform: Platform; lang: Lang; body: string; }
export interface Reply { id: string; leadId: string; category: 'Interested' | 'Not interested' | 'Pricing enquiry' | 'Meeting request' | 'General'; text: string; at: string; }
export interface FollowUp { id: string; leadId: string; due: string; time: string; reason: string; done: boolean; cancelled: boolean; }
export interface Notice { id: string; cat: 'Lead' | 'Follow-up' | 'Message' | 'Project' | 'Payment'; text: string; read: boolean; }
export interface Project {
  id: string; title: string; client: string; service: string; editor: string; status: string; deadline: string;
  price: number; currency: string; progress: number; revisions: number;
  stage: 'Internal Review' | 'Revision Required' | 'Internal Approval' | 'Client Approval' | 'Final Delivery' | 'In Progress';
  notes: string; comments: string[];
}
export interface Client { id: string; name: string; email: string; phone: string; company: string; notes: string; }
export interface Activity { id: string; cat: 'Lead' | 'Message' | 'Follow-up' | 'Project' | 'Payment' | 'Admin'; text: string; at: string; kind?: string; leadId?: string; _ts?: number; }

/** Label shown in the User App for the Owner. The stored value is the Firebase Auth UID (OWNER_UID). */
export const OWNER_LABEL = 'Owner';
const UNASSIGNED = 'Unassigned';

/* ---------- Conversion helpers ---------- */

/**
 * Maps each User App object back to the stored record it came from. An object that is still the same object
 * (not changed by a screen) is written back as the original record, so nothing is added or reformatted.
 */
const ORIGIN = new WeakMap<object, object>();
function track<T extends object>(app: T, row: object): T {
  ORIGIN.set(app, row);
  return app;
}
function origin<S>(app: object): S | undefined {
  return ORIGIN.get(app) as unknown as S | undefined;
}

const rawOf = (v: object): Record<string, unknown> => v as unknown as Record<string, unknown>;
const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const numOf = (v: unknown, fallback = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const list = (v: unknown): string[] => (Array.isArray(v) ? (v as string[]) : []);
const dict = (v: unknown): Record<string, string> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, string>) : {});
const messageOf = (err: unknown): string => (err instanceof Error && err.message ? err.message : 'Owner profile could not be created.');

function ownerOut(uid: unknown): string {
  const s = str(uid);
  if (!s) return UNASSIGNED;
  return s === OWNER_UID ? OWNER_LABEL : s;
}
function ownerIn(label: string): string | null {
  if (!label || label === UNASSIGNED) return null;
  return label === OWNER_LABEL ? OWNER_UID : label;
}

/* ---------- Leads ---------- */

function leadOut(r: StoreLead): Lead {
  const raw = rawOf(r);
  return track({
    ...raw,
    platform: (str(raw.platform) || 'Other') as Platform,
    handle: str(raw.handle),
    phone: str(raw.phone),
    source: str(raw.source),
    status: (str(raw.status) || 'New') as Status,
    priority: (str(raw.priority) || 'Medium') as Priority,
    owner: ownerOut(raw.owner),
    claimedAt: typeof raw.claimedAt === 'number' ? raw.claimedAt : undefined,
    archived: raw.archived === true,
    deleted: raw.deleted === true,
    score: numOf(raw.quality),
    niche: str(raw.niche),
    notes: str(raw.notes),
    custom: dict(raw.custom),
    activity: list(raw.activity),
  } as unknown as Lead, r);
}

/** `score` (User App) is stored as the Admin `quality` field, which the Admin writer saves as `score`. */
function leadIn(a: Lead): StoreLead {
  const known = origin<StoreLead>(a);
  if (known) return known;
  const { score, owner, claimedAt, ...rest } = rawOf(a);
  return {
    ...rest,
    quality: numOf(score),
    owner: ownerIn(str(owner)),
    claimedAt: typeof claimedAt === 'number' ? claimedAt : null,
  } as unknown as StoreLead;
}

/* ---------- Templates ---------- */

const KIND_TO_APP: Record<string, Template['kind']> = { 'First contact': 'first', 'Follow-up': 'follow', Custom: 'custom' };
const KIND_TO_STORE: Record<Template['kind'], StoreTpl['kind']> = { first: 'First contact', follow: 'Follow-up', custom: 'Custom' };
const LANG_TO_APP: Record<string, Lang> = { EN: 'en', HI: 'hi' };
const LANG_TO_STORE: Record<Lang, StoreTpl['lang']> = { en: 'EN', hi: 'HI' };

function templateOut(r: StoreTpl): Template {
  const raw = rawOf(r);
  return track({
    ...raw,
    name: str(raw.name),
    body: str(raw.body),
    platform: (str(raw.platform) || 'Other') as Platform,
    kind: KIND_TO_APP[str(raw.kind)] ?? 'custom',
    lang: LANG_TO_APP[str(raw.lang)] ?? 'en',
  } as unknown as Template, r);
}

function templateIn(a: Template): StoreTpl {
  const known = origin<StoreTpl>(a);
  if (known) return known;
  const { kind, lang, ...rest } = rawOf(a);
  return {
    ...rest,
    kind: KIND_TO_STORE[str(kind) as Template['kind']] ?? 'Custom',
    lang: LANG_TO_STORE[str(lang) as Lang] ?? 'EN',
  } as unknown as StoreTpl;
}

/* ---------- Replies, follow-ups, notices ---------- */

function replyOut(r: StoreReply): Reply {
  const raw = rawOf(r);
  return track({ ...raw, leadId: str(raw.leadId), category: str(raw.category) || 'General', text: str(raw.text), at: str(raw.at) || 'Just now' } as unknown as Reply, r);
}
function replyIn(a: Reply): StoreReply {
  return origin<StoreReply>(a) ?? (a as unknown as StoreReply);
}

function followUpOut(r: FU): FollowUp {
  const raw = rawOf(r);
  return track({ ...raw, time: str(raw.time), done: raw.done === true, cancelled: raw.cancelled === true } as unknown as FollowUp, r);
}
function followUpIn(a: FollowUp): FU {
  return origin<FU>(a) ?? (a as unknown as FU);
}

const NOTICE_TO_APP: Record<string, Notice['cat']> = { Finance: 'Payment', Team: 'Message' };
const NOTICE_TO_STORE: Record<string, StoreNotice['cat']> = { Payment: 'Finance' };

function noticeOut(r: StoreNotice): Notice {
  const raw = rawOf(r);
  const cat = str(raw.cat);
  return track({ ...raw, text: str(raw.text), read: raw.read === true, cat: (NOTICE_TO_APP[cat] ?? cat) || 'Lead' } as unknown as Notice, r);
}
function noticeIn(a: Notice): StoreNotice {
  const known = origin<StoreNotice>(a);
  if (known) return known;
  return { ...rawOf(a), cat: NOTICE_TO_STORE[a.cat] ?? a.cat } as unknown as StoreNotice;
}

/* ---------- Projects and clients ---------- */

const STAGE_TO_APP: Record<string, string> = { Delivered: 'Final Delivery' };
const STAGE_TO_STORE: Record<string, string> = { 'Final Delivery': 'Delivered' };

function clientOut(r: StoreClient): Client {
  const raw = rawOf(r);
  return track({
    ...raw,
    name: str(raw.name),
    email: str(raw.email),
    phone: str(raw.phone),
    company: str(raw.company),
    notes: str(raw.notes),
  } as unknown as Client, r);
}

/** Looks up a client by name (case-insensitive). Creates it in the same action when it does not exist. */
function resolveClient(name: string, clients: StoreClient[]): string {
  const clean = name.trim();
  if (!clean) return '';
  const key = clean.toLowerCase();
  const found = clients.find(c => str(c.name).trim().toLowerCase() === key);
  if (found) return found.id;
  const created = { id: newId(), name: clean, email: '', company: clean } as unknown as StoreClient;
  clients.push(created);
  return created.id;
}

function projectOut(r: StoreProject, clientNames: Map<string, string>): Project {
  const raw = rawOf(r);
  const stage = str(raw.stage) || 'In Progress';
  return track({
    ...raw,
    title: str(raw.title),
    service: str(raw.service),
    client: clientNames.get(str(raw.clientId)) ?? '',
    editor: str(raw.editorName) || ownerOut(raw.editorId === null || raw.editorId === undefined ? '' : raw.editorId),
    status: stage === 'Delivered' ? 'Done' : 'Active',
    deadline: str(raw.deadline),
    price: numOf(raw.budget),
    currency: str(raw.currency) || 'INR',
    progress: numOf(raw.progress),
    revisions: numOf(raw.revisions),
    stage: (STAGE_TO_APP[stage] ?? stage) as Project['stage'],
    notes: str(raw.notes),
    comments: list(raw.comments),
  } as unknown as Project, r);
}

function projectIn(a: Project, clients: StoreClient[]): StoreProject {
  const known = origin<StoreProject>(a);
  if (known) return known;
  const { client, price, editor, status, stage, ...rest } = rawOf(a);
  return {
    ...rest,
    clientId: resolveClient(str(client), clients),
    budget: numOf(price),
    editorName: str(editor),
    stage: STAGE_TO_STORE[str(stage)] ?? str(stage),
  } as unknown as StoreProject;
}

/* ---------- Activity ---------- */

function activityOut(r: Act): Activity {
  const raw = rawOf(r);
  const cat = str(raw.cat);
  return track({
    ...raw,
    id: r.id,
    text: str(raw.text),
    at: str(raw.at) || 'Just now',
    cat: (cat || 'Admin') as Activity['cat'],
  } as unknown as Activity, r);
}

/* ---------- Hook ---------- */

function errorText(err: unknown): string {
  return messageOf(err);
}

/**
 * The User App's data. Lists are read from Firestore (live). Setters have the same shape as the old local
 * state setters: they take an updater function. Setter calls made in the same event are saved in one action.
 */
export function useWorkspace() {
  const store = useAdminStore();
  const { db, set } = store;
  const [ownerError, setOwnerError] = useState('');
  const queued = useRef<Array<(d: Db) => Db>>([]);

  useEffect(() => {
    ensureOwnerUserDoc().catch(err => setOwnerError(errorText(err)));
  }, []);

  const enqueue = useCallback((fn: (d: Db) => Db) => {
    queued.current.push(fn);
    if (queued.current.length === 1) {
      queueMicrotask(() => {
        const fns = queued.current.splice(0);
        set(d => fns.reduce((acc, f) => f(acc), d));
      });
    }
  }, [set]);

  const leads = useMemo(() => db.leads.map(leadOut), [db.leads]);
  const clientNames = useMemo(() => new Map(db.clients.map(c => [c.id, str(c.name)] as const)), [db.clients]);
  const projects = useMemo(() => db.projects.map(p => projectOut(p, clientNames)), [db.projects, clientNames]);
  const clients = useMemo(() => db.clients.map(clientOut), [db.clients]);
  const templates = useMemo(() => db.tpls.map(templateOut), [db.tpls]);
  const replies = useMemo(() => db.replies.map(replyOut), [db.replies]);
  const followups = useMemo(() => db.fus.map(followUpOut), [db.fus]);
  const notices = useMemo(() => db.notices.map(noticeOut), [db.notices]);
  const activity = useMemo(() => db.acts.map(activityOut), [db.acts]);
  const sent = useMemo(() => db.acts.filter(a => a.kind === 'messageSent').length, [db.acts]);

  const setLeads = useCallback((u: (prev: Lead[]) => Lead[]) => {
    enqueue(d => ({ ...d, leads: u(d.leads.map(leadOut)).map(leadIn) }));
  }, [enqueue]);

  const addLeads = useCallback((items: Lead[]) => {
    enqueue(d => {
      // Duplicate handles (case-insensitive, not deleted) are skipped, including ones added in this same action.
      const known = new Set(d.leads.filter(l => !l.deleted).map(l => str(l.handle).trim().toLowerCase()));
      const fresh = items.filter(i => {
        const key = i.handle.trim().toLowerCase();
        if (!key || known.has(key)) return false;
        known.add(key);
        return true;
      });
      return { ...d, leads: [...fresh.map(leadIn), ...d.leads] };
    });
  }, [enqueue]);

  const setTemplates = useCallback((u: (prev: Template[]) => Template[]) => {
    enqueue(d => ({ ...d, tpls: u(d.tpls.map(templateOut)).map(templateIn) }));
  }, [enqueue]);

  const setReplies = useCallback((u: (prev: Reply[]) => Reply[]) => {
    enqueue(d => ({ ...d, replies: u(d.replies.map(replyOut)).map(replyIn) }));
  }, [enqueue]);

  const setFollowups = useCallback((u: (prev: FollowUp[]) => FollowUp[]) => {
    enqueue(d => ({ ...d, fus: u(d.fus.map(followUpOut)).map(followUpIn) }));
  }, [enqueue]);

  const setNotices = useCallback((u: (prev: Notice[]) => Notice[]) => {
    enqueue(d => ({ ...d, notices: u(d.notices.map(noticeOut)).map(noticeIn) }));
  }, [enqueue]);

  const setProjects = useCallback((u: (prev: Project[]) => Project[]) => {
    enqueue(d => {
      const clientList = [...d.clients];
      const names = new Map(d.clients.map(c => [c.id, str(c.name)] as const));
      const next = u(d.projects.map(p => projectOut(p, names))).map(p => projectIn(p, clientList));
      return { ...d, projects: next, clients: clientList };
    });
  }, [enqueue]);

  const log = useCallback((cat: Activity['cat'], message: string, extra?: Record<string, unknown>) => {
    enqueue(d => ({
      ...d,
      acts: [{ id: newId(), cat, text: message, by: OWNER_UID, at: 'Just now', ...(extra ?? {}) } as unknown as Act, ...d.acts],
    }));
  }, [enqueue]);

  /** Counts a message as sent. The counter is the number of these activity records, so it is the same on every device. */
  const markSent = useCallback((leadId: string, leadName: string) => {
    log('Message', `Marked message sent to ${leadName} (manual)`, { kind: 'messageSent', leadId });
  }, [log]);

  return {
    leads, setLeads, addLeads,
    templates, setTemplates,
    replies, setReplies,
    followups, setFollowups,
    notices, setNotices,
    projects, setProjects,
    clients,
    activity, log, markSent, sent,
    loading: store.loading,
    saving: store.saving,
    error: store.error || ownerError,
    clearError: () => {
      store.clearError();
      setOwnerError('');
    },
  };
}
