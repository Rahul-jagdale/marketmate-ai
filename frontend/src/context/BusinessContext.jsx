import { createContext, useContext, useEffect, useState } from 'react';
import { demoMode } from '../lib/supabase';
import { addItem, listItems, updateItem } from '../lib/db';
import { useAuth } from './AuthContext.jsx';

const Ctx = createContext(null);
export const useBusiness = () => useContext(Ctx);

export function BusinessProvider({ children }) {
  const { user } = useAuth();
  const [business, setBusiness] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { setBusiness(null); setLoading(false); return undefined; }
    if (demoMode) {
      try {
        const saved = JSON.parse(localStorage.getItem('marketmate_demo_business') || 'null');
        setBusiness(saved);
      } catch {
        setBusiness(null);
      }
      setLoading(false);
      return undefined;
    }
    let active = true;
    let latestRequest = 0;
    const load = async () => {
      const requestId = ++latestRequest;
      setLoading(true);
      try {
        const docs = await listItems('businesses', user.uid);
        if (active && requestId === latestRequest) setBusiness(docs[0] || null);
      } catch (error) {
        if (active && requestId === latestRequest) console.error('Could not load business:', error);
      } finally {
        if (active && requestId === latestRequest) setLoading(false);
      }
    };
    load();
    const onChanged = () => load();
    window.addEventListener('marketmate-data-change', onChanged);
    window.addEventListener('focus', onChanged);
    return () => {
      active = false;
      latestRequest += 1;
      window.removeEventListener('marketmate-data-change', onChanged);
      window.removeEventListener('focus', onChanged);
    };
  }, [user?.uid]);

  const saveBusiness = async (raw) => {
    const { id, ownerId, businessId, createdAt, ...data } = raw;
    if (demoMode) {
      const saved = business ? { ...business, ...data, updatedAt: Date.now() } : { id: 'demo-business', ownerId: user.uid, ...data, createdAt: Date.now(), updatedAt: Date.now() };
      localStorage.setItem('marketmate_demo_business', JSON.stringify(saved));
      setBusiness(saved);
      return saved;
    }
    if (business) {
      await updateItem('businesses', business.id, data);
      const saved = { ...business, ...data, updatedAt: Date.now() };
      setBusiness(saved);
      return saved;
    }
    const { id: createdId } = await addItem('businesses', user.uid, null, data);
    const saved = { id: createdId, ownerId: user.uid, ...data, createdAt: Date.now(), updatedAt: Date.now() };
    setBusiness(saved);
    return saved;
  };

  return <Ctx.Provider value={{ business, loading, saveBusiness }}>{children}</Ctx.Provider>;
}
