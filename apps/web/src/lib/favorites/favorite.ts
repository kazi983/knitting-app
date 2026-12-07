import type { FavoriteStatus, FavoriteType } from "@knitting/shared/favorites";

import { getTikTokId, getYouTubeId } from "@knitting/shared/video";

export {
  type FavoriteStatus,
  type FavoriteType,
  STATUS_LABELS,
  TYPE_LABELS,
} from "@knitting/shared/favorites";

/** A favorite as the API returns it (the columns in `FAVORITE_COLUMNS`). */
export type Favorite = {
  id: number;
  title: string;
  url: string;
  type: FavoriteType;
  thumbnail_url: string | null;
  tags: string[];
  status: FavoriteStatus | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

/** A video that the app can play in an embedded player. */
export type Video = { provider: "youtube" | "tiktok"; id: string };

/**
 * Finds a playable video in a favorite's URL. Instagram is left out on
 * purpose: its official embed loads Meta's script into the page, so
 * Instagram items show only their link.
 * @param url - The saved URL.
 * @returns The provider and video ID, or null for any other URL.
 */
export function getVideo(url: string): Video | null {
  const youTubeId = getYouTubeId(url);
  if (youTubeId) {
    return { provider: "youtube", id: youTubeId };
  }
  const tikTokId = getTikTokId(url);
  if (tikTokId) {
    return { provider: "tiktok", id: tikTokId };
  }
  return null;
}

/**
 * Picks the image for a card: the YouTube thumbnail for YouTube URLs,
 * otherwise the saved `thumbnail_url`.
 * @param favorite - The favorite.
 * @returns An image URL, or null when there is none.
 */
export function getThumbnailUrl(
  favorite: Pick<Favorite, "url" | "thumbnail_url">,
): string | null {
  const videoId = getYouTubeId(favorite.url);
  if (videoId) {
    return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  }
  return favorite.thumbnail_url;
}

/**
 * Shortens a URL to its host for display, for example "ravelry.com".
 * @param url - The saved URL.
 * @returns The host without "www.", or the URL itself when it cannot be
 *   parsed.
 */
export function getDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/**
 * Reads the error message of a failed API response.
 * @param response - A response whose status is not 2xx.
 * @returns The `error` field of the JSON body, or a generic message.
 */
export async function readApiError(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json();
    if (
      typeof body === "object" &&
      body !== null &&
      "error" in body &&
      typeof body.error === "string"
    ) {
      return body.error;
    }
  } catch {
    // Not JSON; fall through to the generic message.
  }
  return `Request failed (${response.status}).`;
}
