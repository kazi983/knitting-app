import Link from "next/link";
import { Suspense } from "react";
import { PageTitle } from "@/components/PageTitle";
import FavoriteCards from "@/components/favorites/FavoriteCards";
import { primaryButton } from "@/components/favorites/classNames";

/**
 * Home page: the favorites list (F5). The proxy sends signed-out visitors to
 * /login, so a user is expected here.
 * @returns The page.
 */
export default function Home() {
  return (
    // px-5 lives here, not in a wrapper around the title: a sticky element
    // only sticks within its parent, so the title's parent must be as tall as
    // the whole list. The account row is in the (app) layout's site header.
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5">
      <PageTitle
        action={
          <Link
            href="/favorites/new"
            className={`${primaryButton} h-11 text-[0.9375rem]`}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
            Add
          </Link>
        }
      >
        Favorites
      </PageTitle>
      {/* FavoriteCards reads the search params, which are known only at
          request time; the title above stays in the prerendered shell. */}
      <Suspense
        fallback={<p className="font-mono text-xs text-ink-muted">Loading…</p>}
      >
        <FavoriteCards />
      </Suspense>
    </main>
  );
}
