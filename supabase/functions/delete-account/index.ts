import { createClient } from '@supabase/supabase-js';
import { accountDeletion } from './handler.ts';

const url = Deno.env.get('SUPABASE_URL') ?? '';
const anon = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const origins = new Set((Deno.env.get('AUTH_ALLOWED_ORIGINS') ?? '').split(',').map((origin) => origin.trim()).filter(Boolean));
const options = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };
const trusted = createClient(url, service, options);

const handler = accountDeletion({
  async identify(token) {
    const { data, error } = await trusted.auth.getUser(token);
    const user = data.user;
    return !error && user?.email && user.email_confirmed_at ? { id: user.id, email: user.email } : null;
  },
  async claim(id) {
    const { data, error } = await trusted.rpc('claim_account_delete_attempt', { p_user_id: id });
    if (error) throw error;
    return data === true;
  },
  async reauthenticate(email, password, id) {
    const verifier = createClient(url, anon, options);
    const { data, error } = await verifier.auth.signInWithPassword({ email, password });
    if (error || !data.user) return false;
    await verifier.auth.signOut({ scope: 'local' });
    return data.user.id === id;
  },
  async remove(id) {
    const { error } = await trusted.auth.admin.deleteUser(id);
    return !error || error.code === 'user_not_found';
  },
}, origins);

const localPort = Deno.env.get('AUTH_LOCAL_PORT');
if (localPort) Deno.serve({ hostname: '127.0.0.1', port: Number(localPort) }, handler);
else Deno.serve(handler);
