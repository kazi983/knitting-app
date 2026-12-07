"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import {
  type Favorite,
  STATUS_LABELS,
  TYPE_LABELS,
  getDomain,
  getThumbnailUrl,
  getVideo,
  readApiError,
} from "@/lib/favorites/favorite";
import { FAVORITE_STATUSES, FAVORITE_TYPES } from "@knitting/shared/favorites";
import { DeleteButton } from "./DeleteButton";
import { VideoFacade } from "./VideoPlayer";
import { focusRing } from "./classNames";

const SEARCH_DELAY_MS = 300;

/** The list for one query string; `query` tells which URL it belongs to. */
type Result =
  { query: string; items: Favorite[] } | { query: string; error: string };

const chipClass = `flex h-9 shrink-0 items-center rounded-[2px] border border-ink px-3 font-mono text-xs font-medium tracking-wider uppercase ${focusRing}`;
const chipOn = "bg-ink text-white";
const chipOff = "bg-field text-ink";

/**
 * Favorites list (F5-1 to F5-3): keyword search, type / status / tag
 * filters and the cards. The filters live in the URL query, so a reload or a
 * shared link keeps them. Reads `useSearchParams`, so render it inside
 * `<Suspense>`.
 */
export default function FavoriteCards() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const query = searchParams.toString();
  const urlKeyword = searchParams.get("q") ?? "";

  const [result, setResult] = useState<Result | null>(null);
  const [keyword, setKeyword] = useState(urlKeyword);

  // Fetch whenever the query string changes. The API reads the same keys
  // (q, type, status, tag) and ignores empty ones.
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(`/api/favorites?${query}`, {
          signal: controller.signal,
        });
        if (!response.ok) {
          setResult({ query, error: await readApiError(response) });
          return;
        }
        const items = (await response.json()) as Favorite[];
        setResult({ query, items });
      } catch {
        if (!controller.signal.aborted) {
          setResult({ query, error: "Network error. Try again." });
        }
      }
    }
    void load();
    // A newer query (or leaving the page) cancels the older request, so a
    // slow response cannot overwrite a newer list.
    return () => controller.abort();
  }, [query]);

  // Debounce: put the keyword in the URL 300 ms after the last keystroke.
  useEffect(() => {
    if (keyword.trim() === urlKeyword) {
      return;
    }
    const timer = setTimeout(() => applyKeyword(keyword), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
    // applyKeyword reads only values listed here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyword, urlKeyword]);

  /**
   * Builds a link to this page with one query key changed.
   * @param key - The query key.
   * @param value - The new value, or null to remove the key.
   * @returns A relative URL.
   */
  function hrefWith(key: string, value: string | null) {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    const next = params.toString();
    return next ? `${pathname}?${next}` : pathname;
  }

  function applyKeyword(value: string) {
    // replace, not push: each keystroke should not add a history entry.
    router.replace(hrefWith("q", value.trim() || null), { scroll: false });
  }

  // The result of an older query string is stale: show "Loading…" instead.
  const current = result?.query === query ? result : null;
  const type = searchParams.get("type");
  const status = searchParams.get("status");
  const tag = searchParams.get("tag");
  const filtered = query !== "";

  function removeItem(id: number) {
    setResult((current) =>
      current && "items" in current
        ? { ...current, items: current.items.filter((item) => item.id !== id) }
        : current,
    );
  }

  return (
    <>
      {/* No px-5 here or below: the page's <main> pads the list, and the
          chip rows' -mx-5 px-5 widens them over that padding. */}
      <div className="flex flex-col gap-3.5 pt-1 pb-3.5">
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            applyKeyword(keyword);
          }}
        >
          <label className="flex h-11 items-center gap-2 rounded-[2px] border border-ink bg-field px-3 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ink">
            <SearchIcon />
            <span className="sr-only">Search favorites</span>
            <input
              type="search"
              name="q"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Search titles"
              maxLength={200}
              enterKeyHint="search"
              className="min-w-0 flex-1 bg-transparent text-[0.9375rem] outline-none placeholder:text-ink-muted"
            />
          </label>
        </form>

        <div
          role="group"
          aria-label="Type"
          className="-mx-5 flex [scrollbar-width:none] gap-2 overflow-x-auto px-5"
        >
          <Chip href={hrefWith("type", null)} active={!type}>
            All
          </Chip>
          {FAVORITE_TYPES.map((value) => (
            <Chip
              key={value}
              href={hrefWith("type", value)}
              active={type === value}
            >
              {TYPE_LABELS[value]}
            </Chip>
          ))}
        </div>

        <div
          role="group"
          aria-label="Status"
          className="-mx-5 flex [scrollbar-width:none] gap-2 overflow-x-auto px-5"
        >
          <Chip href={hrefWith("status", null)} active={!status}>
            Any status
          </Chip>
          {FAVORITE_STATUSES.map((value) => (
            <Chip
              key={value}
              href={hrefWith("status", value)}
              active={status === value}
            >
              {STATUS_LABELS[value]}
            </Chip>
          ))}
          {tag && (
            <Link
              href={hrefWith("tag", null)}
              className={`${chipClass} ${chipOn} gap-1.5 normal-case`}
            >
              #{tag}
              <span aria-hidden="true">×</span>
              <span className="sr-only">(remove tag filter)</span>
            </Link>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3.5 pt-1.5 pb-6">
        {/* Always in the DOM, so screen readers hear the new count after a
            search: a live region inserted with its text is not announced. */}
        <p role="status" className="font-mono text-xs text-ink-muted">
          {!current
            ? "Loading…"
            : "items" in current
              ? `${current.items.length} ${current.items.length === 1 ? "favorite" : "favorites"}`
              : ""}
        </p>

        {current && "error" in current && (
          <p role="alert" className="text-sm text-accent">
            Error: {current.error}
          </p>
        )}

        {current && "items" in current && current.items.length === 0 && (
          <div className="flex flex-col items-start gap-3 rounded-[2px] border border-dashed border-ink/40 bg-field p-4 text-[0.9375rem] leading-normal">
            {filtered ? (
              <>
                <p>No favorites match these filters.</p>
                <Link href={pathname} className="underline underline-offset-3">
                  Clear search and filters
                </Link>
              </>
            ) : (
              <>
                <p>
                  Nothing saved yet. Add a pattern, video or article to find it
                  here later.
                </p>
                <Link
                  href="/favorites/new"
                  className="underline underline-offset-3"
                >
                  Add your first favorite
                </Link>
              </>
            )}
          </div>
        )}

        {current && "items" in current && current.items.length > 0 && (
          <ul className="flex flex-col gap-3.5">
            {current.items.map((item) => (
              <li key={item.id}>
                <FavoriteCard
                  item={item}
                  tagHref={(value) => hrefWith("tag", value)}
                  onDeleted={() => removeItem(item.id)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

/**
 * A filter link styled as a chip.
 * @param props - Component props.
 * @param props.href - Where the chip leads.
 * @param props.active - Whether this filter is applied now.
 * @param props.children - The label.
 */
function Chip({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      scroll={false}
      // "true": the current item in a set of links (not a whole page).
      aria-current={active ? "true" : undefined}
      className={`${chipClass} ${active ? chipOn : chipOff}`}
    >
      {children}
    </Link>
  );
}

/**
 * One favorite as a card: type, thumbnail, title (to the detail page),
 * source link, tags, status and the first lines of the notes.
 * @param props - Component props.
 * @param props.item - The favorite.
 * @param props.tagHref - Builds the link that filters by a tag.
 * @param props.onDeleted - Called after the favorite is deleted.
 */
function FavoriteCard({
  item,
  tagHref,
  onDeleted,
}: {
  item: Favorite;
  tagHref: (tag: string) => string;
  onDeleted: () => void;
}) {
  const detailHref = `/favorites/${item.id}`;
  const thumbnail = getThumbnailUrl(item);
  const video = getVideo(item.url);

  return (
    <article className="flex flex-col gap-2 rounded-[2px] border border-ink bg-field py-3.5 pr-3.5 pl-4 shadow-[3px_3px_0_rgb(31_42_68/0.18)]">
      <div className="flex items-center justify-between gap-2">
        <TypeBadge type={item.type} />
        <div className="-my-3 -mr-2.5 flex">
          <Link
            href={`${detailHref}/edit`}
            aria-label={`Edit ${item.title}`}
            className={`flex size-11 items-center justify-center text-ink-muted ${focusRing}`}
          >
            <PencilIcon />
          </Link>
          <DeleteButton
            id={item.id}
            title={item.title}
            onDeleted={onDeleted}
            variant="icon"
          />
        </div>
      </div>

      {video ? (
        // Plays in the card; the iframe loads only after the tap.
        <VideoFacade
          video={video}
          title={item.title}
          thumbnailUrl={item.thumbnail_url}
          className="border"
        />
      ) : (
        thumbnail && (
          // Decorative copy of the title link below; hidden from the tab order
          // and from screen readers so the card has one link to its page.
          <Link
            href={detailHref}
            tabIndex={-1}
            aria-hidden="true"
            className="relative block aspect-video overflow-hidden rounded-[2px] border border-ink bg-ink"
          >
            {/* next/image needs every host listed in next.config; thumbnail_url
              can be on any host. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={thumbnail}
              alt=""
              loading="lazy"
              decoding="async"
              className="size-full object-cover"
            />
          </Link>
        )
      )}

      <h2 className="text-[1.0625rem] leading-snug font-semibold">
        <Link
          href={detailHref}
          className={`flex items-start justify-between gap-2 ${focusRing}`}
        >
          {item.title}
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          >
            <path d="M9 6l6 6-6 6" />
          </svg>
        </Link>
      </h2>

      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        className={`self-start font-mono text-xs text-ink-muted underline underline-offset-3 ${focusRing}`}
      >
        {getDomain(item.url)}
        <span className="sr-only"> (opens in a new tab)</span>
      </a>

      {(item.status || item.tags.length > 0) && (
        <div className="flex flex-wrap items-center gap-1.5">
          {item.status && <StatusBadge status={item.status} />}
          {item.tags.map((tag) => (
            <Link
              key={tag}
              href={tagHref(tag)}
              scroll={false}
              aria-label={`Show favorites tagged ${tag}`}
              className={`rounded-[2px] bg-ink/8 px-1.5 py-0.5 font-mono text-xs text-ink-soft ${focusRing}`}
            >
              #{tag}
            </Link>
          ))}
        </div>
      )}

      {item.notes && (
        <p className="line-clamp-2 border-t border-dashed border-ink/35 pt-2 text-sm leading-normal text-ink-soft">
          {item.notes}
        </p>
      )}
    </article>
  );
}

/**
 * The type label in a bordered box; videos use the accent color.
 * @param props - Component props.
 * @param props.type - The favorite's type.
 */
export function TypeBadge({ type }: { type: Favorite["type"] }) {
  return (
    <span
      className={`inline-flex h-5.5 items-center gap-1.5 border px-2 font-mono text-[0.6875rem] font-semibold tracking-widest uppercase ${
        type === "video" ? "border-accent text-accent" : "border-ink text-ink"
      }`}
    >
      {TYPE_LABELS[type]}
    </span>
  );
}

/**
 * The status label ("On the needles" / "Done").
 * @param props - Component props.
 * @param props.status - The favorite's status.
 */
export function StatusBadge({
  status,
}: {
  status: NonNullable<Favorite["status"]>;
}) {
  return (
    <span className="rounded-[2px] border border-ink px-1.5 py-0.5 font-mono text-xs font-medium text-ink">
      {STATUS_LABELS[status]}
    </span>
  );
}

function SearchIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      className="shrink-0 text-ink-muted"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  );
}

function PencilIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 20h4L19 9l-4-4L4 16z" />
      <path d="M13.5 6.5l4 4" />
    </svg>
  );
}
