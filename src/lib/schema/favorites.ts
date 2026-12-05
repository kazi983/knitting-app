import { z } from "zod";

export const FavoriteInput = z.object({
  title: z.string().trim().min(1).max(200),
  url: z.url({ protocol: /^https?$/ }),
  type: z.enum(["video", "pattern"]),
  notes: z.string().max(2000).optional(),
});
export type FavoriteInputType = z.infer<typeof FavoriteInput>;

export const FavoriteId = z.object({
  id: z.coerce.number().int().positive(),
});
export type FavoriteId = z.infer<typeof FavoriteId>;
