// Rules for turning a web page into favorite form values (F5-5 URL auto-fill).
// Pure functions with no DOM and no network, so the server (Route Handler) and
// the Chrome extension apply the same rules.

import type { FavoriteType } from "./favorites";
import { getTikTokId, getYouTubeId } from "./video";

/** What auto-fill suggests for a URL. Every field may be missing. */
export type PageMetadata = {
  title: string | null;
  /** An absolute http(s) image URL. */
  thumbnail_url: string | null;
  /** A suggested favorite type, or null to leave the user's choice. */
  type: FavoriteType | null;
};

const MAX_TITLE_LENGTH = 200;

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

/**
 * Decodes the HTML character references that appear in titles and URLs:
 * `&amp;`, `&quot;`, `&#39;`, `&#x2F;` and the like.
 * @param text - Raw attribute or element text.
 * @returns The decoded text.
 */
export function decodeHtmlEntities(text: string): string {
  return text.replace(
    /&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,
    (match: string, ref: string) => {
      if (ref[0] === "#") {
        const code =
          ref[1] === "x" || ref[1] === "X"
            ? parseInt(ref.slice(2), 16)
            : parseInt(ref.slice(1), 10);
        return code > 0 && code <= 0x10ffff
          ? String.fromCodePoint(code)
          : match;
      }
      return NAMED_ENTITIES[ref.toLowerCase()] ?? match;
    },
  );
}

/**
 * Collapses whitespace and trims a title to what the favorites schema allows.
 * @param raw - A title from the page, or null.
 * @returns The cleaned title, or null when nothing is left.
 */
function cleanTitle(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const title = decodeHtmlEntities(raw).replace(/\s+/g, " ").trim();
  return title ? title.slice(0, MAX_TITLE_LENGTH) : null;
}

/**
 * Makes an image URL absolute and keeps it only if it is http or https.
 * @param raw - The URL as written in the page, or null.
 * @param baseUrl - The page URL, for relative image paths.
 * @returns An absolute http(s) URL, or null.
 */
function cleanImageUrl(
  raw: string | null | undefined,
  baseUrl: string,
): string | null {
  if (!raw) return null;
  try {
    const url = new URL(decodeHtmlEntities(raw.trim()), baseUrl);
    return url.protocol === "http:" || url.protocol === "https:"
      ? url.href
      : null;
  } catch {
    return null;
  }
}

/**
 * Reads the attributes of one start tag, for example
 * `<meta property="og:title" content="Socks">`.
 * @param tag - The tag's source text.
 * @returns Lowercased attribute names mapped to their raw values.
 */
function readAttributes(tag: string): Record<string, string> {
  const attributes: Record<string, string> = {};
  const pattern = /([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g;
  for (const match of tag.matchAll(pattern)) {
    attributes[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4];
  }
  return attributes;
}

/**
 * Suggests a favorite type from the URL: known video sites are "video".
 * @param url - The page URL.
 * @returns "video", or null when the URL says nothing about the type.
 */
export function suggestType(url: string): FavoriteType | null {
  if (getYouTubeId(url) || getTikTokId(url)) return "video";
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return host === "vimeo.com" ? "video" : null;
  } catch {
    return null;
  }
}

/**
 * Reads Open Graph (falling back to Twitter card and `<title>`) metadata from
 * an HTML document. Only `<head>` matters; the caller may pass a truncated
 * document.
 * @param html - The page's HTML (or its first part).
 * @param pageUrl - The URL the HTML came from (after redirects).
 * @returns The suggested title, thumbnail and type.
 */
export function parseHtmlMetadata(html: string, pageUrl: string): PageMetadata {
  // Everything after </head> is body content, never metadata.
  const headEnd = html.search(/<\/head\s*>/i);
  const head = headEnd === -1 ? html : html.slice(0, headEnd);

  const meta = new Map<string, string>();
  for (const match of head.matchAll(/<meta\b[^>]*>/gi)) {
    const attributes = readAttributes(match[0]);
    const key = (attributes.property ?? attributes.name)?.toLowerCase();
    const content = attributes.content;
    // The first value wins, as most consumers of Open Graph do.
    if (key && content !== undefined && !meta.has(key)) {
      meta.set(key, content);
    }
  }

  const titleTag = /<title\b[^>]*>([\s\S]*?)<\/title\s*>/i.exec(head)?.[1];

  return {
    title: cleanTitle(
      meta.get("og:title") ?? meta.get("twitter:title") ?? titleTag,
    ),
    thumbnail_url: cleanImageUrl(
      meta.get("og:image") ??
        meta.get("og:image:url") ??
        meta.get("og:image:secure_url") ??
        meta.get("twitter:image"),
      pageUrl,
    ),
    type: suggestType(pageUrl),
  };
}

/**
 * The YouTube oEmbed endpoint for a video URL.
 * @param url - Any URL.
 * @returns The oEmbed URL, or null when the URL is not a YouTube video.
 */
export function youTubeOEmbedUrl(url: string): string | null {
  const id = getYouTubeId(url);
  if (!id) return null;
  const videoUrl = `https://www.youtube.com/watch?v=${id}`;
  return `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(videoUrl)}`;
}

/**
 * Reads an oEmbed response (YouTube's, or any provider's).
 * @param json - The parsed JSON body.
 * @param pageUrl - The URL the user asked about.
 * @returns The suggested title, thumbnail and type.
 */
export function parseOEmbed(json: unknown, pageUrl: string): PageMetadata {
  const body =
    typeof json === "object" && json !== null
      ? (json as Record<string, unknown>)
      : {};
  const text = (key: string) =>
    typeof body[key] === "string" ? body[key] : null;
  return {
    title: cleanTitle(text("title")),
    thumbnail_url: cleanImageUrl(text("thumbnail_url"), pageUrl),
    type: body.type === "video" ? "video" : suggestType(pageUrl),
  };
}
