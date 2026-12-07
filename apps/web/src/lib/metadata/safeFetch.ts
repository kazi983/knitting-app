import "server-only";
import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import http, { type IncomingMessage } from "node:http";
import https from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";
import zlib from "node:zlib";

// The server fetches URLs that users type, so it must not become a way to
// reach the server's own network (SSRF): cloud metadata endpoints, localhost,
// private ranges. Every connection, redirects included, goes through
// `checkedLookup`, which resolves the name and refuses non-public addresses.
// Connecting to the address that was checked (not resolving again) also
// defeats DNS rebinding.

/** The URL is not allowed: wrong scheme or port, or a non-public address. */
export class BlockedUrlError extends Error {}

/** The remote server did not answer in time. */
export class FetchTimeoutError extends Error {}

const blockList = new BlockList();
for (const [network, prefix] of [
  ["0.0.0.0", 8], // "this network"
  ["10.0.0.0", 8], // private
  ["100.64.0.0", 10], // carrier-grade NAT
  ["127.0.0.0", 8], // loopback
  ["169.254.0.0", 16], // link-local, incl. cloud metadata 169.254.169.254
  ["172.16.0.0", 12], // private
  ["192.0.0.0", 24], // IETF protocol assignments
  ["192.0.2.0", 24], // documentation
  ["192.88.99.0", 24], // 6to4 relay
  ["192.168.0.0", 16], // private
  ["198.18.0.0", 15], // benchmarking
  ["198.51.100.0", 24], // documentation
  ["203.0.113.0", 24], // documentation
  ["224.0.0.0", 4], // multicast
  ["240.0.0.0", 4], // reserved, incl. broadcast
] as const) {
  blockList.addSubnet(network, prefix, "ipv4");
}
for (const [network, prefix] of [
  ["::", 128], // unspecified
  ["::1", 128], // loopback
  ["::ffff:0:0", 96], // IPv4-mapped: would bypass the IPv4 rules
  ["64:ff9b::", 96], // NAT64: embeds an IPv4 address
  ["64:ff9b:1::", 48], // local-use NAT64
  ["100::", 64], // discard
  ["2001::", 32], // Teredo
  ["2001:db8::", 32], // documentation
  ["2002::", 16], // 6to4: embeds an IPv4 address
  ["fc00::", 7], // unique local
  ["fe80::", 10], // link-local
  ["ff00::", 8], // multicast
] as const) {
  blockList.addSubnet(network, prefix, "ipv6");
}

/**
 * Whether an IP address is on the public internet.
 * @param address - An IPv4 or IPv6 address.
 * @returns False for loopback, private, link-local and other special ranges.
 */
export function isPublicAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 0) return false;
  return !blockList.check(address, family === 4 ? "ipv4" : "ipv6");
}

/**
 * A `dns.lookup` replacement for `http.request`: resolves every address of
 * the host and fails if any of them is not public.
 * @param hostname - The host to resolve.
 * @param options - Node's lookup options (`family`, `all`).
 * @param callback - Receives the checked address(es) or an error.
 */
const checkedLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { all: true }, (error, addresses: LookupAddress[]) => {
    if (error) {
      callback(error, "");
      return;
    }
    if (
      addresses.length === 0 ||
      !addresses.every((a) => isPublicAddress(a.address))
    ) {
      callback(new BlockedUrlError(`${hostname} is not a public address.`), "");
      return;
    }
    if (options.all) {
      callback(null, addresses);
    } else {
      const wanted = options.family === 6 ? 6 : options.family === 4 ? 4 : 0;
      const pick =
        addresses.find((a) => !wanted || a.family === wanted) ?? addresses[0];
      callback(null, pick.address, pick.family);
    }
  });
};

/**
 * Checks the parts of a URL that can be checked without DNS.
 * @param url - The URL to fetch.
 * @throws BlockedUrlError for a non-http(s) scheme, a non-default port,
 *   credentials in the URL, or an IP literal that is not public.
 */
function assertAllowedUrl(url: URL): void {
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new BlockedUrlError("Only http and https URLs can be fetched.");
  }
  // Only the default ports: other ports are how internal services listen.
  if (url.port !== "") {
    throw new BlockedUrlError("URLs with a port number cannot be fetched.");
  }
  if (url.username || url.password) {
    throw new BlockedUrlError("URLs with a user name cannot be fetched.");
  }
  // An IP literal skips DNS lookup, so check it here. URL keeps IPv6 in [].
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (isIP(host) && !isPublicAddress(host)) {
    throw new BlockedUrlError(`${host} is not a public address.`);
  }
}

/** Options for {@link safeFetch}. */
export type SafeFetchOptions = {
  /** The `Accept` header. */
  accept: string;
  /** Bytes to read after decompression; the rest is dropped. */
  maxBytes: number;
  /** Total time for every request and redirect, in milliseconds. */
  timeoutMs: number;
  /** Redirects to follow. Each target is checked again. */
  maxRedirects?: number;
};

/** The result of {@link safeFetch}. */
export type SafeFetchResult = {
  /** The final URL, after redirects. */
  url: string;
  status: number;
  /** The `Content-Type` header, lowercased, or "" when missing. */
  contentType: string;
  /** The body decoded as text (charset from the header or the HTML). */
  body: string;
  /** True when the body was longer than `maxBytes` and was cut. */
  truncated: boolean;
};

/**
 * Picks the character set of a response: the header first, then a
 * `<meta charset>` near the start of an HTML document, then UTF-8.
 * @param contentType - The Content-Type header.
 * @param bytes - The start of the body.
 * @returns A label TextDecoder accepts.
 */
function detectCharset(contentType: string, bytes: Buffer): string {
  const fromHeader = /charset=["']?([\w-]+)/i.exec(contentType)?.[1];
  const fromMeta = /<meta[^>]+charset=["']?([\w-]+)/i.exec(
    bytes.subarray(0, 4096).toString("latin1"),
  )?.[1];
  for (const label of [fromHeader, fromMeta]) {
    if (!label) continue;
    try {
      new TextDecoder(label);
      return label;
    } catch {
      // Unknown label; try the next one.
    }
  }
  return "utf-8";
}

/**
 * Sends one GET request through the checked lookup.
 * @param url - The URL, already checked by assertAllowedUrl.
 * @param accept - The Accept header.
 * @param signal - Aborts the request on timeout.
 * @returns The response, not yet read.
 */
function request(
  url: URL,
  accept: string,
  signal: AbortSignal,
): Promise<IncomingMessage> {
  const client = url.protocol === "https:" ? https : http;
  return new Promise((resolve, reject) => {
    const req = client.get(
      url,
      {
        lookup: checkedLookup,
        signal,
        headers: {
          accept,
          "accept-encoding": "gzip, deflate, br",
          "accept-language": "en,ja;q=0.8",
          // A generic name: nothing about the user or the deployment.
          "user-agent": "Mozilla/5.0 (compatible; KnittingAppPreview/1.0)",
        },
      },
      resolve,
    );
    req.on("error", reject);
  });
}

/**
 * Reads a response body up to a byte limit, decompressing it first, so a
 * small compressed body cannot expand into a huge one.
 * @param response - The response.
 * @param maxBytes - The most bytes to keep.
 * @returns The bytes and whether the body was cut.
 */
async function readLimited(
  response: IncomingMessage,
  maxBytes: number,
): Promise<{ bytes: Buffer; truncated: boolean }> {
  const encoding = String(
    response.headers["content-encoding"] ?? "",
  ).toLowerCase();
  const stream =
    encoding === "gzip" || encoding === "x-gzip"
      ? response.pipe(zlib.createGunzip())
      : encoding === "deflate"
        ? response.pipe(zlib.createInflate())
        : encoding === "br"
          ? response.pipe(zlib.createBrotliDecompress())
          : response;

  const chunks: Buffer[] = [];
  let size = 0;
  let truncated = false;
  try {
    for await (const chunk of stream as AsyncIterable<Buffer>) {
      chunks.push(chunk);
      size += chunk.length;
      if (size >= maxBytes) {
        truncated = true;
        break;
      }
    }
  } finally {
    // Stop downloading the rest.
    response.destroy();
  }
  return { bytes: Buffer.concat(chunks).subarray(0, maxBytes), truncated };
}

/**
 * Fetches a user-supplied URL with SSRF protection: http(s) on default ports
 * only, public addresses only (checked at connect time, for every redirect),
 * a total timeout, and a size limit.
 * @param input - The URL to fetch.
 * @param options - Accept header and limits.
 * @returns The final URL, status, content type and text body.
 * @throws BlockedUrlError, FetchTimeoutError, or a network error.
 */
export async function safeFetch(
  input: string,
  options: SafeFetchOptions,
): Promise<SafeFetchResult> {
  const signal = AbortSignal.timeout(options.timeoutMs);
  const maxRedirects = options.maxRedirects ?? 3;
  let url = new URL(input);

  for (let redirects = 0; ; redirects++) {
    assertAllowedUrl(url);
    let response: IncomingMessage;
    try {
      response = await request(url, options.accept, signal);
    } catch (error) {
      if (signal.aborted)
        throw new FetchTimeoutError("The site did not answer in time.");
      throw error;
    }

    const status = response.statusCode ?? 0;
    const location = response.headers.location;
    if (status >= 300 && status < 400 && location) {
      response.destroy();
      if (redirects >= maxRedirects) {
        throw new BlockedUrlError("Too many redirects.");
      }
      url = new URL(location, url);
      continue;
    }

    try {
      const { bytes, truncated } = await readLimited(
        response,
        options.maxBytes,
      );
      const contentType = String(
        response.headers["content-type"] ?? "",
      ).toLowerCase();
      const body = new TextDecoder(detectCharset(contentType, bytes)).decode(
        bytes,
      );
      return { url: url.href, status, contentType, body, truncated };
    } catch (error) {
      if (signal.aborted)
        throw new FetchTimeoutError("The site did not answer in time.");
      throw error;
    }
  }
}
