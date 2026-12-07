import type { Session } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { SaveForm } from "@/components/SaveForm";
import { SignIn } from "@/components/SignIn";
import { supabase } from "@/lib/supabase";

const EXPIRED_MESSAGE = "Your session has expired. Sign in again.";

/** The toolbar popup: sign-in, then the form that saves the current page. */
export default function App() {
  // undefined: the stored session is still being read.
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [message, setMessage] = useState<string | undefined>(undefined);

  useEffect(() => {
    // Fires INITIAL_SESSION right away, then on every sign-in, sign-out and
    // token refresh.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => subscription.unsubscribe();
  }, []);

  /** The API rejected the token: drop it locally and show the sign-in form. */
  function handleSessionExpired() {
    setMessage(EXPIRED_MESSAGE);
    // "local": the server already considers the token invalid.
    void supabase.auth.signOut({ scope: "local" });
  }

  return (
    <main className="flex flex-col gap-3 p-4 text-sm">
      <h1 className="font-mono text-[0.6875rem] font-semibold tracking-widest uppercase">
        Knitting App
      </h1>
      {session === undefined ? null : session === null ? (
        <SignIn message={message} />
      ) : (
        <SaveForm session={session} onSessionExpired={handleSessionExpired} />
      )}
    </main>
  );
}
