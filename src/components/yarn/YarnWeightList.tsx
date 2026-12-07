import Link from "next/link";

/** A numeric range; `null` on one end means "or fewer" / "or larger". */
type Range = { min: number | null; max: number | null };

/** One Craft Yarn Council category from `src/data/yarn-weights.json`. */
export type YarnWeightRow = {
  category: number;
  name: string;
  us: string[];
  uk: string[];
  jp: string[];
  needleMm: Range;
  stitchesPer10cm: Range;
};

type Props = {
  /** One row per category, 0 to 7. */
  rows: readonly YarnWeightRow[];
};

/**
 * Formats a needle range, e.g. "4.5–5.5 mm" or "12.75 mm +".
 * @param range - The range in mm.
 * @returns The range as text.
 */
function formatNeedles(range: Range) {
  if (range.max === null) return `${range.min} mm +`;
  return `${range.min}–${range.max} mm`;
}

/**
 * Formats a gauge range, e.g. "16–20" or "6 or fewer".
 * @param range - Stitches per 10 cm.
 * @returns The range as text.
 */
function formatGauge(range: Range) {
  if (range.min === null) return `${range.max} or fewer`;
  return `${range.min}–${range.max}`;
}

const tileLabel =
  "font-mono text-[0.625rem] font-semibold tracking-[0.1em] text-ink-muted uppercase";

const tileValue = "font-mono text-sm font-semibold";

/**
 * The yarn weight chart (F2-1, F2-2) as one card per Craft Yarn Council
 * category. Each card is a `<details>` element: the summary shows the names,
 * and opening it shows the guideline needle sizes and gauge. Several cards
 * can be open at once, to compare categories.
 */
export function YarnWeightList({ rows }: Props) {
  return (
    <div className="flex flex-col gap-2.5 pt-1">
      {rows.map((row) => (
        <details
          key={row.category}
          className="rounded-[2px] border border-ink bg-field text-ink shadow-[3px_3px_0_rgb(31_42_68/0.18)] open:bg-ink open:text-white"
        >
          {/* list-none and the marker rule remove the default triangle; the
              navy card shows the open state instead. */}
          <summary className="flex cursor-pointer list-none items-center gap-3 p-3 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
            <span className="flex size-11 shrink-0 items-center justify-center border-[1.5px] border-current font-mono text-[1.375rem] font-semibold">
              <span className="sr-only">Category </span>
              {row.category}
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-[1.0625rem] leading-tight font-semibold">
                {row.us.join(" / ")}
              </span>
              <span className="text-xs opacity-85">
                UK <Names names={row.uk} separator=" / " />
              </span>
            </span>
            <span
              lang="ja"
              className="shrink-0 font-jp text-base font-semibold"
            >
              <Names names={row.jp} separator="・" />
            </span>
          </summary>

          <div className="grid grid-cols-2 gap-2 pr-3 pb-3 pl-[4.25rem]">
            <Link
              // TODO: link to suggested needle row
              href="/needles"
              className="flex flex-col gap-0.5 rounded-[2px] border-2 border-accent bg-field px-2.5 py-2 text-ink shadow-[3px_3px_0_var(--color-accent)] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span className={tileLabel}>Needles</span>
              <span className={tileValue}>{formatNeedles(row.needleMm)}</span>
            </Link>
            <div className="flex flex-col gap-0.5 rounded-[2px] bg-field px-2.5 py-2 text-ink">
              <span className={tileLabel}>Sts / 10 cm</span>
              <span className={tileValue}>
                {formatGauge(row.stitchesPer10cm)}
              </span>
            </div>
          </div>
        </details>
      ))}
    </div>
  );
}

type NamesProps = {
  names: readonly string[];
  separator: string;
};

/** Names joined by `separator`, or "—" (read as "none") when there are none. */
function Names({ names, separator }: NamesProps) {
  if (names.length > 0) return names.join(separator);
  return (
    <>
      <span aria-hidden="true">—</span>
      <span className="sr-only">none</span>
    </>
  );
}
