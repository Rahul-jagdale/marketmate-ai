import { createContext, useContext, useEffect, useState } from 'react';
import { demoMode, supabase } from '../lib/supabase';
import { setUser } from '../lib/db';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

function normalizeUser(user) {
  if (!user) return null;
  return { ...user, uid: user.id, displayName: user.user_metadata?.display_name || '' };
}

export function friendlyAuthError(err) {
  const map = {
    invalid_credentials: 'Incorrect email or password.',
    user_already_exists: 'An account with this email already exists.',
    weak_password: 'Password must be at least 6 characters.',
    invalid_email: 'Please enter a valid email address.',
  };
  return map[err?.code] || err?.message || 'Something went wrong. Please try again.';
}

export function AuthProvider({ children }) {
  const demoUser = demoMode ? { uid: 'demo-user', displayName: 'Demo User', email: 'demo@marketmate.local' } : null;
  const [user, setUserState] = useState(demoMode ? demoUser : null);
  const [loading, setLoading] = useState(demoMode ? false : true);

  useEffect(() => {
    if (demoMode) return undefined;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserState(normalizeUser(session?.user));
      setLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  const signup = async (name, email, password) => {
    if (demoMode) {
      setUserState({ uid: 'demo-user', displayName: name, email });
      return { uid: 'demo-user', displayName: name, email };
    }
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { display_name: name } } });
    if (error) throw error;
    setUserState(normalizeUser(data.user));
    return normalizeUser(data.user);
  };

  const value = {
    user, loading, signup,
    login: async (email, password) => {
      if (demoMode) return demoUser;
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return normalizeUser(data.user);
    },
    logout: async () => {
      if (demoMode) { setUserState(demoUser); return; }
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    },
    resetPassword: async (email) => {
      if (demoMode) return;
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/login` });
      if (error) throw error;
    },
    renameUser: async (name) => {
      if (demoMode) { setUserState((u) => ({ ...u, displayName: name })); return; }
      const { data, error } = await supabase.auth.updateUser({ data: { display_name: name } });
      if (error) throw error;
      await setUser(data.user.id, { name });
      setUserState(normalizeUser(data.user));
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
