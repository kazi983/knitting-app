import { connection } from "next/server";
import { Suspense } from "react";
import { AccountMenu } from "@/components/account/AccountMenu";
import { createSupabaseServerClient } from "@/lib/supabase/supabaseServer";

/**
 * Reads the signed-in user on each request and shows the account button.
 * @returns The account button, or nothing when no user is signed in.
 */
async function AccountSlot() {
  // getUser() reads Date.now() inside @supabase/auth-js to check the token's
  // expiry. connection() marks this component as request-time first, so
  // Next.js does not try to prerender it into the App Shell.
  await connection();
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return user?.email ? <AccountMenu email={user.email} /> : null;
}

/**
 * Home page: the favorites list (F5). The proxy sends signed-out visitors to
 * /login, so a user is expected here.
 * @returns The page.
 */
export default function Home() {
  return (
    <main>
      <header className="flex flex-col gap-3.5 px-5 pt-7 pb-3.5">
        <div className="flex items-center justify-end">
          {/* The fallback keeps the button's height so the header does not
              shift when it streams in. */}
          <Suspense fallback={<div className="h-6" />}>
            <AccountSlot />
          </Suspense>
        </div>
        <h1 className="border-b-2 border-ink pb-3 text-[2.125rem] leading-none font-bold tracking-tight">
          Favorites
        </h1>
      </header>
    </main>
  );
}
