import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { User, Session } from '@supabase/supabase-js';
import { canAccessElisaAgenda } from '@/lib/elisa-access';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  role: 'admin' | 'restricted' | 'professor' | null;
  displayName: string | null;
  isAdmin: boolean;
  isProfessor: boolean;
  canManageAllTrialLessons: boolean;
  canAccessTrialLessons: boolean;
  canAccessElisaAgenda: boolean;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<'admin' | 'restricted' | 'professor' | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchRole = async (userId: string) => {
    const { data, error } = await supabase
      .rpc('get_user_role', { _user_id: userId });
    if (!error && data) {
      setRole(data as 'admin' | 'restricted' | 'professor');
    }
    // Also get display name
    const { data: roleData } = await supabase
      .from('user_roles')
      .select('display_name')
      .eq('user_id', userId)
      .limit(1)
      .single();
    if (roleData) {
      setDisplayName(roleData.display_name);
    }
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        setTimeout(() => fetchRole(session.user.id), 0);
      } else {
        setRole(null);
        setDisplayName(null);
      }
      setLoading(false);
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchRole(session.user.id);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error?.message ?? null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setRole(null);
    setDisplayName(null);
  };

  return (
    <AuthContext.Provider value={{
      user, session, role, displayName,
      isAdmin: role === 'admin',
      isProfessor: role === 'professor',
      canManageAllTrialLessons: displayName === 'Cris',
      canAccessTrialLessons: role !== 'professor' || displayName === 'Rafael',
      canAccessElisaAgenda: canAccessElisaAgenda(displayName),
      loading, signIn, signOut,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
