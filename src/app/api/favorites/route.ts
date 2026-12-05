import { createSupabaseAdminClient } from "@/lib/supabase/supabaseAdmin";
import { FavoriteInput } from "@/lib/schema/favorites";
import { TABLE_NAME_FAVORITES } from "@/lib/const/constants";
import { z } from "zod";

// https://nextjs.org/docs/app/api-reference/file-conventions/route

/**
 * Lists all favorites, newest first.
 * @returns A JSON array of favorites, or a 500 error.
 */
export async function GET() {
  const supabase = createSupabaseAdminClient();

  const { data, error } = await supabase
    .from(TABLE_NAME_FAVORITES)
    .select("id, title, url, type, notes, created_at")
    .order("created_at", { ascending: false });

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
 * Creates a favorite from the JSON body after validating it.
 * @param request - The request whose JSON body holds `title`, `url`, `type`
 *   and optional `notes`.
 * @returns 201 when the favorite is saved, 400 when the body is invalid, or a
 *   500 error.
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
        details: z.flattenError(parsed.error).fieldErrors,
      },
      { status: 400 },
    );
  }

  const { title, url, type, notes } = parsed.data;

  const supabase = createSupabaseAdminClient();

  const { error } = await supabase
    .from(TABLE_NAME_FAVORITES)
    .insert({ title, url, type, notes });

  if (error) {
    console.error(error);
    return Response.json(
      { error: "Failed to create favorite." },
      { status: 500 },
    );
  }

  return Response.json({ success: true }, { status: 201 });
}
