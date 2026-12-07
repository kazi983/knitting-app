import { createBrowserClient } from "@supabase/ssr";

/**
 * Creates a Supabase client for Client Components. It uses only the
 * publishable key, so Row Level Security must protect every table it reads.
 * @returns A Supabase client for the browser.
 */
export function createSupabaseBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
