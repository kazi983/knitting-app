import type { Metadata } from "next";
import { type DataSource, DataSources } from "@/components/charts/DataSources";
import { NeedleTable } from "@/components/needles/NeedleTable";
import needles from "@/data/needles.json";
import type { NeedleRow } from "@/lib/needles/match";

// The annotation makes the build fail if the JSON stops matching the types.
const chart: { sources: DataSource[]; rows: NeedleRow[] } = needles;

export const metadata: Metadata = { title: "Needle sizes" };

/**
 * Needle size chart (F1): mm, US, old UK and Japanese sizes side by side.
 */
export default function NeedlesPage() {
  return (
    // The page scrolls as a whole; NeedleTable keeps the title, the
    // "Selected" panel and the column headers stuck below the site header.
    <main className="mx-auto w-full max-w-xl pb-5">
      <NeedleTable
        heading={
          <div className="px-5 pb-3">
            <h1 className="border-b-2 border-ink pb-3 text-[2.125rem] leading-none font-bold tracking-tight">
              Needle sizes
            </h1>
          </div>
        }
        rows={chart.rows}
        footer={
          <DataSources
            sources={chart.sources}
            note="Japanese sizes step by 0.3 mm, so many have no exact US or UK match. Sizes can vary by manufacturer; go by the mm printed on the needle."
          />
        }
      />
    </main>
  );
}
