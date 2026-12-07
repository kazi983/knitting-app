import type { FavoriteInput } from "@knitting/shared/favorites";
import { API_ORIGIN } from "./env";

/** The outcome of {@link saveFavorite}. */
export type SaveResult =
  { ok: true; id: number } | { ok: false; status: number; message: string };

/**
 * Sends `POST /api/favorites` with the user's access token. The extension's
 * `host_permissions` include the API origin, so the request is not blocked by
 * CORS and the server needs no CORS headers.
 * @param input - A favorite that already passed `FavoriteInput` validation.
 * @param accessToken - The Supabase session's access token.
 * @returns The new favorite's ID, or the status and the API's error message.
 */
export async function saveFavorite(
  input: FavoriteInput,
  accessToken: string,
): Promise<SaveResult> {
  let response: Response;
  try {
    response = await fetch(`${API_ORIGIN}/api/favorites`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    });
  } catch {
    return { ok: false, status: 0, message: "Could not reach the server." };
  }
  const body: unknown = await response.json().catch(() => null);
  if (response.ok) {
    const id = (body as { id?: unknown } | null)?.id;
    return { ok: true, id: typeof id === "number" ? id : 0 };
  }
  const error = (body as { error?: unknown } | null)?.error;
  return {
    ok: false,
    status: response.status,
    message:
      typeof error === "string"
        ? error
        : `Request failed (${response.status}).`,
  };
}

/**
 * The web app page that shows a favorite.
 * @param id - The favorite's ID.
 * @returns An absolute URL.
 */
export function favoritePageUrl(id: number): string {
  return `${API_ORIGIN}/favorites/${id}`;
}
