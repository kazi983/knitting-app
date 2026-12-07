import type { Metadata } from "next";
import { Suspense } from "react";
import { FavoriteDetail } from "@/components/favorites/FavoriteDetail";

export const metadata: Metadata = {
  title: "Favorite",
};

/**
 * Detail page. The ID is known only at request time, so the whole view
 * streams in inside `<Suspense>`.
 */
export default function FavoritePage() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col">
      <Suspense
        fallback={
          <p className="px-5 pt-7 font-mono text-xs text-ink-muted">Loading…</p>
        }
      >
        <FavoriteDetail />
      </Suspense>
    </div>
  );
}
