import Link from "next/link";
import { connection } from "next/server";
import { AccountMenu } from "@/components/account/AccountMenu";
import { createSupabaseServerClient } from "@/lib/supabase/supabaseServer";

/**
 * The top-right corner of a public page: the account button when signed in,
 * a "Sign in" link when signed out. Render it inside `<Suspense>`, since it
 * reads the session on each request.
 */
export async function AccountSlot() {
  // getUser() reads Date.now() to check the token's expiry. connection()
  // marks this component as request-time, so it is not prerendered.
  await connection();
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user?.email) return <AccountMenu email={user.email} />;

  return (
    <Link
      href="/login"
      className="-my-1.5 flex h-9 items-center gap-1.5 rounded-[2px] border-[1.5px] border-ink bg-field px-3 font-mono text-xs font-semibold tracking-[0.08em] text-ink uppercase shadow-[2px_2px_0_var(--color-ink)] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M9 4H5v16h4M14 8l4 4-4 4M18 12H8" />
      </svg>
      Sign in
    </Link>
  );
}
