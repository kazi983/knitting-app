import type { Metadata } from "next";
import { Suspense } from "react";
import { EditFavorite } from "@/components/favorites/EditFavorite";

export const metadata: Metadata = {
  title: "Edit favorite",
};

/**
 * Edit page. The ID is known only at request time, so the part that reads it
 * streams in inside `<Suspense>`; the heading is in the prerendered shell.
 */
export default function EditFavoritePage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-5 px-5 pt-7 pb-8">
      <h1 className="border-b-2 border-ink pb-3 text-[1.75rem] leading-none font-bold tracking-tight">
        Edit favorite
      </h1>
      <Suspense
        fallback={<p className="font-mono text-xs text-ink-muted">Loading…</p>}
      >
        <EditFavorite />
      </Suspense>
    </main>
  );
}
