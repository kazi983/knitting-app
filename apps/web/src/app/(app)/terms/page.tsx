import type { Metadata } from "next";
import { PageTitle } from "@/components/PageTitle";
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
    <main className="mx-auto flex w-full max-w-xl flex-col px-5 pb-5">
      {/* TermSearch sticks the title with the search box as one block. */}
      <TermSearch
        heading={
          <div className="pb-3">
            <PageTitle sticky={false}>Knitting terms</PageTitle>
          </div>
        }
      />
    </main>
  );
}
