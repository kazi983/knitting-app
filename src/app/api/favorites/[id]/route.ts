import { createSupabaseAdminClient } from "@/lib/supabase/supabaseAdmin";
import { TABLE_NAME_FAVORITES } from "@/lib/const/constants";
import { FavoriteId } from "@/lib/schema/favorites";
import { z } from "zod";

/**
 * Deletes the favorite whose ID is in the URL.
 * @param _request - The incoming request. Unused; the ID comes from the URL.
 * @param context - The route context.
 * @param context.params - A promise of the dynamic route segments, with `id`
 *   as the favorite's ID.
 * @returns 204 when deleted, 400 for an invalid ID, 404 when it does not exist, or a 500 error.
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const parsed = FavoriteId.safeParse(await params);
  if (!parsed.success) {
    return Response.json(
      {
        error: `Invalid input.`,
        details: z.flattenError(parsed.error).fieldErrors,
      },
      { status: 400 },
    );
  }

  const { id } = parsed.data;

  const supabase = createSupabaseAdminClient();

  const { count, error } = await supabase
    .from(TABLE_NAME_FAVORITES)
    .delete({ count: "exact" })
    .eq("id", id);

  if (error) {
    console.error(error);
    return Response.json(
      { error: "Failed to delete favorite." },
      { status: 500 },
    );
  }

  if (count === 0) {
    return Response.json({ error: "Favorite doesn't exist." }, { status: 404 });
  }

  return new Response(null, { status: 204 });
}
