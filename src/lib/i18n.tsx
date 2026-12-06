import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type Lang = 'en' | 'hi';
const LANG_KEY = 'mds.lang';

type Dict = Record<string, string>;

const EN: Dict = {
  dashboard: 'Dashboard',
  leads: 'Leads',
  templates: 'Templates',
  account: 'Account',
  tasks: 'Tasks',
  activity: 'Activity',
  notifications: 'Notifications',
  settings: 'Settings',
  help: 'Help & Support',
  profile: 'Profile',
  addLead: 'Add Lead',
  search: 'Search leads…',
  signIn: 'Sign in',
  signOut: 'Sign out',
  email: 'Email',
  password: 'Password',
  forgot: 'Forgot password?',
  goodMorning: 'Good morning',
  goodAfternoon: 'Good afternoon',
  goodEvening: 'Good evening',
  sentToday: 'Sent today',
  sentWeek: 'Sent this week',
  interested: 'Interested',
  followUpsDue: 'Follow-ups due',
  lost: 'Lost leads',
  dailyTarget: 'Daily target',
  followUpList: 'Follow-ups due',
  noLeads: 'No leads yet',
  newLead: 'New Lead',
  save: 'Save',
  cancel: 'Cancel',
  delete: 'Delete',
  edit: 'Edit',
  message: 'Message',
  call: 'Call',
  whatsapp: 'WhatsApp',
  status: 'Status',
  priority: 'Priority',
  platform: 'Platform',
  category: 'Category',
  name: 'Name',
  phone: 'Phone',
  handle: 'Handle / Username',
  notes: 'Notes',
  filters: 'Filters',
  all: 'All',
  language: 'Language',
  theme: 'Theme',
  light: 'Light',
  dark: 'Dark',
  reading: 'Reading',
  system: 'System',
  english: 'English',
  hinglish: 'Hinglish',
};

const HI: Dict = {
  ...EN,
  dashboard: 'डैशबोर्ड',
  leads: 'लीड्स',
  templates: 'टेम्पलेट्स',
  account: 'अकाउंट',
  tasks: 'टास्क',
  activity: 'एक्टिविटी',
  notifications: 'नोटिफिकेशन',
  settings: 'सेटिंग्स',
  help: 'मदद और सपोर्ट',
  profile: 'प्रोफ़ाइल',
  addLead: 'लीड जोड़ें',
  search: 'लीड खोजें…',
  signIn: 'साइन इन',
  signOut: 'साइन आउट',
  email: 'ईमेल',
  password: 'पासवर्ड',
  forgot: 'पासवर्ड भूल गए?',
  goodMorning: 'सुप्रभात',
  goodAfternoon: 'नमस्ते',
  goodEvening: 'शुभ संध्या',
  sentToday: 'आज भेजे',
  sentWeek: 'इस हफ्ते भेजे',
  interested: 'इंटरेस्टेड',
  followUpsDue: 'फॉलो-अप बाकी',
  lost: 'खोए लीड्स',
  dailyTarget: 'रोज़ का लक्ष्य',
  followUpList: 'फॉलो-अप बाकी',
  noLeads: 'अभी कोई लीड नहीं',
  newLead: 'नई लीड',
  save: 'सेव',
  cancel: 'रद्द करें',
  delete: 'डिलीट',
  edit: 'एडिट',
  message: 'मैसेज',
  call: 'कॉल',
  whatsapp: 'व्हाट्सएप',
  status: 'स्टेटस',
  priority: 'प्राथमिकता',
  platform: 'प्लेटफ़ॉर्म',
  category: 'कैटेगरी',
  name: 'नाम',
  phone: 'फ़ोन',
  handle: 'हैंडल / यूज़रनेम',
  notes: 'नोट्स',
  filters: 'फ़िल्टर',
  all: 'सभी',
  language: 'भाषा',
  theme: 'थीम',
  light: 'लाइट',
  dark: 'डार्क',
  reading: 'रीडिंग',
  system: 'सिस्टम',
  english: 'English',
  hinglish: 'Hinglish',
};

interface LangCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: keyof typeof EN) => string;
}

const Ctx = createContext<LangCtx | null>(null);

function readLang(): Lang {
  try {
    const v = localStorage.getItem(LANG_KEY) as Lang | null;
    return v === 'hi' || v === 'en' ? v : 'en';
  } catch {
    return 'en';
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readLang);

  useEffect(() => {
    try { localStorage.setItem(LANG_KEY, lang); } catch { /* ignore */ }
    document.documentElement.lang = lang === 'hi' ? 'hi' : 'en';
  }, [lang]);

  const value = useMemo<LangCtx>(() => {
    const dict = lang === 'hi' ? HI : EN;
    return {
      lang,
      setLang: setLangState,
      t: (key) => dict[key] ?? EN[key] ?? String(key),
    };
  }, [lang]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLang(): LangCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useLang must be used inside LanguageProvider');
  return ctx;
}
