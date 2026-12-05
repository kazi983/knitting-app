import "server-only";
import { createClient } from "@supabase/supabase-js";

// https://supabase.com/kb/troubleshooting/performing-administration-tasks-on-the-server-side-with-the-servicerole-secret-BYM4Fa

/**
 * Creates a Supabase client that uses the secret key. It acts as the app
 * itself, not as a user, and bypasses Row Level Security, so only server code
 * such as Route Handlers may use it, and that code must validate every input.
 * @returns A Supabase client with full access to the database.
 */
export function createSupabaseAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    },
  );
}
