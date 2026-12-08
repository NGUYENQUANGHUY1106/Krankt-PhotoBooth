import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import { authStorage } from '../../adapters/auth-storage';
import { getSupabaseClient } from '../../lib/supabase';
import type { Database } from '../../types/database';

const recoveryKey = 'krankt-recovery-session';
type AuthState = {
  ready: boolean;
  unavailable: boolean;
  session: Session | null;
  recovery: boolean;
  client?: SupabaseClient<Database>;
  signOut(): Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [client, setClient] = useState<SupabaseClient<Database>>();
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [recovery, setRecovery] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let mounted = true;
    let revision = 0;
    let unsubscribe: (() => void) | undefined;
    const sdk = (() => {
      try { return getSupabaseClient(); }
      catch {
        queueMicrotask(() => {
          if (!mounted) return;
          setUnavailable(true);
          setReady(true);
        });
      }
    })();
    if (sdk) {
      async function apply(event: string, next: Session | null) {
        const current = ++revision;
        try {
          if (event === 'PASSWORD_RECOVERY' && next) {
            if (mounted) setRecovery(true);
            await authStorage.setItem(recoveryKey, next.user.id);
          }
          if (event === 'SIGNED_OUT') await authStorage.removeItem(recoveryKey);
          const recovering = next && await authStorage.getItem(recoveryKey) === next.user.id;
          if (!mounted || current !== revision) return;
          setClient(sdk);
          setSession(next?.user.email_confirmed_at ? next : null);
          setRecovery(Boolean(recovering));
          setUnavailable(false);
          setReady(true);
        } catch {
          if (!mounted || current !== revision) return;
          setSession(null);
          setRecovery(false);
          setUnavailable(true);
          setReady(true);
        }
      }

      const listener = sdk.auth.onAuthStateChange((event, next) => {
        // Avoid SDK calls inside the auth listener. Apply session state after storage hydration.
        void apply(event, next);
      });
      unsubscribe = () => listener.data.subscription.unsubscribe();
      void sdk.auth.getSession().then(({ data, error }) => {
        if (revision === 0) return apply('INITIAL_SESSION', error ? null : data.session);
      }).catch(() => {
        if (!mounted) return;
        setSession(null);
        setRecovery(false);
        setUnavailable(true);
        setReady(true);
      });
    }
    const refresh = (state: string | null | undefined) => {
      if (Platform.OS !== 'web' && sdk) {
        if (state === 'active') void sdk.auth.startAutoRefresh();
        else void sdk.auth.stopAutoRefresh();
      }
    };
    refresh(AppState.currentState);
    const lifecycle = AppState.addEventListener('change', refresh);
    return () => {
      mounted = false;
      unsubscribe?.();
      lifecycle.remove();
      if (sdk && Platform.OS !== 'web') void sdk.auth.stopAutoRefresh();
    };
  }, []);

  async function signOut() {
    if (!client) return;
    const { error } = await client.auth.signOut({ scope: 'local' });
    if (error) throw error;
    setSession(null);
    setRecovery(false);
    await authStorage.removeItem(recoveryKey);
  }

  return <AuthContext.Provider value={{ ready, session, recovery, client, unavailable, signOut }}>
    {children}
  </AuthContext.Provider>;
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('AuthProvider is required');
  return auth;
}
