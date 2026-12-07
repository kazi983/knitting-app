"use client";

import { useId, useRef, useState } from "react";
import { readApiError } from "@/lib/favorites/favorite";
import { focusRing, primaryButton, secondaryButton } from "./classNames";

type Props = {
  id: number;
  title: string;
  /** Called after the API has deleted the favorite. */
  onDeleted: () => void;
  /** `icon`: a 44 px trash icon (cards); `button`: a labelled button. */
  variant?: "icon" | "button";
};

/**
 * A delete button that asks for confirmation in a modal dialog, then calls
 * `DELETE /api/favorites/[id]`.
 */
export function DeleteButton({
  id,
  title,
  onDeleted,
  variant = "button",
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function open() {
    setError(null);
    // showModal() makes the page inert, traps focus, closes on Escape and
    // returns focus to this button on close; none of that is coded here.
    dialogRef.current?.showModal();
  }

  async function confirmDelete() {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/favorites/${id}`, {
        method: "DELETE",
      });
      // 404: it is already gone (deleted in another tab), which is the goal.
      if (!response.ok && response.status !== 404) {
        setError(await readApiError(response));
        return;
      }
      dialogRef.current?.close();
      onDeleted();
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      {variant === "icon" ? (
        <button
          type="button"
          onClick={open}
          aria-label={`Delete ${title}`}
          className={`flex size-11 cursor-pointer items-center justify-center text-ink-muted ${focusRing}`}
        >
          <TrashIcon size={18} />
        </button>
      ) : (
        <button
          type="button"
          onClick={open}
          className={`${secondaryButton} text-accent`}
        >
          <TrashIcon size={16} />
          Delete
        </button>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby={headingId}
        className="m-auto w-[calc(100%-3rem)] max-w-sm rounded-[2px] border-2 border-ink bg-field p-5 text-ink shadow-[4px_4px_0_var(--color-ink)]"
      >
        <h1 id={headingId} className="text-xl font-bold">
          Delete this favorite?
        </h1>
        <p className="mt-3 text-sm leading-normal text-ink-soft">
          “{title}” and its notes will be removed. This can’t be undone.
        </p>
        <p role="alert" className="text-sm text-accent not-empty:mt-3">
          {error && `Error: ${error}`}
        </p>
        {/* method="dialog": Cancel closes the dialog without a request.
            Cancel comes first, so showModal() focuses the safe action. */}
        <form method="dialog" className="mt-4 grid grid-cols-2 gap-2.5">
          <button value="cancel" className={secondaryButton}>
            Cancel
          </button>
          <button
            type="button"
            onClick={confirmDelete}
            disabled={pending}
            className={primaryButton}
          >
            {pending ? "Deleting…" : "Delete"}
          </button>
        </form>
      </dialog>
    </>
  );
}

/**
 * Trash can icon (decorative; the button carries the name).
 * @param props - Component props.
 * @param props.size - Width and height in px.
 */
function TrashIcon({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
    </svg>
  );
}
