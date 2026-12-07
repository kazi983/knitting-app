import type { Metadata } from "next";
import { TermSearch } from "@/components/terms/TermSearch";

export const metadata: Metadata = {
  title: "Knitting terms",
};

/**
 * Japanese–English knitting dictionary (F3). The search is a Client
 * Component; this page stays on the server.
 */
export default function TermsPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-3 px-5 pb-5">
      <h1 className="border-b-2 border-ink pb-3 text-[2.125rem] leading-none font-bold tracking-tight">
        Knitting terms
      </h1>
      <TermSearch />
    </main>
  );
}
