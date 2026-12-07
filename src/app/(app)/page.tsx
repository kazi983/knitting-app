import Link from "next/link";
import { Suspense } from "react";
import FavoriteCards from "@/components/favorites/FavoriteCards";
import { primaryButton } from "@/components/favorites/classNames";

/**
 * Home page: the favorites list (F5). The proxy sends signed-out visitors to
 * /login, so a user is expected here.
 * @returns The page.
 */
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col">
      {/* The account row is in the (app) layout's site header. */}
      <header className="px-5 pb-3.5">
        <div className="flex items-end justify-between gap-3 border-b-2 border-ink pb-3">
          <h1 className="text-[2.125rem] leading-none font-bold tracking-tight">
            Favorites
          </h1>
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
        </div>
      </header>
      {/* FavoriteCards reads the search params, which are known only at
          request time; the header above stays in the prerendered shell. */}
      <Suspense
        fallback={
          <p className="px-5 font-mono text-xs text-ink-muted">Loading…</p>
        }
      >
        <FavoriteCards />
      </Suspense>
    </main>
  );
}
