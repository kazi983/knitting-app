import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

/** Pages anyone can open. Every other page needs a signed-in user. */
const PUBLIC_PATHS = ["/login", "/needles", "/yarn", "/terms", "/counter"];

/**
 * Refreshes the Supabase session on each request and keeps signed-out
 * visitors away from protected pages.
 * @param request - The incoming request.
 * @returns The response, carrying refreshed auth cookies.
 */
export async function proxy(request: NextRequest) {
  // The "continue" response; refreshed auth cookies are attached to it.
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },

        // Write to the request so later Server Components see the new token,
        // and to the response so the browser stores it.
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );

          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Do not put code between createServerClient and getUser: it refreshes the session.

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  if (!user && !isPublicPath(pathname)) {
    return redirectWithCookies(request, "/login", supabaseResponse);
  }
  if (user && pathname === "/login") {
    return redirectWithCookies(request, "/", supabaseResponse);
  }

  return supabaseResponse;
}

function isPublicPath(pathname: string) {
  // Match "/needles" and "/needles/...", but not "/needlesXYZ".
  return PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

function redirectWithCookies(
  request: NextRequest,
  path: string,
  from: NextResponse,
) {
  const response = NextResponse.redirect(new URL(path, request.url));
  from.cookies.getAll().forEach((cookie) => response.cookies.set(cookie));
  return response;
}

export const config = {
  matcher: [
    // Skip API routes (they return 401 themselves and must not redirect the
    // extension's bearer-token requests to /login), Next.js assets and images.
    "/((?!api|_next/static|_next/image|favicon.ico|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
