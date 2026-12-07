"use client";

import { useEffect, useState } from "react";
import {
  type Counter,
  EMPTY_COUNTER,
  loadCounter,
  saveCounter,
} from "@/lib/counter/counterStore";

/**
 * The row/stitch counter (F4), kept in IndexedDB on this device.
 *
 * The counts are `null` until the saved record has been read: IndexedDB does
 * not exist during server rendering, so the first render cannot know them.
 * @returns The counts, an error message, and the counter actions.
 */
export function useCounter() {
  const [counter, setCounter] = useState<Counter | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // In development, StrictMode runs this effect twice; the flag drops the
    // result of the first run.
    let ignore = false;
    loadCounter()
      .then((saved) => {
        if (!ignore) setCounter(saved);
      })
      .catch((e: unknown) => {
        if (ignore) return;
        // For example a private window that blocks IndexedDB: count anyway,
        // in memory only.
        console.error(e);
        setCounter(EMPTY_COUNTER);
        setError("Counts cannot be saved on this device.");
      });
    return () => {
      ignore = true;
    };
  }, []);

  /**
   * Shows the next counts and saves them.
   * @param next - The new counts.
   */
  function update(next: Counter) {
    setCounter(next);
    saveCounter(next).catch((e: unknown) => {
      console.error(e);
      setError("Counts cannot be saved on this device.");
    });
  }

  // The actions do nothing until the saved counts are loaded (the buttons
  // are not rendered before that).
  return {
    counter,
    error,
    addStitch: () =>
      counter && update({ ...counter, stitches: counter.stitches + 1 }),
    removeStitch: () =>
      counter &&
      update({ ...counter, stitches: Math.max(0, counter.stitches - 1) }),
    nextRow: () => counter && update({ rows: counter.rows + 1, stitches: 0 }),
    reset: () => update(EMPTY_COUNTER),
  };
}
