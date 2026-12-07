import type { Metadata } from "next";
import { type DataSource, DataSources } from "@/components/charts/DataSources";
import {
  YarnWeightList,
  type YarnWeightRow,
} from "@/components/yarn/YarnWeightList";
import yarnWeights from "@/data/yarn-weights.json";

// The annotation makes the build fail if the JSON stops matching the types.
const chart: { sources: DataSource[]; rows: YarnWeightRow[] } = yarnWeights;

export const metadata: Metadata = { title: "Yarn weights" };

/**
 * Yarn weight chart (F2): Craft Yarn Council categories 0–7 with US, UK and
 * Japanese names and guideline needle sizes and gauge.
 */
export default function YarnPage() {
  return (
    <main className="mx-auto w-full max-w-xl">
      <header className="px-5 pb-3">
        <h1 className="border-b-2 border-ink pb-3 text-[2.125rem] leading-none font-bold tracking-tight">
          Yarn weights
        </h1>
      </header>

      <div className="px-5 pt-0.5 pb-5">
        <YarnWeightList rows={chart.rows} />
        <DataSources
          sources={chart.sources}
          note="Every value is a guideline: categories do not match exactly across countries or brands, so follow the gauge in your pattern. Japanese names are approximate, matched by the needle sizes Tulip suggests for them."
        />
      </div>
    </main>
  );
}
