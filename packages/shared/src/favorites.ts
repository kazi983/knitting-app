// Favorites data shared by the web app (API validation, forms) and the
// Chrome extension (save form). One schema, so both reject the same input.

import { z } from "zod";

const HttpUrl = z.url({ protocol: /^https?$/ });

const TagName = z.string().trim().toLowerCase().min(1).max(30);

const Tags = z
  .array(TagName)
  .max(10)
  .refine((tags) => new Set(tags).size === tags.length, {
    message: "Tags must be unique.",
  });

export const FAVORITE_TYPES = ["video", "pattern", "article", "other"] as const;

export const FAVORITE_STATUSES = ["trying", "done"] as const;

export const FavoriteInput = z.object({
  title: z.string().trim().min(1).max(200),
  url: HttpUrl,
  type: z.enum(FAVORITE_TYPES),
  thumbnail_url: HttpUrl.optional(),
  tags: Tags.optional(),
  status: z.enum(FAVORITE_STATUSES).optional(),
  notes: z.string().max(2000).optional(),
});
export type FavoriteInput = z.infer<typeof FavoriteInput>;

export const FavoritePatch = FavoriteInput.extend({
  thumbnail_url: HttpUrl.nullable(),
  tags: Tags.nullable().transform((tags) => tags ?? []),
  status: z.enum(FAVORITE_STATUSES).nullable(),
  notes: z.string().max(2000).nullable(),
})
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "No field is set.",
  });
export type FavoritePatch = z.infer<typeof FavoritePatch>;

export const FavoriteListQuery = z.object({
  q: z.string().trim().max(200).optional(),
  type: z.enum(FAVORITE_TYPES).optional(),
  tag: TagName.optional(),
  status: z.enum(FAVORITE_STATUSES).optional(),
});
export type FavoriteListQuery = z.infer<typeof FavoriteListQuery>;

export const FavoriteId = z.object({
  id: z.coerce.number().int().positive(),
});

export type FavoriteId = z.infer<typeof FavoriteId>;

export type FavoriteType = (typeof FAVORITE_TYPES)[number];
export type FavoriteStatus = (typeof FAVORITE_STATUSES)[number];

/** Labels shown in the UI; the database stores neutral codes. */
export const TYPE_LABELS: Record<FavoriteType, string> = {
  video: "Video",
  pattern: "Pattern",
  article: "Article",
  other: "Other",
};

/** Labels for `status`; `null` (just saved) has no label. */
export const STATUS_LABELS: Record<FavoriteStatus, string> = {
  trying: "On the needles",
  done: "Done",
};

/**
 * Splits "Lace, socks, lace" into ["lace", "socks"]: trimmed, lowercased and
 * without duplicates, as the API stores them.
 * @param text - Comma-separated tags.
 * @returns The tags.
 */
export function parseTags(text: string): string[] {
  const tags = text
    .split(",")
    .map((tag) => tag.trim().toLowerCase())
    .filter(Boolean);
  return [...new Set(tags)];
}

/** The query of `GET /api/metadata` (F5-5 URL auto-fill). */
export const MetadataQuery = z.object({ url: HttpUrl });
export type MetadataQuery = z.infer<typeof MetadataQuery>;
