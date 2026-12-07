"use client";

import { useRouter } from "next/navigation";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/supabaseClient";

const focusRing =
  "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink";

type Props = {
  /** The signed-in user's email address, shown in the panel. */
  email: string;
};

/**
 * Account button with a popover that shows who is signed in and a sign-out
 * button. The Popover API opens and closes the panel (click outside or Escape
 * closes it), so React holds no open/close state.
 * @param props - The component props.
 * @param props.email - The signed-in user's email address.
 * @returns The trigger button and its popover panel.
 */
export function AccountMenu({ email }: Props) {
  const router = useRouter();
  // A unique id per instance, for popovertarget.
  const panelId = useId();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // The (app) layout that renders this stays mounted between its screens.
  // Leaving the group (e.g. to /login after sign-out) hides it with React
  // <Activity>, so state survives. The cleanup runs when it is hidden: reset
  // the transient UI so coming back shows an idle button and a closed panel
  // (the popover's open state lives in the DOM, not in React).
  useLayoutEffect(() => {
    const panel = panelRef.current;
    return () => {
      setPending(false);
      panel?.hidePopover();
    };
  }, []);

  async function signOut() {
    setError(null);
    setPending(true);
    const supabase = createSupabaseBrowserClient();
    // "local" signs out this device only; the default "global" would end the
    // sessions on every device of this user.
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) {
      setPending(false);
      setError(error.message);
      return;
    }
    // replace: the back button should not return to a signed-in page.
    // refresh: Server Components re-render without the session cookies.
    router.replace("/login");
    // pending stays true until the page is hidden; the cleanup above resets it.
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        popoverTarget={panelId}
        className={`-my-2.5 -mr-2 flex h-11 cursor-pointer items-center gap-2 px-2 font-mono text-[0.6875rem] tracking-[0.08em] text-ink uppercase ${focusRing}`}
      >
        Signed in
        <span className="sr-only">: account menu</span>
        <span className="flex size-7.5 items-center justify-center rounded-full border-[1.5px] border-ink bg-field">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
          </svg>
        </span>
      </button>

      {/* The popover element itself keeps the UA display rule (hidden while
          closed), so the flex layout lives on an inner div. */}
      <div
        id={panelId}
        ref={panelRef}
        popover="auto"
        className="popover-below-end w-60 overflow-visible rounded-[2px] border-2 border-ink bg-field p-3.5 text-ink shadow-[4px_4px_0_var(--color-ink)]"
      >
        <span
          aria-hidden="true"
          className="absolute -top-2 right-5.5 size-3 rotate-45 border-t-2 border-l-2 border-ink bg-field"
        />
        <div className="flex flex-col gap-3">
          <p className="flex flex-col gap-0.75">
            <span className="font-mono text-[0.625rem] font-semibold tracking-widest text-ink-muted uppercase">
              Signed in as
            </span>
            <span className="truncate font-mono text-sm font-semibold">
              {email}
            </span>
          </p>
          <div>
            <button
              type="button"
              onClick={() => void signOut()}
              disabled={pending}
              className={`flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[2px] border-[1.5px] border-ink bg-field text-[0.9375rem] font-semibold text-accent disabled:cursor-default disabled:opacity-60 ${focusRing}`}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11" />
              </svg>
              {pending ? "Signing out…" : "Sign out"}
            </button>
            {/* Always rendered (and not display: none): a live region added
                together with its text is not announced reliably. It takes no
                space until it has text. */}
            <p role="alert" className="text-sm text-accent not-empty:mt-2">
              {error && `Error: ${error}`}
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
