import { Suspense } from "react";
import { AccountSlot } from "@/components/account/AccountSlot";

/**
 * Layout of the five bottom-navigation screens: the site header with the
 * account button (or a "Sign in" link), then the page. /login and the
 * favorite detail and form pages live outside this route group, so they do
 * not get the header.
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      {/* Outside <main>, so this is the page's banner landmark. The fixed
          height (h-app-header) lets /needles subtract it from 100dvh. */}
      <header className="sticky top-0 z-20 mx-auto flex h-app-header w-full max-w-xl items-start justify-end bg-paper-grid px-5 pt-7">
        {/* The fallback keeps the row's height while the button streams in. */}
        <Suspense fallback={<div className="h-6" />}>
          <AccountSlot />
        </Suspense>
      </header>
      {children}
    </>
  );
}
