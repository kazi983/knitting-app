// Tailwind class strings shared by the favorites screens ("Pattern Notebook").

export const focusRing =
  "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink";

/** Red filled button with the hard ink shadow (Add, Save, Delete). */
export const primaryButton = `flex h-12 cursor-pointer items-center justify-center gap-2 rounded-[2px] border-2 border-ink bg-accent px-4 font-semibold text-white shadow-[3px_3px_0_var(--color-ink)] active:translate-0.5 active:shadow-[1px_1px_0_var(--color-ink)] disabled:cursor-default disabled:opacity-60 ${focusRing}`;

/** Paper button with an ink border (Edit, Cancel). */
export const secondaryButton = `flex h-12 cursor-pointer items-center justify-center gap-2 rounded-[2px] border-2 border-ink bg-field px-4 font-semibold text-ink disabled:cursor-default disabled:opacity-60 ${focusRing}`;

/** Small uppercase monospace label (field labels, section titles). */
export const monoLabel =
  "font-mono text-[0.6875rem] font-semibold tracking-widest uppercase";
