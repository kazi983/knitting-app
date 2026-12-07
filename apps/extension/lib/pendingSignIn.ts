import { storage } from "#imports";

/** A sign-in that is waiting for the user to type the emailed code. */
export type PendingSignIn = {
  email: string;
  /** When the last code was sent, in milliseconds since the epoch. */
  sentAt: number;
};

// Matches the Supabase "Email OTP Expiration" setting (see README).
export const CODE_LIFETIME_MS = 60 * 60 * 1000;

// Supabase's default minimum interval between two OTP emails to one address.
export const RESEND_INTERVAL_MS = 60 * 1000;

// The popup closes when the user switches to their mail app to copy the code.
// Keeping the step in storage lets it reopen on the code input.
const pendingSignIn = storage.defineItem<PendingSignIn | null>(
  "local:pendingSignIn",
  { fallback: null },
);

/**
 * Reads the pending sign-in, dropping it once its code has expired.
 * @param now - The current time in milliseconds.
 * @returns The pending sign-in, or null when there is none.
 */
export async function loadPendingSignIn(
  now = Date.now(),
): Promise<PendingSignIn | null> {
  const value = await pendingSignIn.getValue();
  if (value && now - value.sentAt < CODE_LIFETIME_MS) {
    return value;
  }
  if (value) {
    await pendingSignIn.removeValue();
  }
  return null;
}

/**
 * Remembers that a code was sent to an address.
 * @param value - The address and the time the code was sent.
 */
export async function savePendingSignIn(value: PendingSignIn): Promise<void> {
  await pendingSignIn.setValue(value);
}

/** Forgets the pending sign-in (after sign-in, or to use another address). */
export async function clearPendingSignIn(): Promise<void> {
  await pendingSignIn.removeValue();
}
