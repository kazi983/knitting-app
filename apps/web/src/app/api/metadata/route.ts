import { MetadataQuery } from "@knitting/shared/favorites";
import {
  type PageMetadata,
  parseHtmlMetadata,
  parseOEmbed,
  suggestType,
  youTubeOEmbedUrl,
} from "@knitting/shared/metadata";
import type { NextRequest } from "next/server";
import { z } from "zod";
import {
  BlockedUrlError,
  FetchTimeoutError,
  safeFetch,
} from "@/lib/metadata/safeFetch";
import { getRequestUser } from "@/lib/supabase/supabaseRequest";

const TIMEOUT_MS = 5000;
// Open Graph tags are in <head>; the first 512 KB is plenty.
const MAX_HTML_BYTES = 512 * 1024;
const MAX_JSON_BYTES = 64 * 1024;

/**
 * F5-5: suggests a title, thumbnail and type for a URL, so the favorites form
 * can fill itself in. YouTube videos use YouTube's oEmbed API; other pages
 * are fetched and their Open Graph tags read. Sign-in is required, so the
 * server cannot be used as an anonymous fetching proxy.
 * @param request - The request; `?url=` holds the page URL.
 * @returns 200 with `{ title, thumbnail_url, type }` (each may be null), 400
 *   for an invalid or blocked URL, 401 when not signed in, 502 when the page
 *   could not be read, or 504 on timeout.
 */
export async function GET(request: NextRequest) {
  const parsed = MetadataQuery.safeParse({
    url: request.nextUrl.searchParams.get("url") ?? undefined,
  });
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid query.", details: z.flattenError(parsed.error) },
      { status: 400 },
    );
  }

  const { user } = await getRequestUser(request);
  if (!user) {
    return Response.json({ error: "Not signed in." }, { status: 401 });
  }

  const { url } = parsed.data;
  try {
    const metadata = await readMetadata(url);
    return Response.json(metadata, {
      status: 200,
      // Per user (sign-in required), and pages change: a short private cache.
      headers: { "cache-control": "private, max-age=300" },
    });
  } catch (error) {
    if (error instanceof BlockedUrlError) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof FetchTimeoutError) {
      return Response.json({ error: error.message }, { status: 504 });
    }
    console.error(error);
    return Response.json(
      { error: "Could not read the page." },
      { status: 502 },
    );
  }
}

/**
 * Fetches and parses the metadata of a URL.
 * @param url - A validated http(s) URL.
 * @returns The suggestions; fields are null when the page has none.
 */
async function readMetadata(url: string): Promise<PageMetadata> {
  const oEmbedUrl = youTubeOEmbedUrl(url);
  if (oEmbedUrl) {
    const response = await safeFetch(oEmbedUrl, {
      accept: "application/json",
      maxBytes: MAX_JSON_BYTES,
      timeoutMs: TIMEOUT_MS,
    });
    // Private or removed videos answer 401/404; fall back to nothing.
    if (response.status === 200 && !response.truncated) {
      return parseOEmbed(JSON.parse(response.body), url);
    }
    return { title: null, thumbnail_url: null, type: suggestType(url) };
  }

  const response = await safeFetch(url, {
    accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.1",
    maxBytes: MAX_HTML_BYTES,
    timeoutMs: TIMEOUT_MS,
  });
  const isHtml = /^(text\/html|application\/xhtml\+xml)/.test(
    response.contentType,
  );
  if (response.status < 200 || response.status >= 300 || !isHtml) {
    return { title: null, thumbnail_url: null, type: suggestType(url) };
  }
  return parseHtmlMetadata(response.body, response.url);
}
