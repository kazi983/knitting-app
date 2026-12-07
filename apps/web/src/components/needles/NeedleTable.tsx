"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  findMatches,
  formatMm,
  formatMmDiff,
  formatNeedleCell,
  type NamedSystem,
  NEEDLE_SYSTEMS,
  type NeedleRow,
  type NeedleSystem,
  type SystemMatch,
} from "@/lib/needles/match";

const COLUMN_LABELS: Record<NeedleSystem, string> = {
  mm: "mm",
  us: "US",
  uk: "UK",
  jp: "Japan",
};

/** The size selected when the page opens, as in the design. */
const INITIAL_MM = 4.5;

type Props = {
  /** The page title, kept in view with the "Selected" panel. */
  heading: ReactNode;
  /** Chart rows from `src/data/needles.json`, sorted by mm. */
  rows: readonly NeedleRow[];
  /** The source note shown at the end of the chart (F1-6). */
  footer: ReactNode;
};

/**
 * The needle size chart (F1-1) with the "Selected" panel above it. Selecting
 * a row (one mm value) shows the same or closest US, UK and Japanese sizes,
 * with the mm difference for the closest ones (F1-2, F1-3).
 *
 * The page itself scrolls. The title with the panel, then the column headers,
 * stick below the site header, so only the chart rows move.
 */
export function NeedleTable({ heading, rows, footer }: Props) {
  const [selected, setSelected] = useState(() =>
    Math.max(
      0,
      rows.findIndex((row) => row.mm === INITIAL_MM),
    ),
  );

  // The column headers stick right below the title and panel, whose height
  // depends on their content and the text size. Measure it into a CSS
  // variable; writing to the DOM directly avoids a re-render per resize.
  const rootRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = rootRef.current;
    const head = headRef.current;
    if (!root || !head) return;
    const observer = new ResizeObserver(([entry]) => {
      // Rounded up: a fractional height can leave a sub-pixel gap above the
      // column headers that the rows show through.
      const height = Math.ceil(entry.borderBoxSize[0].blockSize);
      root.style.setProperty("--needle-head", `${height}px`);
    });
    observer.observe(head);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={rootRef}>
      {/* pb-3 rather than a margin on the panel: a margin would collapse out
          of this block, leaving a gap the rows show through. */}
      <div
        ref={headRef}
        className="sticky top-app-header z-10 bg-paper-grid pb-3"
      >
        {heading}
        <SelectedPanel rows={rows} selected={selected} />
      </div>

      {/* No overflow here: a scrolling box would become the sticky
          container, and the column headers would stop following the page. */}
      {/* No top border here: it would scroll away while the column headers
          stay, so the headers draw the top line themselves (border-t). */}
      <div className="mx-5 border border-t-0 border-ink bg-field">
        <table className="w-full border-separate border-spacing-0 text-left font-mono text-[0.9375rem]">
          <caption className="sr-only">
            Knitting needle sizes by diameter in millimeters, with US, old UK
            and Japanese sizes. Select a row to compare it.
          </caption>
          <thead className="sticky top-[calc(var(--spacing-app-header)+var(--needle-head,0px))] z-[5]">
            <tr>
              {NEEDLE_SYSTEMS.map((system) => (
                <th
                  key={system}
                  scope="col"
                  className="border-t border-b-2 border-ink bg-paper px-3 py-2.5 text-[0.6875rem] font-semibold tracking-[0.1em] uppercase"
                >
                  {COLUMN_LABELS[system]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const isSelected = index === selected;
              return (
                // The whole row reacts to a tap, as in the design. Keyboard
                // and screen reader users get the button in the first cell.
                <tr
                  key={row.mm}
                  onClick={() => setSelected(index)}
                  className={`cursor-pointer ${isSelected ? "bg-ink text-white" : "hover:bg-ink/5"}`}
                >
                  {NEEDLE_SYSTEMS.map((system) =>
                    system === "mm" ? (
                      <th
                        key={system}
                        scope="row"
                        className="h-11 border-b border-ink/20 px-3 font-semibold"
                      >
                        <button
                          type="button"
                          aria-pressed={isSelected}
                          aria-label={`${formatMm(row.mm)} mm`}
                          onClick={() => setSelected(index)}
                          // scroll-mt: when Tab moves focus up the chart, the
                          // browser scrolls the button clear of the sticky
                          // headers (2.5rem is the column header row).
                          className="w-full cursor-pointer scroll-mt-[calc(var(--spacing-app-header)+var(--needle-head,0px)+2.5rem)] text-left focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-accent"
                        >
                          {formatMm(row.mm)}
                        </button>
                      </th>
                    ) : (
                      <td
                        key={system}
                        className="h-11 border-b border-ink/20 px-3"
                      >
                        <CellValue value={formatNeedleCell(row, system)} />
                      </td>
                    ),
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
        {footer}
      </div>
    </div>
  );
}

/** A size in a chart cell, or "—" (read as "none") when there is none. */
function CellValue({ value }: { value: string | null }) {
  if (value !== null) return value;
  return (
    <>
      <span aria-hidden="true">—</span>
      <span className="sr-only">none</span>
    </>
  );
}

const SYSTEM_LABELS: Record<NamedSystem, string> = {
  us: "US",
  uk: "UK",
  jp: "Japan",
};

type SelectedPanelProps = {
  rows: readonly NeedleRow[];
  selected: number;
};

/**
 * The navy "Selected" panel: the selected mm value and one card per system.
 * It is a live region, so screen readers announce each new result.
 */
function SelectedPanel({ rows, selected }: SelectedPanelProps) {
  const target = rows[selected].mm;

  return (
    <section
      aria-label="Selected size"
      aria-live="polite"
      className="mx-5 flex flex-col gap-3 rounded-[2px] bg-ink p-3.5 text-white shadow-[3px_3px_0_rgb(31_42_68/0.25)]"
    >
      <div className="flex items-baseline justify-between">
        <span className="font-mono text-[0.6875rem] tracking-[0.12em] text-white/75 uppercase">
          Selected
        </span>
        <span className="font-mono text-[1.875rem] leading-none font-semibold">
          {formatMm(target)} mm
        </span>
      </div>
      <ul className="grid grid-cols-3 gap-2">
        {findMatches(rows, selected).map((match) => (
          <MatchCard
            key={match.system}
            rows={rows}
            target={target}
            match={match}
          />
        ))}
      </ul>
    </section>
  );
}

type MatchCardProps = {
  rows: readonly NeedleRow[];
  target: number;
  match: SystemMatch;
};

/**
 * One system's answer: the same size, or "≈" the closest size with its mm
 * value and difference. A tie lists both sizes.
 */
function MatchCard({ rows, target, match }: MatchCardProps) {
  const found = match.rows.map((index) => rows[index]);
  const values = found
    .map((row) => formatNeedleCell(row, match.system))
    .join(" / ");
  const isSame = match.kind === "same";

  return (
    <li className="flex flex-col gap-0.5 rounded-[2px] bg-field px-2.5 py-2 text-ink">
      <span className="font-mono text-[0.625rem] font-semibold tracking-[0.1em] text-ink-muted uppercase">
        {SYSTEM_LABELS[match.system]}
      </span>
      <span className="font-mono text-lg font-semibold">
        {isSame ? values : `≈ ${values}`}
      </span>
      <span
        className={`text-[0.6875rem] leading-snug ${isSame ? "text-same" : "text-near"}`}
      >
        {isSame
          ? "Same size"
          : `${found.map((row) => formatMm(row.mm)).join(" / ")} mm (${found
              .map((row) => formatMmDiff(row.mm, target))
              .join(" / ")})`}
      </span>
    </li>
  );
}
