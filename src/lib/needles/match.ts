/** A sizing system shown as a column of the needle chart. */
export type NeedleSystem = "mm" | "us" | "uk" | "jp";

/** One row of `src/data/needles.json`; `null` means "no size at this mm". */
export type NeedleRow = {
  mm: number;
  us: string | null;
  uk: string | null;
  jp: string | null;
};

/** How a size in another system relates to the selected one. */
export type MatchKind = "same" | "closest";

/** A sizing system other than mm, which every row has. */
export type NamedSystem = Exclude<NeedleSystem, "mm">;

/** The matching sizes in one other system. */
export type SystemMatch = {
  system: NamedSystem;
  kind: MatchKind;
  /** Row indexes; more than one only when two sizes are equally close. */
  rows: number[];
};

/** Columns in display order. */
export const NEEDLE_SYSTEMS: readonly NeedleSystem[] = ["mm", "us", "uk", "jp"];

// mm values are decimals such as 2.1, so differences are not exact in
// floating point (4.5 - 4.2 !== 0.3). Treat values this close as equal.
const EPSILON = 1e-9;

/** The systems compared against the selected mm value, in display order. */
export const NAMED_SYSTEMS: readonly NamedSystem[] = ["us", "uk", "jp"];

/**
 * Finds the same or closest size in the US, UK and Japanese systems (F1-2).
 * "Same" means a size with exactly the selected mm value. When there is none,
 * "closest" is the size with the smallest mm difference; on a tie both are
 * kept, since neither is a better answer.
 * @param rows - The chart rows, sorted by mm.
 * @param selected - Index of the selected row (one mm value).
 * @returns One entry per system, in the order of `NAMED_SYSTEMS`.
 * @example
 * // 4.5 mm is US 7, UK 7 and Japanese No. 8:
 * // findMatches(rows, indexOf4_5mm)
 * // → [{ system: "us", kind: "same", rows: [indexOf4_5mm] }, ...]
 */
export function findMatches(
  rows: readonly NeedleRow[],
  selected: number,
): SystemMatch[] {
  const target = rows[selected].mm;
  const matches: SystemMatch[] = [];

  for (const system of NAMED_SYSTEMS) {
    let best = Infinity;
    let bestRows: number[] = [];
    rows.forEach((row, index) => {
      if (row[system] === null) return;
      const diff = Math.abs(row.mm - target);
      if (diff < best - EPSILON) {
        best = diff;
        bestRows = [index];
      } else if (Math.abs(diff - best) < EPSILON) {
        bestRows.push(index);
      }
    });

    if (bestRows.length > 0) {
      matches.push({
        system,
        kind: best < EPSILON ? "same" : "closest",
        rows: bestRows,
      });
    }
  }
  return matches;
}

const mmFormat = new Intl.NumberFormat("en", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 2,
});

// Differences such as 4.2 - 4.5 come out as -0.2999999999999998, so they are
// rounded to two decimals. signDisplay adds "+" or "-"; 0 never occurs here.
const diffFormat = new Intl.NumberFormat("en", {
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
});

/**
 * Formats a diameter, e.g. 2 → "2.0", 2.25 → "2.25".
 * @param mm - The diameter in millimeters.
 * @returns The number without a unit.
 */
export function formatMm(mm: number): string {
  return mmFormat.format(mm);
}

/**
 * Formats the difference between two diameters with its sign (F1-3).
 * @param mm - The size being compared.
 * @param from - The selected size.
 * @returns For example "−0.3" or "+0.25", with a real minus sign.
 */
export function formatMmDiff(mm: number, from: number): string {
  return diffFormat.format(mm - from).replace("-", "−");
}

/**
 * Formats the value shown in a chart cell, without the system name: "4.5",
 * "7", or "No. 8" for Japanese sizes.
 * @param row - The row that holds the size.
 * @param system - The column.
 * @returns The cell text, or null when the row has no size in that system.
 */
export function formatNeedleCell(
  row: NeedleRow,
  system: NeedleSystem,
): string | null {
  if (system === "mm") return formatMm(row.mm);
  const value = row[system];
  if (value === null) return null;
  return system === "jp" ? `No. ${value}` : value;
}
