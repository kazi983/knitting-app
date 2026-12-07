"use client";

import { type ReactNode, useEffect, useMemo, useState } from "react";
import type { SubmitEvent } from "react";
import { searchTerms, type Term } from "@/lib/terms/search";

/** Readable names for the dictionary's category codes. */
const CATEGORY_LABELS: Record<string, string> = {
  stitch: "Stitch",
  increase: "Increase",
  decrease: "Decrease",
  cast_on_bind_off: "Cast on / bind off",
  technique: "Technique",
  stitch_pattern: "Stitch pattern",
  garment_part: "Garment part",
  seaming: "Seaming",
  pattern_reading: "Pattern reading",
  tool: "Tool",
  yarn: "Yarn",
};

// How long typing must pause before the result count is announced.
const ANNOUNCE_DELAY_MS = 500;

// Uppercase in CSS, not in the text: screen readers may spell out the words.
const chipClass =
  "inline-flex h-5.5 items-center px-2 font-mono text-[0.6875rem] font-semibold uppercase";

/**
 * Builds the result line, for example "12 results for “tog”".
 * @param count - The number of results.
 * @param query - The query as typed, trimmed.
 * @returns The line to show and announce.
 */
function formatResults(count: number, query: string) {
  return `${count} ${count === 1 ? "result" : "results"} for “${query}”`;
}

type Props = {
  /** The page title, kept in view with the search box. */
  heading: ReactNode;
};

/**
 * Search box and result list for the Japanese–English dictionary (F3-1,
 * F3-2). Filtering runs in the browser on every keystroke.
 *
 * The title, the search box and the result line stick below the site header
 * as one block, so only the entries scroll. One block needs no height
 * measuring, unlike separate sticky layers.
 */
export function TermSearch({ heading }: Props) {
  const [query, setQuery] = useState("");
  const [announcement, setAnnouncement] = useState("");

  const results = useMemo(() => searchTerms(query), [query]);
  const trimmed = query.trim();
  const hasQuery = trimmed !== "";
  const countText = hasQuery
    ? formatResults(results.length, trimmed)
    : "All terms";

  // Announce the count only after typing pauses, so a screen reader is not
  // interrupted on every keystroke. Nothing is announced on page load.
  useEffect(() => {
    const text = hasQuery ? countText : "";
    const timer = setTimeout(() => setAnnouncement(text), ANNOUNCE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [hasQuery, countText]);

  // Results update as the user types, so Enter only closes the on-screen
  // keyboard on phones.
  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = event.currentTarget.elements.namedItem("q");
    if (input instanceof HTMLInputElement) input.blur();
  }

  return (
    <>
      {/* -mx-5 px-5 widens the background over the page's padding, so the
          entries' borders and shadows do not show at the sides. */}
      <div className="sticky top-app-header z-10 -mx-5 flex flex-col bg-paper-grid px-5 pb-1.5">
        {heading}
        <search>
          <form onSubmit={handleSubmit}>
            {/* The whole box is the label, so a tap anywhere focuses the
              input. The input has no outline of its own; the box shows the
              focus ring instead. */}
            <label
              htmlFor="term-query"
              className="flex h-12 items-center gap-2 rounded-[2px] border-2 border-ink bg-field px-3 shadow-[3px_3px_0_rgb(31_42_68/0.18)] focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ink"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                aria-hidden="true"
                className="shrink-0"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" />
              </svg>
              <span className="sr-only">Search terms</span>
              <input
                id="term-query"
                name="q"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="k2tog, 表目, meriyasu…"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="search"
                className="min-w-0 flex-1 bg-transparent font-mono text-base text-ink outline-none placeholder:text-[#6b7285]"
              />
            </label>
          </form>
        </search>
        <p className="mt-3.5 font-mono text-[0.6875rem] tracking-[0.1em] text-ink-muted uppercase">
          {countText}
        </p>
      </div>

      <div className="flex flex-col gap-2.5 pt-1">
        <p role="status" className="sr-only">
          {announcement}
        </p>

        {results.length === 0 ? (
          <p className="border border-dashed border-ink bg-field p-4 text-sm leading-normal">
            No match for “{trimmed}”. Try the abbreviation (k2tog), the full
            English term, or the Japanese term.
          </p>
        ) : (
          // role="list": Safari drops list semantics when list-style is none.
          <ul role="list" className="flex flex-col gap-2.5">
            {results.map((term) => (
              <TermCard key={term.id} term={term} />
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

/**
 * One dictionary entry as a native disclosure. Closed: abbreviation, English
 * term and Japanese term. Open: the Japanese term large with its reading,
 * the English definition, the category and the UK term.
 * Several entries may be open at once (no `name`), so two terms can be
 * compared side by side.
 * @param props - The component props.
 * @param props.term - The entry to show.
 */
function TermCard({ term }: { term: Term }) {
  return (
    <li>
      <details className="group rounded-[2px] border border-ink bg-field shadow-[3px_3px_0_rgb(31_42_68/0.18)]">
        {/* list-none and the webkit marker rule hide the default triangle.
            scroll-mt-60: focus moved by Tab is scrolled clear of the sticky
            header and search block (about 224 px together). */}
        <summary className="flex min-h-14 cursor-pointer scroll-mt-60 list-none items-center gap-3 px-3 py-2.5 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink [&::-webkit-details-marker]:hidden">
          <span className="min-w-16 font-mono text-[1.0625rem] font-semibold text-accent">
            {term.abbr}
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-[0.9375rem] leading-tight font-semibold">
              {term.term_en}
            </span>
            <span lang="ja" className="font-jp text-[0.8125rem] text-ink-soft">
              {term.term_ja}
            </span>
          </span>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
            className="shrink-0 group-open:rotate-180 motion-safe:transition-transform"
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </summary>
        <div className="flex flex-col gap-2.5 border-t border-dashed border-ink/35 px-3 pt-3 pb-3.5">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <span lang="ja" className="font-jp text-2xl font-semibold">
              {term.term_ja}
            </span>
            <span className="font-mono text-[0.8125rem] text-ink-muted">
              {term.reading}
            </span>
          </div>
          <p className="text-sm leading-normal text-ink-soft">
            {term.definition_en}
          </p>
          <div className="flex flex-wrap gap-1.5">
            <span
              className={`${chipClass} border border-ink tracking-[0.08em]`}
            >
              {CATEGORY_LABELS[term.category] ?? term.category}
            </span>
            {term.term_en_uk && (
              <span
                className={`${chipClass} bg-ink tracking-[0.04em] text-white`}
              >
                UK: {term.term_en_uk}
              </span>
            )}
          </div>
        </div>
      </details>
    </li>
  );
}
