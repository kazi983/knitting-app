import { useEffect, useState, type FormEvent } from "react";
import {
  clearPendingSignIn,
  loadPendingSignIn,
  RESEND_INTERVAL_MS,
  savePendingSignIn,
  type PendingSignIn,
} from "@/lib/pendingSignIn";
import { supabase } from "@/lib/supabase";
import { buttonClass, inputClass, labelClass, linkButtonClass } from "./styles";

type Props = {
  /** Shown above the form, for example after the session expired. */
  message?: string;
};

/**
 * Two-step sign-in with a 6-digit email code, like the web app's login page.
 * The "code sent" step is kept in extension storage, so reopening the popup
 * after copying the code from the mail app returns to the code input. The
 * parent re-renders when Supabase reports the new session.
 */
export function SignIn({ message }: Props) {
  // undefined: still reading storage; null: on the email step.
  const [pending, setPending] = useState<PendingSignIn | null | undefined>(
    undefined,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    void loadPendingSignIn().then(setPending);
  }, []);

  // Tick once a second while the resend button is waiting.
  const resendAt = pending ? pending.sentAt + RESEND_INTERVAL_MS : 0;
  useEffect(() => {
    if (now >= resendAt) return;
    const timer = setTimeout(() => setNow(Date.now()), 1000);
    return () => clearTimeout(timer);
  }, [now, resendAt]);

  /**
   * Asks Supabase to email a code, and remembers the address.
   * @param email - The address to send the code to.
   * @returns Whether Supabase accepted the request.
   */
  async function sendCode(email: string) {
    setError(null);
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      // Accounts are created on the web app; the extension only signs in.
      options: { shouldCreateUser: false },
    });
    setBusy(false);
    if (error) {
      setError(error.message);
      return false;
    }
    const next = { email, sentAt: Date.now() };
    await savePendingSignIn(next);
    setPending(next);
    setNow(next.sentAt);
    return true;
  }

  async function handleEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    await sendCode(email);
  }

  async function handleCodeSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pending) return;
    const token = String(new FormData(event.currentTarget).get("code")).trim();
    setError(null);
    setNotice(null);
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({
      email: pending.email,
      token,
      type: "email",
    });
    if (error) {
      setBusy(false);
      setError(error.message);
      return;
    }
    // The session is stored by Supabase; onAuthStateChange in App swaps views.
    await clearPendingSignIn();
  }

  async function resendCode() {
    setNotice(null);
    if (pending && (await sendCode(pending.email))) {
      setNotice("We sent a new code.");
    }
  }

  async function changeEmail() {
    setError(null);
    setNotice(null);
    await clearPendingSignIn();
    setPending(null);
  }

  if (pending === undefined) {
    return null;
  }

  const waitSeconds = Math.max(0, Math.ceil((resendAt - now) / 1000));

  return (
    <div className="flex flex-col gap-3">
      {message && (
        <p className="border-l-3 border-accent pl-2 text-xs">{message}</p>
      )}
      {pending === null ? (
        <form
          key="email"
          onSubmit={(e) => void handleEmailSubmit(e)}
          className="flex flex-col gap-3"
        >
          <h2 className="text-base font-bold">Sign in with your email</h2>
          <p className="text-xs text-ink-soft">
            Use the account you made on the Knitting App website.
          </p>
          <div className="flex flex-col gap-1">
            <label htmlFor="email" className={labelClass}>
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              spellCheck={false}
              required
              autoFocus
              placeholder="you@example.com"
              className={`${inputClass} h-10`}
            />
          </div>
          <button type="submit" disabled={busy} className={buttonClass}>
            {busy ? "Sending…" : "Send code"}
          </button>
        </form>
      ) : (
        <form
          key="code"
          onSubmit={(e) => void handleCodeSubmit(e)}
          className="flex flex-col gap-3"
        >
          <h2 className="text-base font-bold">Check your email</h2>
          <p id="code-hint" className="text-xs text-ink-soft">
            Enter the 6-digit code we sent to{" "}
            <strong className="font-mono break-all">{pending.email}</strong>.
            You can close this popup and come back.
          </p>
          <div className="flex flex-col gap-1">
            <label htmlFor="code" className={labelClass}>
              Code
            </label>
            <input
              id="code"
              name="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              required
              autoFocus
              aria-describedby="code-hint"
              className={`${inputClass} h-12 text-center font-mono text-xl font-semibold tracking-[0.5em]`}
            />
          </div>
          <button type="submit" disabled={busy} className={buttonClass}>
            {busy ? "Signing in…" : "Verify and sign in"}
          </button>
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => void changeEmail()}
              className={linkButtonClass}
            >
              Use a different email
            </button>
            <button
              type="button"
              disabled={busy || waitSeconds > 0}
              onClick={() => void resendCode()}
              className={linkButtonClass}
            >
              {waitSeconds > 0 ? `Resend in ${waitSeconds}s` : "Resend code"}
            </button>
          </div>
        </form>
      )}
      <p role="status" className="text-xs text-ink-soft">
        {notice}
      </p>
      <p role="alert" className="text-xs font-medium text-accent">
        {error && `Error: ${error}`}
      </p>
    </div>
  );
}
