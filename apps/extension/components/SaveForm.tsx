import {
  FAVORITE_TYPES,
  FavoriteInput,
  type FavoriteType,
  parseTags,
  TYPE_LABELS,
} from "@knitting/shared/favorites";
import type { Session } from "@supabase/supabase-js";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { favoritePageUrl, saveFavorite } from "@/lib/api";
import { readActiveTab, type PageInfo } from "@/lib/readPage";
import { supabase } from "@/lib/supabase";
import { buttonClass, inputClass, labelClass, linkButtonClass } from "./styles";

type Props = {
  session: Session;
  /** Called when the API says the session is no longer valid (401). */
  onSessionExpired: () => void;
};

type FieldErrors = Partial<Record<keyof FavoriteInput, string[]>>;

const VIDEO_HOSTS = /(^|\.)(youtube\.com|youtu\.be|tiktok\.com|vimeo\.com)$/;

/**
 * Guesses the favorite type from the URL: video sites are "video",
 * everything else starts as "article" and the user can change it.
 * @param url - The page URL.
 * @returns The guessed type.
 */
function guessType(url: string): FavoriteType {
  try {
    return VIDEO_HOSTS.test(new URL(url).hostname) ? "video" : "article";
  } catch {
    return "article";
  }
}

/**
 * F6-1: saves the current tab to the user's favorites. The title, URL and
 * og:image are read from the page; the user picks the type and may add tags
 * and notes.
 */
export function SaveForm({ session, onSessionExpired }: Props) {
  // undefined: still reading the tab; null: the tab cannot be read.
  const [page, setPage] = useState<PageInfo | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [savedId, setSavedId] = useState<number | null>(null);

  useEffect(() => {
    void readActiveTab().then(setPage);
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!page) return;
    const form = new FormData(event.currentTarget);
    const notes = String(form.get("notes")).trim();
    const tags = parseTags(String(form.get("tags")));
    const thumbnail = form.get("thumbnail") === "on" ? page.imageUrl : null;

    // The same schema as the API, so errors show before any request.
    const parsed = FavoriteInput.safeParse({
      title: String(form.get("title")),
      url: page.url,
      type: String(form.get("type")),
      ...(thumbnail ? { thumbnail_url: thumbnail } : {}),
      ...(tags.length > 0 ? { tags } : {}),
      ...(notes ? { notes } : {}),
    });
    if (!parsed.success) {
      setFieldErrors(z.flattenError(parsed.error).fieldErrors);
      setError("Check the highlighted fields.");
      return;
    }

    setFieldErrors({});
    setError(null);
    setBusy(true);
    // getSession() refreshes the token first if it has expired.
    const {
      data: { session: current },
    } = await supabase.auth.getSession();
    const result = await saveFavorite(
      parsed.data,
      current?.access_token ?? session.access_token,
    );
    setBusy(false);
    if (result.ok) {
      setSavedId(result.id);
      return;
    }
    if (result.status === 401) {
      onSessionExpired();
      return;
    }
    setError(result.message);
  }

  if (page === undefined) {
    return <p className="text-xs text-ink-soft">Reading this page…</p>;
  }

  if (page === null) {
    return (
      <p role="alert" className="text-xs">
        This page cannot be saved from the extension (for example Chrome
        settings or the Chrome Web Store). Open a website and try again.
      </p>
    );
  }

  if (!/^https?:$/.test(new URL(page.url).protocol)) {
    return (
      <p role="alert" className="text-xs">
        Only web pages (http or https) can be saved.
      </p>
    );
  }

  if (savedId !== null) {
    return (
      <div role="status" className="flex flex-col gap-2">
        <p className="font-semibold text-same">Saved to your favorites.</p>
        {savedId > 0 && (
          <a
            href={favoritePageUrl(savedId)}
            target="_blank"
            rel="noreferrer"
            className={`${linkButtonClass} self-start`}
          >
            Open in Knitting App
          </a>
        )}
      </div>
    );
  }

  const fieldError = (name: keyof FavoriteInput) =>
    fieldErrors[name]?.[0] ? (
      <p className="text-xs text-accent">{fieldErrors[name][0]}</p>
    ) : null;

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      noValidate
      className="flex flex-col gap-3"
    >
      <div className="flex gap-3">
        {page.imageUrl && (
          <img
            src={page.imageUrl}
            alt=""
            className="h-14 w-20 shrink-0 rounded-[2px] border border-ink object-cover"
          />
        )}
        <p className="min-w-0 font-mono text-[0.6875rem] break-all text-ink-muted">
          {page.url}
        </p>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="title" className={labelClass}>
          Title
        </label>
        <input
          id="title"
          name="title"
          required
          maxLength={200}
          defaultValue={page.title.slice(0, 200)}
          aria-invalid={fieldErrors.title ? true : undefined}
          className={`${inputClass} h-9`}
        />
        {fieldError("title")}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="type" className={labelClass}>
          Type
        </label>
        <select
          id="type"
          name="type"
          defaultValue={guessType(page.url)}
          className={`${inputClass} h-9`}
        >
          {FAVORITE_TYPES.map((type) => (
            <option key={type} value={type}>
              {TYPE_LABELS[type]}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="tags" className={labelClass}>
          Tags
        </label>
        <input
          id="tags"
          name="tags"
          placeholder="lace, socks"
          aria-invalid={fieldErrors.tags ? true : undefined}
          className={`${inputClass} h-9`}
        />
        {fieldError("tags")}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="notes" className={labelClass}>
          Notes
        </label>
        <textarea
          id="notes"
          name="notes"
          rows={2}
          maxLength={2000}
          aria-invalid={fieldErrors.notes ? true : undefined}
          className={`${inputClass} py-2`}
        />
        {fieldError("notes")}
      </div>

      {page.imageUrl && (
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" name="thumbnail" defaultChecked />
          Save the page image as the thumbnail
        </label>
      )}
      {fieldError("thumbnail_url")}

      <button type="submit" disabled={busy} className={buttonClass}>
        {busy ? "Saving…" : "Save to favorites"}
      </button>
      <p role="alert" className="text-xs font-medium text-accent">
        {error && `Error: ${error}`}
      </p>
      <button
        type="button"
        // "local": this browser only. The default "global" would also end the
        // user's sessions in the web app and in other browsers.
        onClick={() => void supabase.auth.signOut({ scope: "local" })}
        className={`${linkButtonClass} self-start`}
      >
        Sign out ({session.user.email})
      </button>
    </form>
  );
}
