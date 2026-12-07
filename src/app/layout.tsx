import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import { Suspense } from "react";
import { BottomNav, BottomNavBar } from "@/components/nav/BottomNav";
import "./globals.css";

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

export const metadata: Metadata = {
  title: "knitting-app",
  description: "knitting-app",
};

/** Root layout shared by every page: the page, then the bottom navigation. */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // scroll-pb-nav: when focus moves to an element under the sticky bottom
    // navigation, the browser scrolls it clear of the bar.
    <html
      lang="en"
      className={`${plexSans.variable} ${plexMono.variable} h-full scroll-pb-nav antialiased`}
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
