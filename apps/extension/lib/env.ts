// Values come from .env.<mode> at build time; wxt.config.ts refuses to build
// without them.

/** The web app's origin; its `/api/*` routes are what the extension calls. */
export const API_ORIGIN = new URL(
  import.meta.env.WXT_API_ORIGIN || "http://localhost:3000",
).origin;

/** The Supabase project URL, shared with the web app. */
export const SUPABASE_URL = import.meta.env.WXT_SUPABASE_URL;

/** The publishable key. Never put a secret (service role) key here. */
export const SUPABASE_PUBLISHABLE_KEY = import.meta.env
  .WXT_SUPABASE_PUBLISHABLE_KEY;
