/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** The web app's origin, for example https://example.vercel.app. */
  readonly WXT_API_ORIGIN?: string;
  /** The Supabase project URL (the same as the web app's). */
  readonly WXT_SUPABASE_URL: string;
  /** The Supabase publishable (anon) key. Public by design; RLS protects data. */
  readonly WXT_SUPABASE_PUBLISHABLE_KEY: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
