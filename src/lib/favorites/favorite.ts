import type { FAVORITE_STATUSES, FAVORITE_TYPES } from "@/lib/schema/favorites";

export type FavoriteType = (typeof FAVORITE_TYPES)[number];
export type FavoriteStatus = (typeof FAVORITE_STATUSES)[number];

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

/** Labels shown in the UI; the database stores neutral codes. */
export const TYPE_LABELS: Record<FavoriteType, string> = {
  video: "Video",
  pattern: "Pattern",
  article: "Article",
  other: "Other",
};

/** Labels for `status`; `null` (just saved) has no label. */
export const STATUS_LABELS: Record<FavoriteStatus, string> = {
  trying: "On the needles",
  done: "Done",
};

const YOUTUBE_ID = /^[\w-]{11}$/;

/**
 * Finds the video ID in a YouTube URL: `watch?v=`, `youtu.be/`, `shorts/`,
 * `embed/` and `live/` forms.
 * @param url - Any URL.
 * @returns The 11-character video ID, or null when the URL is not a YouTube
 *   video.
 */
export function getYouTubeId(url: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  const host = parsed.hostname.replace(/^(www\.|m\.)/, "");
  let id: string | null = null;
  if (host === "youtu.be") {
    id = parsed.pathname.slice(1);
  } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const [first, second] = parsed.pathname.split("/").filter(Boolean);
    id =
      first === "watch"
        ? parsed.searchParams.get("v")
        : ["shorts", "embed", "live"].includes(first)
          ? second
          : null;
  }
  return id && YOUTUBE_ID.test(id) ? id : null;
}

// TikTok video IDs are long decimal numbers (19 digits today).
const TIKTOK_ID = /^\d{15,21}$/;

/**
 * Finds the video ID in a TikTok URL: `/@user/video/<id>`, `/player/v1/<id>`
 * and `/embed/v2/<id>` forms. Short links (`vm.tiktok.com/...`) carry no ID;
 * only a server request that follows the redirect could find it, so they
 * return null.
 * @param url - Any URL.
 * @returns The numeric video ID, or null when the URL is not a TikTok video.
 */
export function getTikTokId(url: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  const host = parsed.hostname.replace(/^(www\.|m\.)/, "");
  if (host !== "tiktok.com") {
    return null;
  }
  const parts = parsed.pathname.split("/").filter(Boolean);
  let id: string | undefined;
  if (parts[0]?.startsWith("@") && parts[1] === "video") {
    id = parts[2];
  } else if (
    (parts[0] === "player" && parts[1] === "v1") ||
    (parts[0] === "embed" && parts[1] === "v2")
  ) {
    id = parts[2];
  }
  return id && TIKTOK_ID.test(id) ? id : null;
}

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
