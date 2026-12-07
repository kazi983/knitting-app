import { createClient, type SupportedStorage } from "@supabase/supabase-js";
import { browser } from "#imports";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./env";

/**
 * Keeps the Supabase session in `chrome.storage.local`, so it survives the
 * popup closing and the browser restarting. `localStorage` would also work in
 * the popup, but the service worker (F6-3) has no `localStorage`.
 */
export const chromeStorageAdapter: SupportedStorage = {
  /**
   * @param key - The storage key.
   * @returns The stored string, or null.
   */
  async getItem(key) {
    const items = await browser.storage.local.get(key);
    const value: unknown = items[key];
    return typeof value === "string" ? value : null;
  },
  /**
   * @param key - The storage key.
   * @param value - The string to store.
   */
  async setItem(key, value) {
    await browser.storage.local.set({ [key]: value });
  },
  /** @param key - The storage key. */
  async removeItem(key) {
    await browser.storage.local.remove(key);
  },
};

/** The extension's one Supabase client. It holds only the publishable key. */
export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    storage: chromeStorageAdapter,
    persistSession: true,
    autoRefreshToken: true,
    // There is no redirect URL to read a session from; sign-in is by code.
    detectSessionInUrl: false,
  },
});
