import { useEffect, useMemo, useState } from 'react';
import { demoMode } from './supabase';
import { listItems } from './db';
import { useAuth } from '../context/AuthContext.jsx';
import { useBusiness } from '../context/BusinessContext.jsx';

/** Live list of the signed-in user's documents in a collection, newest first, scoped to the active business. */
export function useCollection(name) {
  const { user } = useAuth();
  const { business } = useBusiness();
  const [state, setState] = useState({ raw: [], loading: true, error: null });

  useEffect(() => {
    let active = true;
    if (!user) {
      setState({ raw: [], loading: false, error: null });
      return undefined;
    }
    const load = async () => {
      setState((s) => ({ ...s, loading: true }));
      try {
        const raw = await listItems(name, user.uid);
        if (active) setState({ raw, loading: false, error: null });
      } catch (err) {
        if (active) setState({ raw: [], loading: false, error: 'Could not load data: ' + err.message });
      }
    };
    load();
    const onChange = (event) => {
      if (!demoMode || !event.detail || event.detail.col === name) load();
    };
    window.addEventListener('marketmate-data-change', onChange);
    window.addEventListener('focus', onChange);
    return () => {
      active = false;
      window.removeEventListener('marketmate-data-change', onChange);
      window.removeEventListener('focus', onChange);
    };
  }, [name, user?.uid]);

  const items = useMemo(
    () =>
      state.raw
        .filter((i) => !business || i.businessId === business.id)
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)),
    [state.raw, business?.id]
  );
  return { items, loading: state.loading, error: state.error };
}
