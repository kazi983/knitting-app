import type { NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/supabaseServer";
import { FavoriteInput, FavoriteListQuery } from "@/lib/schema/favorites";
import { FAVORITE_COLUMNS, TABLE_NAME_FAVORITES } from "@/lib/const/constants";
import { z } from "zod";

// https://nextjs.org/docs/app/api-reference/file-conventions/route

/**
 * Lists the signed-in user's favorites, newest first, filtered by the query
 * string: `q` (part of the title), `type`, `tag` and `status`.
 * @param request - The incoming request; only its query string is read.
 * @returns 200 with a JSON array of favorites, 400 for an invalid query, 401
 *   when not signed in, or a 500 error.
 */
export async function GET(request: NextRequest) {
  // Treat "?type=" like a missing parameter, so a form with empty fields works.
  const params = Object.fromEntries(
    [...request.nextUrl.searchParams].filter(([, value]) => value !== ""),
  );
  const parsed = FavoriteListQuery.safeParse(params);
  if (!parsed.success) {
    return Response.json(
      {
        error: "Invalid query.",
        details: z.flattenError(parsed.error),
      },
      { status: 400 },
    );
  }

  // Acts as the signed-in user, so Row Level Security limits the rows.
  const supabase = await createSupabaseServerClient();

  // getUser() asks the Auth server to validate the token; getSession() would
  // only trust the cookie.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return Response.json({ error: "Not signed in." }, { status: 401 });
  }

  const { q, type, tag, status } = parsed.data;

  // RLS already hides other users' rows; filtering by user_id as well lets
  // Postgres use the (user_id, created_at) index.
  let query = supabase
    .from(TABLE_NAME_FAVORITES)
    .select(FAVORITE_COLUMNS)
    .eq("user_id", user.id);

  if (q) {
    query = query.ilike("title", `%${escapeLikePattern(q)}%`);
  }
  if (type) {
    query = query.eq("type", type);
  }
  if (tag) {
    query = query.contains("tags", [tag]);
  }
  if (status) {
    query = query.eq("status", status);
  }

  const { data, error } = await query.order("created_at", {
    ascending: false,
  });

  if (error) {
    console.error(error);
    return Response.json(
      { error: "Failed to get favorites." },
      { status: 500 },
    );
  }

  return Response.json(data, { status: 200 });
}

/**
 * Creates a favorite owned by the signed-in user from the JSON body.
 * @param request - The request whose JSON body holds `title`, `url`, `type`
 *   and optional `thumbnail_url`, `tags`, `status` and `notes`.
 * @returns 201 with the created favorite, 400 when the body is invalid, 401
 *   when not signed in, or a 500 error.
 */
export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = FavoriteInput.safeParse(json);
  if (!parsed.success) {
    return Response.json(
      {
        error: `Invalid input.`,
        details: z.flattenError(parsed.error),
      },
      { status: 400 },
    );
  }

  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return Response.json({ error: "Not signed in." }, { status: 401 });
  }

  // user_id is not sent: its column default, auth.uid(), takes it from the
  // session's JWT, and the insert policy rejects any other owner.
  const { data, error } = await supabase
    .from(TABLE_NAME_FAVORITES)
    .insert(parsed.data)
    .select(FAVORITE_COLUMNS)
    .single();

  if (error) {
    console.error(error);
    return Response.json(
      { error: "Failed to create favorite." },
      { status: 500 },
    );
  }

  return Response.json(data, { status: 201 });
}

/**
 * Escapes the LIKE wildcards in user input, so `%` and `_` match themselves.
 * @param text - The raw search keyword.
 * @returns The keyword with `\`, `%` and `_` escaped by a backslash.
 */
function escapeLikePattern(text: string) {
  return text.replace(/[\\%_]/g, "\\$&");
}
