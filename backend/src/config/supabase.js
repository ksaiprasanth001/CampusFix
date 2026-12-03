import { createClient } from '@supabase/supabase-js';

/**
 * Creates reusable Supabase clients for the Express backend:
 * - adminClient: uses service_role key strictly on the server for auth verification,
 *   admin user management, and system-level notifications/audit logging.
 * - createUserClient(accessToken): uses anon key + user's Bearer JWT so PostgreSQL RLS
 *   policies are enforced for every user-scoped query.
 */
export function createSupabaseClients(config) {
  const supabaseUrl = (config.supabaseUrl || '').trim();
  const anonKey = (config.supabaseAnonKey || '').trim();
  const serviceRoleKey = (config.supabaseServiceRoleKey || '').trim();

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return {
      enabled: false,
      adminClient: null,
      anonClient: null,
      createUserClient: () => null,
    };
  }

  const baseOptions = {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  };

  const adminClient = createClient(supabaseUrl, serviceRoleKey, baseOptions);
  const anonClient = createClient(supabaseUrl, anonKey, baseOptions);

  function createUserClient(accessToken) {
    return createClient(supabaseUrl, anonKey, {
      ...baseOptions,
      global: {
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
      },
    });
  }

  return {
    enabled: true,
    adminClient,
    anonClient,
    createUserClient,
  };
}