"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { SubmitEvent } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/supabaseClient";

type Step = "email" | "code";

const STEPS: { key: Step; label: string }[] = [
  { key: "email", label: "1  EMAIL" },
  { key: "code", label: "2  CODE" },
];

// Supabase's default minimum interval between two OTP emails to one address.
const RESEND_SECONDS = 60;

// Uppercase in CSS, not in the text: screen readers may spell out "EMAIL".
const labelClass =
  "font-mono text-[0.6875rem] font-semibold tracking-widest uppercase";
const inputClass =
  "w-full rounded-[2px] border border-ink bg-field px-3 text-base text-ink placeholder:text-ink-muted user-invalid:border-2 user-invalid:border-accent focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink";
const buttonClass =
  "mt-1 h-13 w-full cursor-pointer rounded-[2px] border-2 border-ink bg-accent font-semibold text-white shadow-[3px_3px_0_var(--color-ink)] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink active:translate-0.5 active:shadow-[1px_1px_0_var(--color-ink)] disabled:cursor-default disabled:opacity-60";
const linkButtonClass =
  "h-11 cursor-pointer text-sm underline underline-offset-3 disabled:cursor-default disabled:font-mono disabled:text-xs disabled:tracking-wide disabled:text-ink-muted disabled:no-underline";

/**
 * Formats seconds as m:ss, for example 48 → "0:48".
 * @param seconds Whole seconds, 0 or more.
 * @returns The time as m:ss.
 */
function formatSeconds(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = String(seconds % 60).padStart(2, "0");
  return `${m}:${s}`;
}

/**
 * Two-step sign-in with a 6-digit email code: the user enters an email
 * address, Supabase emails a code, and the user enters the code.
 */
export function LoginForm() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  // Count the resend cooldown down by one second at a time.
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  /**
   * Asks Supabase to email a code. Creates the account on first sign-in.
   * @param address The email address to send the code to.
   * @returns Whether Supabase accepted the request.
   */
  async function sendCode(address: string) {
    setError(null);
    setPending(true);
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.signInWithOtp({
      email: address,
      options: { shouldCreateUser: true },
    });
    setPending(false);
    if (error) {
      setError(error.message);
      return false;
    }
    setCooldown(RESEND_SECONDS);
    return true;
  }

  async function handleEmailSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const address = String(formData.get("email")).trim();
    if (await sendCode(address)) {
      setEmail(address);
      setStep("code");
    }
  }

  async function handleCodeSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const token = String(formData.get("code")).trim();

    setError(null);
    setNotice(null);
    setPending(true);
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: "email",
    });
    if (error) {
      setPending(false);
      setError(error.message);
      return;
    }
    // replace: the back button should not return to the login page.
    // refresh: Server Components re-render with the new session cookies.
    router.replace("/");
    router.refresh();
  }

  async function resendCode() {
    setNotice(null);
    if (await sendCode(email)) setNotice("We sent a new code.");
  }

  function changeEmail() {
    setError(null);
    setNotice(null);
    setStep("email");
  }

  return (
    <div className="flex flex-col gap-4.5">
      <ol aria-label="Sign-in steps" className="grid grid-cols-2 gap-2">
        {STEPS.map((s) => (
          <li
            key={s.key}
            aria-current={s.key === step ? "step" : undefined}
            className={`border-t-3 pt-2 font-mono text-[0.6875rem] font-semibold tracking-widest whitespace-pre ${
              s.key === step
                ? "border-accent text-ink"
                : "border-ink/25 text-ink-muted"
            }`}
          >
            {s.label}
          </li>
        ))}
      </ol>

      {/*
        Each form has its own key. The two forms have the same shape, so without
        keys React would reuse the email <input> for the code and keep its value.
      */}
      {step === "email" ? (
        <form
          key="email"
          method="post"
          onSubmit={handleEmailSubmit}
          className="flex flex-col gap-3.5"
        >
          <div className="flex flex-col gap-1.5">
            <h2 className="text-[1.375rem] font-bold">
              Sign in with your email
            </h2>
            <p className="text-sm leading-normal text-ink-soft">
              No password needed. We&apos;ll email you a 6-digit code. New here?
              The same code creates your account.
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className={labelClass}>
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="send"
              required
              placeholder="you@example.com"
              defaultValue={email}
              className={`${inputClass} h-12`}
            />
          </div>
          <button type="submit" disabled={pending} className={buttonClass}>
            {pending ? "Sending…" : "Send code"}
          </button>
        </form>
      ) : (
        <form
          key="code"
          method="post"
          onSubmit={handleCodeSubmit}
          className="flex flex-col gap-3.5"
        >
          <div className="flex flex-col gap-1.5">
            <h2 className="text-[1.375rem] font-bold">Check your email</h2>
            <p id="code-hint" className="text-sm leading-normal text-ink-soft">
              Enter the 6-digit code we sent to{" "}
              <strong className="font-mono font-semibold break-all">
                {email}
              </strong>
              . It expires in 1 hour.
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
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
              enterKeyHint="done"
              required
              autoFocus
              aria-describedby="code-hint"
              className={`${inputClass} h-14 text-center font-mono text-2xl font-semibold tracking-[0.5em]`}
            />
          </div>
          <button type="submit" disabled={pending} className={buttonClass}>
            {pending ? "Signing in…" : "Verify and sign in"}
          </button>
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={changeEmail}
              className={linkButtonClass}
            >
              Use a different email
            </button>
            <button
              type="button"
              disabled={pending || cooldown > 0}
              onClick={resendCode}
              className={linkButtonClass}
            >
              {cooldown > 0
                ? `Resend in ${formatSeconds(cooldown)}`
                : "Resend code"}
            </button>
          </div>
        </form>
      )}

      {/* Always in the DOM so screen readers notice when text appears. */}
      <p role="status" className="text-sm text-ink-soft">
        {notice}
      </p>
      <p role="alert" className="text-sm font-medium text-accent">
        {error && `Error: ${error}`}
      </p>
    </div>
  );
}
