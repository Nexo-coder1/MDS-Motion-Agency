import { useEffect, useState } from 'react';
import { collection, doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';

export interface AppConfig {
  enabled: boolean;
  banner: string;
  tagline: string;
  logoUrl: string;
  defaultTheme: 'light' | 'dark' | 'reading';
  maintenanceMessage: string;
}

export const DEFAULT_APP_CONFIG: AppConfig = {
  enabled: true,
  banner: '',
  tagline: 'Lead Management Workspace',
  logoUrl: '',
  defaultTheme: 'light',
  maintenanceMessage: 'We are performing scheduled maintenance. Please check back soon.',
};

export function useAppConfig() {
  const [config, setConfig] = useState<AppConfig>(DEFAULT_APP_CONFIG);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'settings', 'app'),
      snap => {
        if (snap.exists()) setConfig({ ...DEFAULT_APP_CONFIG, ...(snap.data() as Partial<AppConfig>) });
        setLoading(false);
      },
      err => {
        setError(err.message);
        setLoading(false);
      },
    );
    return unsub;
  }, []);

  return { config, loading, error };
}

export interface Category {
  id: string;
  name: string;
  order: number;
}

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'categories'),
      snap => {
        const rows = snap.docs.map(d => ({ id: d.id, name: String(d.data().name ?? ''), order: Number(d.data().order ?? 0) }));
        rows.sort((a, b) => a.order - b.order);
        setCategories(rows);
      },
      () => { /* collection may not exist yet */ },
    );
    return unsub;
  }, []);
  return categories;
}
