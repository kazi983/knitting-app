"use client";

import { useId, useRef } from "react";
import { useCounter } from "./useCounter";

const focusRing =
  "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink";
const buttonBase = `cursor-pointer rounded-[2px] border-2 border-ink font-semibold active:translate-0.5 disabled:cursor-default disabled:opacity-60 ${focusRing}`;
const secondaryButton = `${buttonBase} h-11 bg-field text-ink shadow-[3px_3px_0_var(--color-ink)] active:shadow-[1px_1px_0_var(--color-ink)]`;
const countLabel =
  "font-mono text-[0.6875rem] font-semibold tracking-widest text-ink-muted uppercase";
const countValue = "font-mono text-6xl leading-none font-semibold tabular-nums";

/**
 * One row/stitch counter (F4-1 to F4-4): +1 / −1 stitch, Next row, and Reset
 * with a confirmation. The counts stay on this device.
 */
export function Counter() {
  const { counter, error, addStitch, removeStitch, nextRow, reset } =
    useCounter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const loading = counter === null;

  return (
    <div className="flex flex-col gap-6">
      {/* Always rendered, so screen readers announce each change of the
          counts; atomic reads both counts, not only the changed one. */}
      <dl
        aria-live="polite"
        aria-atomic="true"
        className="grid grid-cols-2 border-2 border-ink bg-field"
      >
        <div className="flex flex-col gap-3 border-r-2 border-ink p-4">
          <dt className={countLabel}>Row</dt>
          <dd className={countValue}>{loading ? "–" : counter.rows}</dd>
        </div>
        <div className="flex flex-col gap-3 p-4">
          <dt className={countLabel}>Stitches</dt>
          <dd className={countValue}>{loading ? "–" : counter.stitches}</dd>
        </div>
      </dl>

      <button
        type="button"
        onClick={addStitch}
        disabled={loading}
        className={`${buttonBase} h-32 bg-accent text-2xl text-white shadow-[4px_4px_0_var(--color-ink)] active:shadow-[1px_1px_0_var(--color-ink)]`}
      >
        +1 stitch
      </button>

      <div className="grid grid-cols-2 gap-4">
        <button
          type="button"
          onClick={removeStitch}
          disabled={loading || counter.stitches === 0}
          className={secondaryButton}
        >
          −1 stitch
        </button>
        <button
          type="button"
          onClick={nextRow}
          disabled={loading}
          className={secondaryButton}
        >
          Next row
        </button>
      </div>

      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        disabled={loading}
        className={`h-11 cursor-pointer self-center px-4 text-sm text-ink underline underline-offset-3 disabled:cursor-default disabled:opacity-60 ${focusRing}`}
      >
        Reset counter
      </button>

      {error && (
        <p role="alert" className="text-sm text-accent">
          {error}
        </p>
      )}

      {/* Native modal: the browser makes the page inert, keeps focus inside,
          closes on Esc or the back gesture, and returns focus to the Reset
          button. Focus starts on Cancel, the first button, the safe choice. */}
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        className="m-auto w-[min(100%-2.5rem,22rem)] overscroll-contain rounded-[2px] border-2 border-ink bg-field p-5 text-ink shadow-[4px_4px_0_var(--color-ink)] backdrop:overflow-hidden backdrop:overscroll-contain backdrop:bg-ink/40"
      >
        <h1 id={titleId} className="text-xl font-bold">
          Reset the counter?
        </h1>
        <p className="mt-2 text-[0.9375rem] leading-normal">
          Rows and stitches go back to 0. This cannot be undone.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className={secondaryButton}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              reset();
              dialogRef.current?.close();
            }}
            className={`${buttonBase} bg-accent text-white`}
          >
            Reset
          </button>
        </div>
      </dialog>
    </div>
  );
}
