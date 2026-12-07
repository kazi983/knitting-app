import dictionary from "@/data/knitting-dictionary.json";

/** One entry of the Japanese–English knitting dictionary (F3). */
export type Term = {
  id: string;
  category: string;
  term_en: string;
  /** UK term, only when it differs from the US term. */
  term_en_uk: string | null;
  abbr: string | null;
  term_ja: string;
  /** Romaji reading of `term_ja`. */
  reading: string;
  definition_en: string;
  definition_ja: string;
};

/** Every term, in the order of the JSON file. */
export const TERMS: readonly Term[] = dictionary;

/**
 * Brings a string to the form used for matching: NFKC turns full-width
 * letters and digits into ASCII ("ｋ２ｔｏｇ" → "k2tog"), lowercase ignores
 * case, and dropping whitespace and hyphens lets "k2 tog" match "k2tog" and
 * "omoteme" match "omote-me".
 * @param text - Any text.
 * @returns The normalized text.
 */
export function normalizeForSearch(text: string) {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s-]+/g, "");
}

// Computed once when the module loads, not on every keystroke. Each field
// stays separate so that a match never spans two fields.
const searchFields = TERMS.map((term) =>
  [term.term_en, term.term_en_uk, term.abbr, term.term_ja, term.reading]
    .filter((field) => field !== null)
    .map(normalizeForSearch),
);

/**
 * Finds the terms whose English (US or UK) term, abbreviation, Japanese term
 * or reading contains the query (partial match).
 * @param query - The text the user typed.
 * @returns Matching terms in dictionary order; all terms for an empty query.
 */
export function searchTerms(query: string): readonly Term[] {
  const needle = normalizeForSearch(query);
  if (needle === "") return TERMS;
  return TERMS.filter((_, i) =>
    searchFields[i].some((field) => field.includes(needle)),
  );
}
