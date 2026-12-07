import { type DBSchema, openDB } from "idb";
import { z } from "zod";

/** Phase 0 has one counter, stored under this id. */
const COUNTER_ID = "default";

export const Counter = z.object({
  rows: z.number().int().nonnegative(),
  stitches: z.number().int().nonnegative(),
});
export type Counter = z.infer<typeof Counter>;

export const EMPTY_COUNTER: Counter = { rows: 0, stitches: 0 };

type CounterRecord = Counter & { id: string; updatedAt: number };

interface KnittingDB extends DBSchema {
  counters: { key: string; value: CounterRecord };
}

let dbPromise: ReturnType<typeof openDB<KnittingDB>> | null = null;

/**
 * Opens the app's IndexedDB database once, creating the store on first use.
 * Reusing one connection keeps saves in call order: IndexedDB runs readwrite
 * transactions on the same store in the order they were created.
 * Browser only: IndexedDB does not exist on the server.
 * @returns The open database.
 */
function openCounterDB() {
  dbPromise ??= openDB<KnittingDB>("knitting-app", 1, {
    upgrade(db) {
      db.createObjectStore("counters", { keyPath: "id" });
    },
  });
  return dbPromise;
}

/**
 * Reads the saved counter.
 * @returns The saved counts, or zero counts when nothing is saved yet or the
 *   saved record does not have the expected shape.
 */
export async function loadCounter(): Promise<Counter> {
  const db = await openCounterDB();
  const record = await db.get("counters", COUNTER_ID);
  if (record === undefined) return EMPTY_COUNTER;

  const parsed = Counter.safeParse(record);
  if (!parsed.success) {
    console.warn("Ignoring a saved counter with an unexpected shape.", record);
    return EMPTY_COUNTER;
  }
  return parsed.data;
}

/**
 * Saves the counter, replacing the previous record.
 * @param counter - The counts to save.
 */
export async function saveCounter(counter: Counter): Promise<void> {
  const db = await openCounterDB();
  await db.put("counters", {
    id: COUNTER_ID,
    ...counter,
    updatedAt: Date.now(),
  });
}
