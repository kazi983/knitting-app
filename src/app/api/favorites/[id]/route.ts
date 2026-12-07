import { createSupabaseServerClient } from "@/lib/supabase/supabaseServer";
import { FAVORITE_COLUMNS, TABLE_NAME_FAVORITES } from "@/lib/const/constants";
import { FavoriteId, FavoritePatch } from "@/lib/schema/favorites";
import { z } from "zod";

/**
 * Gets one of the signed-in user's favorites by the ID in the URL.
 * @param _request - The incoming request. Unused; the ID comes from the URL.
 * @param context - The route context.
 * @param context.params - A promise of the dynamic route segments, with `id`
 *   as the favorite's ID.
 * @returns 200 with the favorite, 400 for an invalid ID, 401 when not signed
 *   in, 404 when the user has no favorite with that ID, or a 500 error.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const parsed = FavoriteId.safeParse(await params);
  if (!parsed.success) {
    return Response.json(
      {
        error: "Invalid input.",
        details: z.flattenError(parsed.error),
      },
      { status: 400 },
    );
  }

  const { id } = parsed.data;

  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return Response.json({ error: "Not signed in." }, { status: 401 });
  }

  const { data, error } = await supabase
    .from(TABLE_NAME_FAVORITES)
    .select(FAVORITE_COLUMNS)
    .eq("user_id", user.id)
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error(error);
    return Response.json({ error: "Failed to get favorite." }, { status: 500 });
  }

  if (data === null) {
    return Response.json({ error: "Favorite not found." }, { status: 404 });
  }

  return Response.json(data, { status: 200 });
}

/**
 * Updates some fields of one of the signed-in user's favorites. Fields left
 * out of the body keep their current values.
 * @param request - The request whose JSON body holds one or more of `title`,
 *   `url`, `type`, `thumbnail_url`, `tags`, `status` and `notes`.
 * @param context - The route context.
 * @param context.params - A promise of the dynamic route segments, with `id`
 *   as the favorite's ID.
 * @returns 200 with the updated favorite, 400 when the body or the ID is
 *   invalid, 401 when not signed in, 404 when the user has no favorite with
 *   that ID, or a 500 error.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsedReq = FavoritePatch.safeParse(json);
  if (!parsedReq.success) {
    return Response.json(
      {
        error: "Invalid input.",
        details: z.flattenError(parsedReq.error),
      },
      { status: 400 },
    );
  }

  const parsedParam = FavoriteId.safeParse(await params);
  if (!parsedParam.success) {
    return Response.json(
      {
        error: "Invalid input.",
        details: z.flattenError(parsedParam.error),
      },
      { status: 400 },
    );
  }

  const { id } = parsedParam.data;

  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return Response.json({ error: "Not signed in." }, { status: 401 });
  }

  const { data, error } = await supabase
    .from(TABLE_NAME_FAVORITES)
    .update(parsedReq.data)
    .eq("user_id", user.id)
    .eq("id", id)
    .select(FAVORITE_COLUMNS)
    .maybeSingle();

  if (error) {
    console.error(error);
    return Response.json(
      { error: "Failed to update favorite." },
      { status: 500 },
    );
  }

  if (data === null) {
    return Response.json({ error: "Favorite not found." }, { status: 404 });
  }

  return Response.json(data, { status: 200 });
}

/**
 * Deletes one of the signed-in user's favorites by the ID in the URL.
 * @param _request - The incoming request. Unused; the ID comes from the URL.
 * @param context - The route context.
 * @param context.params - A promise of the dynamic route segments, with `id`
 *   as the favorite's ID.
 * @returns 204 when deleted, 400 for an invalid ID, 401 when not signed in,
 *   404 when the user has no favorite with that ID, or a 500 error.
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const parsed = FavoriteId.safeParse(await params);
  if (!parsed.success) {
    return Response.json(
      {
        error: "Invalid input.",
        details: z.flattenError(parsed.error),
      },
      { status: 400 },
    );
  }

  const { id } = parsed.data;

  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return Response.json({ error: "Not signed in." }, { status: 401 });
  }

  const { count, error } = await supabase
    .from(TABLE_NAME_FAVORITES)
    .delete({ count: "exact" })
    .eq("user_id", user.id)
    .eq("id", id);

  if (error) {
    console.error(error);
    return Response.json(
      { error: "Failed to delete favorite." },
      { status: 500 },
    );
  }

  if (count === 0) {
    return Response.json({ error: "Favorite not found." }, { status: 404 });
  }

  return new Response(null, { status: 204 });
}
