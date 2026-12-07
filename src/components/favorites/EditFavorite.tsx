"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { FavoriteForm } from "./FavoriteForm";
import { useFavorite } from "./useFavorite";

/**
 * Loads the favorite in the URL and shows the edit form prefilled with it.
 * Reads `useParams`, so render it inside `<Suspense>`.
 */
export function EditFavorite() {
  const { id } = useParams<{ id: string }>();
  const state = useFavorite(id);

  switch (state.status) {
    case "loading":
      return (
        <p role="status" className="font-mono text-xs text-ink-muted">
          Loading…
        </p>
      );
    case "not-found":
      return (
        <p className="text-[0.9375rem]">
          This favorite does not exist or was deleted.{" "}
          <Link href="/" className="underline underline-offset-3">
            Back to favorites
          </Link>
        </p>
      );
    case "error":
      return (
        <p role="alert" className="text-sm text-accent">
          Error: {state.message}
        </p>
      );
    case "ready":
      return <FavoriteForm favorite={state.favorite} />;
  }
}
