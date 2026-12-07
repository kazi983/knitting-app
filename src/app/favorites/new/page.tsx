import type { Metadata } from "next";
import Link from "next/link";
import { FavoriteForm } from "@/components/favorites/FavoriteForm";

export const metadata: Metadata = {
  title: "Add a favorite",
};

/** Create page: the empty favorites form. */
export default function NewFavoritePage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-5 px-5 pt-7 pb-8">
      <Link
        href="/"
        className="self-start font-mono text-xs font-semibold tracking-widest uppercase underline-offset-3 hover:underline"
      >
        ← Favorites
      </Link>
      <h1 className="border-b-2 border-ink pb-3 text-[1.75rem] leading-none font-bold tracking-tight">
        Add a favorite
      </h1>
      <FavoriteForm />
    </main>
  );
}
