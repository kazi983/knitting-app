import type { Session } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { SignIn } from "@/components/SignIn";
import { linkButtonClass } from "@/components/styles";
import { supabase } from "@/lib/supabase";

/** The toolbar popup: sign-in, then (next step) the save form. */
export default function App() {
  // undefined: the stored session is still being read.
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    // Fires INITIAL_SESSION right away, then on every sign-in, sign-out and
    // token refresh.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => subscription.unsubscribe();
  }, []);

  return (
    <main className="flex flex-col gap-3 p-4 text-sm">
      <h1 className="font-mono text-[0.6875rem] font-semibold tracking-widest uppercase">
        Knitting App
      </h1>
      {session === undefined ? null : session === null ? (
        <SignIn />
      ) : (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-ink-soft">
            Signed in as{" "}
            <strong className="font-mono break-all">
              {session.user.email}
            </strong>
          </p>
          <button
            type="button"
            onClick={() => void supabase.auth.signOut()}
            className={`${linkButtonClass} self-start`}
          >
            Sign out
          </button>
        </div>
      )}
    </main>
  );
}
