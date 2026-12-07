"use client";

import { useEffect, useRef, useState } from "react";
import type { Video } from "@/lib/favorites/favorite";
import { focusRing } from "./classNames";

type Player = {
  name: string;
  /** The iframe URL; `autoplay` only after a tap (browsers block it otherwise). */
  src: (id: string, autoplay: boolean) => string;
  /** Size of the player: YouTube is landscape, TikTok portrait. */
  size: string;
  allow: string;
  /** The facade's image when the favorite has no `thumbnail_url`. */
  thumbnail?: (id: string) => string;
};

const PLAYERS: Record<Video["provider"], Player> = {
  youtube: {
    name: "YouTube",
    // youtube-nocookie: YouTube sets no tracking cookies until playback.
    src: (id, autoplay) =>
      `https://www.youtube-nocookie.com/embed/${id}${autoplay ? "?autoplay=1" : ""}`,
    size: "aspect-video w-full",
    allow:
      "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share",
    thumbnail: (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
  },
  tiktok: {
    name: "TikTok",
    // TikTok's Embed Player. rel=0: no related videos at the end.
    src: (id, autoplay) =>
      `https://www.tiktok.com/player/v1/${id}?autoplay=${autoplay ? 1 : 0}&rel=0`,
    // The player draws no controls below 325 × 578 px, so it keeps that
    // width even where the column is a few pixels narrower.
    size: "aspect-[9/16] w-full min-w-[325px] max-w-[22rem] self-center",
    allow: "autoplay; encrypted-media; fullscreen; picture-in-picture",
  },
};

const frame = "shrink-0 overflow-hidden rounded-[2px] border-ink bg-ink";

type EmbedProps = {
  video: Video;
  /** The favorite's title, for the player's accessible name. */
  title: string;
  autoplay?: boolean;
  className?: string;
};

/** The video's player in an iframe (YouTube or TikTok). */
export function VideoEmbed({
  video,
  title,
  autoplay = false,
  className = "",
}: EmbedProps) {
  const ref = useRef<HTMLIFrameElement>(null);
  const player = PLAYERS[video.provider];

  // The facade button that started playback is gone, so focus would fall
  // back to <body>; keep keyboard users on the player instead.
  useEffect(() => {
    if (autoplay) {
      ref.current?.focus();
    }
  }, [autoplay]);

  return (
    <iframe
      ref={ref}
      src={player.src(video.id, autoplay)}
      title={`${player.name} video: ${title}`}
      loading="lazy"
      allow={player.allow}
      allowFullScreen
      // YouTube refuses to play embeds that send no Referer.
      referrerPolicy="strict-origin-when-cross-origin"
      className={`${frame} ${player.size} ${className}`}
    />
  );
}

/**
 * A thumbnail with a play button that turns into the player when tapped. A
 * list of cards loads only images, not one iframe (and the provider's
 * scripts) per card.
 */
export function VideoFacade({
  video,
  title,
  thumbnailUrl,
  className = "",
}: Omit<EmbedProps, "autoplay"> & {
  /** The saved `thumbnail_url`; YouTube falls back to its own image. */
  thumbnailUrl: string | null;
}) {
  const [playing, setPlaying] = useState(false);
  const player = PLAYERS[video.provider];

  if (playing) {
    return (
      <VideoEmbed video={video} title={title} autoplay className={className} />
    );
  }

  const image = thumbnailUrl ?? player.thumbnail?.(video.id);

  // Always landscape before the tap, so a list of TikTok videos stays
  // compact; the portrait player appears only for the one being watched.
  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      aria-label={`Play ${player.name} video: ${title}`}
      className={`${frame} relative aspect-video w-full cursor-pointer ${image ? "" : "bg-ink-grid"} ${focusRing} ${className}`}
    >
      {image && (
        // next/image needs every host listed in next.config; thumbnail_url
        // can be on any host.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt=""
          loading="lazy"
          decoding="async"
          className="size-full object-cover"
        />
      )}
      <span className="absolute inset-0 m-auto flex size-14 items-center justify-center rounded-full border-2 border-white bg-accent text-white shadow-[3px_3px_0_rgb(0_0_0/0.35)]">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M8 5l12 7-12 7z" />
        </svg>
      </span>
      {/* Dark chip behind the label: the thumbnail may be light. */}
      <span className="absolute right-2.5 bottom-2.5 bg-ink/80 px-1.5 py-0.5 font-mono text-[0.6875rem] tracking-widest text-white uppercase">
        {player.name}
      </span>
    </button>
  );
}
