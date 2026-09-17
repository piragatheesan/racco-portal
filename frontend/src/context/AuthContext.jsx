import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase, usernameToEmail } from '../api/supabaseClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = useCallback(async (userId) => {
    if (!userId) { setProfile(null); return; }
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single();
    setProfile(data || null);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      fetchProfile(data.session?.user?.id).finally(() => setLoading(false));
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      fetchProfile(s?.user?.id);
    });
    return () => listener.subscription.unsubscribe();
  }, [fetchProfile]);

  const login = useCallback(async ({ username, password }) => {
    const email = usernameToEmail(username);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error('Incorrect username or password.');
    const { data: prof, error: pErr } = await supabase.from('profiles').select('*').eq('id', data.user.id).single();
    if (pErr || !prof) { await supabase.auth.signOut(); throw new Error('No portal profile found. Ask an admin to set one up.'); }
    setProfile(prof);
    return prof;
  }, []);

  const logout = useCallback(async () => { await supabase.auth.signOut(); setProfile(null); }, []);

  return (
    <AuthContext.Provider value={{ session, user: session?.user ?? null, profile, role: profile?.role ?? null, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
};
