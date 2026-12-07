import { browser } from "#imports";

/** What the popup reads from the page the user is on. */
export type PageInfo = {
  title: string;
  url: string;
  /** The `og:image` URL, made absolute; null when the page has none. */
  imageUrl: string | null;
};

/**
 * Runs inside the page (not in the popup), so it may only use what the page
 * has: no imports, no closures.
 * @returns The page's title, URL and og:image.
 */
function readFromPage(): PageInfo {
  const meta = (selector: string) =>
    document.querySelector<HTMLMetaElement>(selector)?.content?.trim() || null;
  const image =
    meta('meta[property="og:image"]') ??
    meta('meta[property="og:image:url"]') ??
    meta('meta[name="twitter:image"]');
  let imageUrl: string | null = null;
  if (image) {
    try {
      imageUrl = new URL(image, location.href).href;
    } catch {
      imageUrl = null;
    }
  }
  return {
    title: (meta('meta[property="og:title"]') ?? document.title).trim(),
    url: location.href,
    imageUrl,
  };
}

/**
 * Reads the title, URL and og:image of the active tab. `activeTab` grants
 * access to that tab only after the user clicks the toolbar button, and only
 * until they navigate away.
 * @returns The page info, or null when the page cannot be scripted (Chrome's
 *   own pages, the Chrome Web Store, PDFs and similar).
 */
export async function readActiveTab(): Promise<PageInfo | null> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) {
    return null;
  }
  try {
    const [result] = await browser.scripting.executeScript({
      target: { tabId: tab.id },
      func: readFromPage,
    });
    return (result?.result as PageInfo | undefined) ?? null;
  } catch {
    return null;
  }
}
