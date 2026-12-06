import { useEffect, useState } from 'react';
import { addDoc, collection, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { DEFAULT_APP_CONFIG, type AppConfig, type Category } from '../lib/appConfig';

export function useAdminCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'categories'),
      snap => {
        const rows = snap.docs.map(d => ({ id: d.id, name: String(d.data().name ?? ''), order: Number(d.data().order ?? 0) }));
        rows.sort((a, b) => a.order - b.order);
        setCategories(rows);
      },
      () => { /* ignore */ },
    );
    return unsub;
  }, []);

  const add = async (name: string) => {
    const order = categories.length ? Math.max(...categories.map(c => c.order)) + 1 : 0;
    await addDoc(collection(db, 'categories'), { name, order, createdAt: serverTimestamp() });
  };
  const rename = async (id: string, name: string) => {
    await updateDoc(doc(db, 'categories', id), { name, updatedAt: serverTimestamp() });
  };
  const remove = async (id: string) => {
    await deleteDoc(doc(db, 'categories', id));
  };
  const move = async (id: string, dir: -1 | 1) => {
    const sorted = [...categories].sort((a, b) => a.order - b.order);
    const i = sorted.findIndex(c => c.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= sorted.length) return;
    await Promise.all([
      updateDoc(doc(db, 'categories', sorted[i].id), { order: sorted[j].order }),
      updateDoc(doc(db, 'categories', sorted[j].id), { order: sorted[i].order }),
    ]);
  };

  return { categories, add, rename, remove, move };
}

export function useAdminAppConfig() {
  const [config, setConfig] = useState<AppConfig>(DEFAULT_APP_CONFIG);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'settings', 'app'),
      snap => {
        if (snap.exists()) setConfig({ ...DEFAULT_APP_CONFIG, ...(snap.data() as Partial<AppConfig>) });
        setLoading(false);
      },
      () => setLoading(false),
    );
    return unsub;
  }, []);

  const save = async (patch: Partial<AppConfig>) => {
    await setDoc(doc(db, 'settings', 'app'), { ...patch, updatedAt: serverTimestamp() }, { merge: true });
  };

  return { config, loading, save };
}
