import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "wxt";

// The local Next.js dev server. Only development builds may talk to it.
const DEV_API_ORIGIN = "http://localhost:3000";

/**
 * Reads the web app's origin (where `/api/*` lives) from `WXT_API_ORIGIN`,
 * which WXT loads from `.env.<mode>`.
 * @returns The origin without a trailing slash, or the local dev server when
 *   the variable is not set (`wxt prepare` and `wxt` dev builds).
 */
function apiOrigin(): string {
  const value = process.env.WXT_API_ORIGIN;
  return value ? new URL(value).origin : DEV_API_ORIGIN;
}

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  vite: () => ({ plugins: [tailwindcss()] }),
  hooks: {
    // The Supabase values are needed in every build; a production build must
    // also name the API origin, so it cannot silently point at localhost.
    "build:before": (wxt) => {
      const required = ["WXT_SUPABASE_URL", "WXT_SUPABASE_PUBLISHABLE_KEY"];
      if (wxt.config.mode !== "development") {
        required.push("WXT_API_ORIGIN");
      }
      const missing = required.filter((name) => !process.env[name]);
      if (missing.length > 0) {
        throw new Error(
          `${missing.join(", ")} not set. Copy apps/extension/.env.example to .env.${wxt.config.mode}.`,
        );
      }
    },
  },
  manifest: ({ mode }) => {
    const origin = apiOrigin();
    const hosts = new Set([`${origin}/*`]);
    if (mode === "development") {
      hosts.add(`${DEV_API_ORIGIN}/*`);
    }
    return {
      name: "Knitting App: Save to Favorites",
      description: "Save the page you are on to your Knitting App favorites.",
      // activeTab + scripting: read the title, URL and og:image of the tab
      // the user clicked the toolbar button on, and nothing else.
      // storage: keep the sign-in session and the "code sent" step.
      permissions: ["activeTab", "scripting", "storage"],
      // The web app's API. Listing it here is what lets the popup call it
      // without CORS headers on the server.
      host_permissions: [...hosts],
      action: { default_title: "Save to Knitting App" },
    };
  },
});
