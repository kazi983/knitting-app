import type { Metadata } from "next";
import { Counter } from "@/components/counter/Counter";

export const metadata: Metadata = {
  title: "Counter",
};

/** Row/stitch counter page (F4). Public: the counts never leave the device. */
export default function CounterPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-6 px-5 pb-10">
      <h1 className="border-b-2 border-ink pb-3 text-[2.125rem] leading-none font-bold tracking-tight">
        Counter
      </h1>
      <Counter />
    </main>
  );
}
