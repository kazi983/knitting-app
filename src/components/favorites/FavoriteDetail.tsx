"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { getDomain, getThumbnailUrl, getVideo } from "@/lib/favorites/favorite";
import { DeleteButton } from "./DeleteButton";
import { StatusBadge, TypeBadge } from "./FavoriteCards";
import { focusRing, monoLabel, secondaryButton } from "./classNames";
import { useFavorite } from "./useFavorite";
import { VideoEmbed } from "./VideoPlayer";

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });

const dtClass = `${monoLabel} px-3 py-2.5 text-ink-muted`;
const ddClass = "px-3 py-2.5 font-mono text-[0.8125rem]";

/**
 * Detail page of one favorite (F5-4): video player or thumbnail, title,
 * source, status, tags, dates and notes, with edit and delete. Reads
 * `useParams`, so render it inside `<Suspense>`.
 */
export function FavoriteDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const state = useFavorite(id);

  const favorite = state.status === "ready" ? state.favorite : null;
  // replace: Back after a delete should not return to the deleted item.
  const goToList = () => router.replace("/");

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center justify-between border-b-2 border-ink px-3 pt-4.5 pb-2.5">
        <Link
          href="/"
          className={`flex h-11 items-center gap-1.5 px-2 font-mono text-xs font-semibold tracking-widest uppercase ${focusRing}`}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M15 6l-6 6 6 6" />
          </svg>
          Favorites
        </Link>
      </header>

      <main className="flex flex-1 flex-col gap-4 px-5 pt-4 pb-6">
        {state.status === "loading" && (
          <p role="status" className="font-mono text-xs text-ink-muted">
            Loading…
          </p>
        )}
        {state.status === "not-found" && (
          <p className="text-[0.9375rem]">
            This favorite does not exist or was deleted.{" "}
            <Link href="/" className="underline underline-offset-3">
              Back to favorites
            </Link>
          </p>
        )}
        {state.status === "error" && (
          <p role="alert" className="text-sm text-accent">
            Error: {state.message}
          </p>
        )}

        {favorite && (
          <>
            <Media
              url={favorite.url}
              thumbnailUrl={favorite.thumbnail_url}
              title={favorite.title}
            />

            <div className="flex flex-col items-start gap-2">
              <TypeBadge type={favorite.type} />
              <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight">
                {favorite.title}
              </h1>
            </div>

            <dl className="grid grid-cols-[5.5rem_1fr] border border-ink bg-field [&>*:not(:nth-last-child(-n+2))]:border-b [&>*:not(:nth-last-child(-n+2))]:border-ink/20">
              <dt className={dtClass}>Source</dt>
              <dd className={`${ddClass} min-w-0 break-all`}>
                <a
                  href={favorite.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`underline underline-offset-3 ${focusRing}`}
                >
                  {getDomain(favorite.url)} ↗
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </dd>
              {favorite.status && (
                <>
                  <dt className={dtClass}>Status</dt>
                  <dd className={ddClass}>
                    <StatusBadge status={favorite.status} />
                  </dd>
                </>
              )}
              {favorite.tags.length > 0 && (
                <>
                  <dt className={dtClass}>Tags</dt>
                  <dd className={`${ddClass} flex flex-wrap gap-1.5`}>
                    {favorite.tags.map((tag) => (
                      <Link
                        key={tag}
                        href={`/?tag=${encodeURIComponent(tag)}`}
                        aria-label={`Show favorites tagged ${tag}`}
                        className={`rounded-[2px] bg-ink/8 px-1.5 py-0.5 text-xs ${focusRing}`}
                      >
                        #{tag}
                      </Link>
                    ))}
                  </dd>
                </>
              )}
              <dt className={dtClass}>Added</dt>
              <dd className={ddClass}>
                <time dateTime={favorite.created_at}>
                  {dateFormat.format(new Date(favorite.created_at))}
                </time>
              </dd>
            </dl>

            {favorite.notes && (
              <section className="flex flex-col gap-2">
                <h2 className={`${monoLabel} text-ink-muted`}>Notes</h2>
                <p className="rounded-[2px] border border-ink bg-field p-3.5 text-[0.9375rem] leading-relaxed whitespace-pre-line shadow-[3px_3px_0_rgb(31_42_68/0.18)]">
                  {favorite.notes}
                </p>
              </section>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href={`/favorites/${favorite.id}/edit`}
                className={`${secondaryButton} shadow-[3px_3px_0_var(--color-ink)]`}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M4 20h4L19 9l-4-4L4 16z" />
                </svg>
                Edit
              </Link>
              <DeleteButton
                id={favorite.id}
                title={favorite.title}
                onDeleted={goToList}
              />
            </div>
          </>
        )}
      </main>
    </div>
  );
}

/**
 * The player for YouTube and TikTok URLs, otherwise the thumbnail, or
 * nothing. Instagram URLs get no player (link only).
 * @param props - Component props.
 * @param props.url - The favorite's URL.
 * @param props.thumbnailUrl - The saved thumbnail, if any.
 * @param props.title - The favorite's title, for the player's name.
 */
function Media({
  url,
  thumbnailUrl,
  title,
}: {
  url: string;
  thumbnailUrl: string | null;
  title: string;
}) {
  const video = getVideo(url);
  const border = "border-2 shadow-[3px_3px_0_rgb(31_42_68/0.25)]";

  if (video) {
    // The video is this page's main content, so load the player directly
    // (the list uses a tap-to-load facade instead). The player sets its own
    // size: landscape for YouTube, portrait for TikTok.
    return <VideoEmbed video={video} title={title} className={border} />;
  }

  const frame = `aspect-video w-full shrink-0 rounded-[2px] border-ink bg-ink ${border}`;

  const image = getThumbnailUrl({ url, thumbnail_url: thumbnailUrl });
  if (!image) {
    return null;
  }
  return (
    // next/image needs every host listed in next.config; thumbnail_url can be
    // on any host.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={image} alt="" className={`${frame} object-cover`} />
  );
}
