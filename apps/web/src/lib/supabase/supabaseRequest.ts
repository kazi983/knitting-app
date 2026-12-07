import "server-only";
import { createClient, type User } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/supabaseServer";

type SupabaseClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

/** The result of {@link getRequestUser}. */
export type RequestAuth =
  { supabase: SupabaseClient; user: User } | { supabase: null; user: null };

/**
 * Finds the signed-in user of an API request and a Supabase client that acts
 * as that user, so Row Level Security applies.
 *
 * - With an `Authorization: Bearer <access token>` header (the Chrome
 *   extension), the client sends that token to Supabase. No cookie is read,
 *   even when the token is invalid.
 * - Without the header (the web app), the client reads the session cookies.
 *
 * Either way `getUser()` asks the Auth server to validate the token, so an
 * expired or forged token is rejected.
 * @param request - The incoming request.
 * @returns The client and the user, or nulls when the request is not signed in.
 */
export async function getRequestUser(request: Request): Promise<RequestAuth> {
  const header = request.headers.get("authorization");

  if (header === null) {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user ? { supabase, user } : { supabase: null, user: null };
  }

  const token = /^Bearer\s+(\S+)$/i.exec(header.trim())?.[1];
  if (!token) {
    return { supabase: null, user: null };
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    },
  );
  const {
    data: { user },
  } = await supabase.auth.getUser(token);
  // Both clients expose the same query API; the cast only unifies the
  // generic parameters of @supabase/ssr and @supabase/supabase-js.
  return user
    ? { supabase: supabase as unknown as SupabaseClient, user }
    : { supabase: null, user: null };
}
