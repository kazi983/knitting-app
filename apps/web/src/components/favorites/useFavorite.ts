"use client";

import { useEffect, useState } from "react";
import { type Favorite, readApiError } from "@/lib/favorites/favorite";

/** What `useFavorite` returns while loading, on success, or on failure. */
export type FavoriteState =
  | { status: "loading" }
  | { status: "ready"; favorite: Favorite }
  | { status: "not-found" }
  | { status: "error"; message: string };

type Result = { id: string } & Exclude<FavoriteState, { status: "loading" }>;

/**
 * Loads one favorite through `GET /api/favorites/[id]`.
 * @param id - The ID from the URL (not validated here; the API answers 400).
 * @returns The loading state, the favorite, "not-found" (404, also for
 *   another user's ID), or an error message.
 */
export function useFavorite(id: string): FavoriteState {
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(`/api/favorites/${id}`, {
          signal: controller.signal,
        });
        if (response.status === 404 || response.status === 400) {
          setResult({ id, status: "not-found" });
        } else if (!response.ok) {
          setResult({
            id,
            status: "error",
            message: await readApiError(response),
          });
        } else {
          const favorite = (await response.json()) as Favorite;
          setResult({ id, status: "ready", favorite });
        }
      } catch {
        if (!controller.signal.aborted) {
          setResult({ id, status: "error", message: "Network error." });
        }
      }
    }
    void load();
    return () => controller.abort();
  }, [id]);

  // A result for another ID is stale (the user moved to another favorite).
  return result?.id === id ? result : { status: "loading" };
}
