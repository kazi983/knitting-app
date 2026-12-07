import type { ReactNode } from "react";

type Props = {
  /** The page title, rendered as the page's `h1`. */
  children: ReactNode;
  /** Optional control at the right end of the title row, e.g. "Add". */
  action?: ReactNode;
  /**
   * Stick below the site header while the page scrolls (default). The parent
   * must pad the page with px-5. Pass false when a parent already sticks, as
   * on /needles.
   */
  sticky?: boolean;
};

/**
 * The underlined page title of the bottom-navigation screens. By default it
 * stays in view below the account row; its paper background hides the
 * content that scrolls under it.
 */
export function PageTitle({ children, action, sticky = true }: Props) {
  return (
    // -mx-5 px-5: the parent pads the page by px-5, so the background is
    // widened over that padding (the text stays put). Otherwise card borders
    // and shadows scrolling under the title show at its sides.
    <div
      className={
        sticky
          ? "sticky top-app-header z-10 -mx-5 bg-paper-grid px-5 pb-3"
          : undefined
      }
    >
      <div className="flex items-end justify-between gap-3 border-b-2 border-ink pb-3">
        <h1 className="text-[2.125rem] leading-none font-bold tracking-tight">
          {children}
        </h1>
        {action}
      </div>
    </div>
  );
}
