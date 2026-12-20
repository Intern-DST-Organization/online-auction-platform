import 'server-only';

import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { getSupabasePublicEnv, getSupabaseSecretEnv } from '@/lib/env';
import type { Database } from '@/types/database.types';

export function createAdminClient() {
  const { url } = getSupabasePublicEnv();
  const { secretKey } = getSupabaseSecretEnv();

  return createSupabaseClient<Database>(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
