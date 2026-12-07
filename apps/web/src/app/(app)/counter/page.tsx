import type { Metadata } from "next";
import { PageTitle } from "@/components/PageTitle";
import { Counter } from "@/components/counter/Counter";

export const metadata: Metadata = {
  title: "Counter",
};

/** Row/stitch counter page (F4). Public: the counts never leave the device. */
export default function CounterPage() {
  return (
    // gap-3 plus the title's own pb-3 keeps the 24 px space under the title.
    <main className="mx-auto flex w-full max-w-md flex-col gap-3 px-5 pb-10">
      <PageTitle>Counter</PageTitle>
      <Counter />
    </main>
  );
}
