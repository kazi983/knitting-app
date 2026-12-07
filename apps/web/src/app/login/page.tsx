import type { Metadata } from "next";
import { LoginForm } from "@/components/login/LoginForm";

export const metadata: Metadata = {
  title: "Sign in",
};

/** Sign-in page. The form is a Client Component; this page stays on the server. */
export default function LoginPage() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b-2 border-ink bg-ink-grid text-white">
        <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-6 pt-11 pb-6">
          <svg
            width="64"
            height="40"
            viewBox="0 0 64 40"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 6l8 14 8-14M20 6l8 14 8-14M36 6l8 14 8-14" />
            <path d="M4 20l8 14 8-14M20 20l8 14 8-14M36 20l8 14 8-14" />
            <path d="M56 4v32" className="stroke-accent" />
          </svg>
          <h1 className="text-[2.5rem] leading-none font-bold tracking-[-0.02em]">
            Yarn Ledger
          </h1>
          <p className="text-[0.9375rem] leading-normal text-white/85">
            Needle sizes, yarn weights, Japanese ⇄ English terms and your saved
            patterns, in one notebook.
          </p>
        </div>
      </header>
      <main className="mx-auto w-full max-w-md flex-1 px-6 pt-6 pb-7">
        <LoginForm />
      </main>
    </div>
  );
}
