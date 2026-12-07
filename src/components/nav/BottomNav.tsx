"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

type NavItem = {
  href: string;
  label: string;
  /** Path prefixes, besides `href` itself, where this item is current. */
  match: string[];
  /** Draws the icon; `current` lets an icon change, e.g. become filled. */
  icon: (current: boolean) => ReactNode;
};

/** Shared attributes of the 22 px stroke icons from the design. */
const iconProps = {
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

const items: NavItem[] = [
  {
    href: "/",
    label: "Favorites",
    // Signing in is the way into Favorites, so /login counts as this tab.
    match: ["/favorites", "/login"],
    icon: (current) => (
      <svg {...iconProps} fill={current ? "currentColor" : "none"}>
        <path d="M6 3h12v18l-6-4-6 4z" />
      </svg>
    ),
  },
  {
    href: "/needles",
    label: "Needles",
    match: [],
    icon: () => (
      <svg {...iconProps}>
        <path d="M5 21L17 3M8 21L20 3" />
        <circle cx="17.5" cy="3.5" r="1.5" />
        <circle cx="20.5" cy="3.5" r="1.5" />
      </svg>
    ),
  },
  {
    href: "/yarn",
    label: "Yarn",
    match: [],
    icon: () => (
      <svg {...iconProps}>
        <circle cx="12" cy="12" r="8" />
        <path d="M5 9c4 0 9 2 13 7M6.5 16c3-1.5 7-1.5 11 .5M9 4.5c2 3 3 9 1.5 15" />
      </svg>
    ),
  },
  {
    href: "/terms",
    label: "Terms",
    match: [],
    icon: () => (
      <svg {...iconProps}>
        <path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2z" />
        <path d="M4 21V5M9 8h7M9 12h5" />
      </svg>
    ),
  },
  {
    href: "/counter",
    label: "Counter",
    match: [],
    icon: () => (
      <svg {...iconProps}>
        <rect x="3" y="5" width="18" height="14" />
        <path d="M7 9v6M10.5 9v6M14 9v6M6 16.5l11-9" />
      </svg>
    ),
  },
];

/**
 * Tells whether a nav item is the current page.
 * @param item - The nav item.
 * @param pathname - The current path, or null when it is not known yet.
 * @returns True when the path is the item's `href` or under one of its prefixes.
 */
function isCurrent(item: NavItem, pathname: string | null) {
  if (pathname === null) return false;
  if (pathname === item.href) return true;
  // "/" would match every path, so only non-root hrefs act as a prefix.
  const prefixes = item.href === "/" ? item.match : [item.href, ...item.match];
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

type BarProps = {
  /** The current path, or null to render the bar with no current item. */
  pathname: string | null;
};

/**
 * The bottom navigation bar itself. It reads no URL, so the layout can also
 * use it as the `<Suspense>` fallback.
 * @param props - The component props.
 * @param props.pathname - The current path, or null when it is not known yet.
 * @returns The navigation landmark.
 */
export function BottomNavBar({ pathname }: BarProps) {
  return (
    // sticky + mt-auto: pinned to the viewport bottom on long pages, at the
    // end of the flex body on short ones. The page's last content is never
    // covered, unlike with position: fixed.
    <nav
      aria-label="Main"
      className="sticky bottom-0 z-20 mt-auto border-t-2 border-ink bg-field"
    >
      <ul className="mx-auto grid h-nav max-w-xl grid-cols-5">
        {items.map((item) => {
          const current = isCurrent(item, pathname);
          return (
            <li key={item.href} className="flex">
              <Link
                href={item.href}
                aria-current={current ? "page" : undefined}
                className="relative flex flex-1 flex-col items-center justify-center gap-1.25 font-mono text-[0.625rem] font-medium tracking-[0.06em] text-ink-muted uppercase focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ink aria-[current=page]:font-semibold aria-[current=page]:text-accent"
              >
                {/* The red bar on top: with the filled icon and bold label,
                    the current item is not marked by color alone. */}
                {current && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-[18%] top-0 h-0.75 bg-accent"
                  />
                )}
                {item.icon(current)}
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * Bottom navigation for the five screens, with the current page marked by
 * `aria-current="page"`. Shown on /login too, so a signed-out visitor can go
 * back to the public screens.
 *
 * With Cache Components, `usePathname()` suspends while prerendering a route
 * whose dynamic param is unknown at build time (/favorites/[id]), so the
 * layout must render this inside `<Suspense>`.
 * @returns The navigation bar.
 */
export function BottomNav() {
  return <BottomNavBar pathname={usePathname()} />;
}
