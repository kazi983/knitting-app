import type { Metadata } from "next";
import {
  IBM_Plex_Mono,
  IBM_Plex_Sans,
  IBM_Plex_Sans_JP,
} from "next/font/google";
import { Suspense } from "react";
import { BottomNav, BottomNavBar } from "@/components/nav/BottomNav";
import "./globals.css";
import { APP_DESCRIPTION, APP_NAME } from "@/lib/site";

const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

// Japanese glyphs come in many small unicode-range files that the browser
// fetches only for characters on the page. There is no Japanese subset to
// preload, so preloading is off.
const plexSansJp = IBM_Plex_Sans_JP({
  variable: "--font-plex-sans-jp",
  weight: ["500", "600"],
  preload: false,
});

export const metadata: Metadata = {
  title: APP_NAME,
  description: APP_DESCRIPTION,
};

/** Root layout shared by every page: the page, then the bottom navigation. */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // scroll-pb-nav: when focus moves to an element under the sticky bottom
    // navigation, the browser scrolls it clear of the bar.
    <html
      lang="en"
      className={`${plexSans.variable} ${plexMono.variable} ${plexSansJp.variable} h-full scroll-pb-nav antialiased`}
    >
      <body className="flex min-h-full flex-col bg-paper-grid text-ink">
        {children}
        {/* usePathname() suspends while prerendering /favorites/[id]. The
            fallback is the same bar without a current item, so the layout
            does not shift when the real one streams in. */}
        <Suspense fallback={<BottomNavBar pathname={null} />}>
          <BottomNav />
        </Suspense>
      </body>
    </html>
  );
}
