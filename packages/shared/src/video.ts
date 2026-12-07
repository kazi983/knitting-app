// Video URL parsing shared by the web app (embedded players, thumbnails) and
// the metadata API (YouTube oEmbed).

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
