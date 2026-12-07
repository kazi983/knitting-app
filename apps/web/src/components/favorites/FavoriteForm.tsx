"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type SubmitEvent, useEffect, useId, useRef, useState } from "react";
import { z } from "zod";
import {
  type Favorite,
  STATUS_LABELS,
  TYPE_LABELS,
  readApiError,
} from "@/lib/favorites/favorite";
import {
  FAVORITE_STATUSES,
  FAVORITE_TYPES,
  FavoriteInput,
  FavoritePatch,
  MetadataQuery,
  parseTags,
} from "@knitting/shared/favorites";
import type { PageMetadata } from "@knitting/shared/metadata";
import {
  focusRing,
  monoLabel,
  primaryButton,
  secondaryButton,
} from "./classNames";

type Props = {
  /** The favorite to edit. Leave it out to create a new one. */
  favorite?: Favorite;
};

type FieldErrors = Partial<Record<keyof FavoriteInput, string[]>>;

const inputClass = `w-full rounded-[2px] border border-ink bg-field px-3 text-[0.9375rem] text-ink placeholder:text-ink-muted user-invalid:border-2 user-invalid:border-accent aria-[invalid=true]:border-2 aria-[invalid=true]:border-accent ${focusRing}`;
const segmentClass = `flex h-11 cursor-pointer items-center justify-center bg-field font-mono text-[0.8125rem] font-semibold tracking-wider text-ink uppercase has-checked:bg-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:-outline-offset-4 has-focus-visible:outline-accent`;

/**
 * Create and edit form for a favorite. Create sends `POST /api/favorites`;
 * edit sends `PATCH /api/favorites/[id]`. Both go to the detail page after
 * saving.
 */
export function FavoriteForm({ favorite }: Props) {
  const router = useRouter();
  const formId = useId();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const editing = favorite !== undefined;
  const formRef = useRef<HTMLFormElement>(null);
  const [autofill, setAutofill] = useState<{
    busy: boolean;
    message: string | null;
  }>({ busy: false, message: null });
  // The last URL auto-fill ran for, so leaving the field twice does not
  // fetch twice.
  const autofilledUrl = useRef<string | null>(null);

  // With cacheComponents, Next.js hides a page you leave in React <Activity>
  // instead of unmounting it, so the typed values (in the DOM) and this
  // component's state would greet the next visit. <Activity> runs effect
  // cleanups when it hides the page: reset everything there.
  useEffect(() => {
    const form = formRef.current;
    return () => {
      // Back to defaultValue / defaultChecked: empty for create, the saved
      // favorite for edit.
      form?.reset();
      setPending(false);
      setError(null);
      setFieldErrors({});
      setAutofill({ busy: false, message: null });
      autofilledUrl.current = null;
    };
  }, []);

  /**
   * F5-5: asks `GET /api/metadata` about the URL and fills in the empty
   * fields (title, thumbnail) and, for a new favorite, the suggested type.
   * Fields the user already filled in are never overwritten.
   * @param trigger - "blur" runs quietly and only when the title is empty;
   *   "button" always runs and reports problems.
   */
  async function fillFromUrl(trigger: "blur" | "button") {
    const form = formRef.current;
    if (!form) return;
    const field = (name: string) =>
      form.elements.namedItem(name) as HTMLInputElement | null;
    const url = field("url")?.value.trim() ?? "";
    const title = field("title");
    const thumbnail = field("thumbnail_url");

    if (!MetadataQuery.safeParse({ url }).success) {
      if (trigger === "button") {
        setAutofill({ busy: false, message: "Enter an http(s) URL first." });
      }
      return;
    }
    if (
      trigger === "blur" &&
      (title?.value.trim() || autofilledUrl.current === url)
    ) {
      return;
    }
    autofilledUrl.current = url;

    setAutofill({ busy: true, message: "Looking up the page…" });
    try {
      const response = await fetch(
        `/api/metadata?url=${encodeURIComponent(url)}`,
      );
      if (!response.ok) {
        setAutofill({
          busy: false,
          message: `Could not fill in details: ${await readApiError(response)}`,
        });
        return;
      }
      const data = (await response.json()) as PageMetadata;
      const filled: string[] = [];
      if (data.title && title && !title.value.trim()) {
        title.value = data.title;
        filled.push("title");
      }
      if (data.thumbnail_url && thumbnail && !thumbnail.value.trim()) {
        thumbnail.value = data.thumbnail_url;
        filled.push("thumbnail");
      }
      if (data.type && !editing) {
        const radio = form.querySelector<HTMLInputElement>(
          `input[name="type"][value="${data.type}"]`,
        );
        if (radio && !radio.checked) {
          radio.checked = true;
          filled.push("type");
        }
      }
      setAutofill({
        busy: false,
        message: filled.length
          ? `Filled in: ${filled.join(", ")}.`
          : "No new details found for this page.",
      });
    } catch {
      setAutofill({
        busy: false,
        message: "Network error. Could not fill in details.",
      });
    }
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});

    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const values = {
      title: text("title"),
      url: text("url"),
      type: text("type"),
      thumbnail_url: text("thumbnail_url"),
      tags: parseTags(text("tags")),
      status: text("status"),
      // Not trimmed: line breaks at the end may be intended.
      notes: String(form.get("notes") ?? ""),
    };

    // Create leaves empty optional fields out. Edit sends null for them,
    // because PATCH keeps any field that is left out: null clears it.
    const empty = editing ? null : undefined;
    const body = {
      title: values.title,
      url: values.url,
      type: values.type,
      thumbnail_url: values.thumbnail_url || empty,
      tags: values.tags,
      status: values.status || empty,
      notes: values.notes.trim() ? values.notes : empty,
    };

    // The same Zod schema as the API: most mistakes are caught here without a
    // request. The server still validates, since requests can skip this form.
    const parsed = (editing ? FavoritePatch : FavoriteInput).safeParse(body);
    if (!parsed.success) {
      setFieldErrors(z.flattenError(parsed.error).fieldErrors as FieldErrors);
      return;
    }

    setPending(true);
    try {
      const response = await fetch(
        editing ? `/api/favorites/${favorite.id}` : "/api/favorites",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(parsed.data),
        },
      );
      if (!response.ok) {
        const details = await readFieldErrors(response.clone());
        if (details) {
          setFieldErrors(details);
        }
        setError(await readApiError(response));
        setPending(false);
        return;
      }
      const saved = (await response.json()) as Favorite;
      // replace: Back from the detail page should not reopen the form.
      // pending stays true: the form is on its way out.
      router.replace(`/favorites/${saved.id}`);
    } catch {
      setError("Network error. Check your connection and try again.");
      setPending(false);
    }
  }

  /**
   * Props that link a field to its error message while it has one.
   * @param name - The field name.
   * @param hintId - The id of the field's hint, if it has one.
   * @returns `aria-invalid` and `aria-describedby` for the field.
   */
  function errorProps(name: keyof FavoriteInput, hintId?: string) {
    const invalid = Boolean(fieldErrors[name]?.length);
    const ids = [hintId, invalid ? `${formId}-${name}-error` : undefined]
      .filter(Boolean)
      .join(" ");
    return {
      "aria-invalid": invalid || undefined,
      "aria-describedby": ids || undefined,
    };
  }

  function errorText(name: keyof FavoriteInput) {
    const messages = fieldErrors[name];
    return messages?.length ? (
      <p id={`${formId}-${name}-error`} className="text-sm text-accent">
        Error: {messages.join(" ")}
      </p>
    ) : null;
  }

  const fieldId = (name: keyof FavoriteInput) => `${formId}-${name}`;

  // Hints and errors sit next to the <label>, not inside it: text inside a
  // label becomes part of the field's name. aria-describedby links them.
  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="flex flex-col gap-4.5"
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor={fieldId("title")} className={monoLabel}>
          Title
        </label>
        <input
          id={fieldId("title")}
          name="title"
          required
          maxLength={200}
          defaultValue={favorite?.title}
          placeholder="e.g. Top-down raglan cardigan"
          className={`h-11 ${inputClass}`}
          {...errorProps("title")}
        />
        {errorText("title")}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={fieldId("url")} className={monoLabel}>
          URL
        </label>
        <input
          id={fieldId("url")}
          name="url"
          type="url"
          required
          // type="url" accepts any scheme; the API takes http and https only.
          pattern="https?://.+"
          inputMode="url"
          autoComplete="url"
          defaultValue={favorite?.url}
          placeholder="https://"
          className={`h-11 font-mono text-sm ${inputClass}`}
          // A new favorite fills itself in when the user leaves the field.
          onBlur={editing ? undefined : () => void fillFromUrl("blur")}
          {...errorProps("url")}
        />
        {errorText("url")}
        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={autofill.busy}
            onClick={() => void fillFromUrl("button")}
            className={`h-9 shrink-0 cursor-pointer rounded-[2px] border border-ink bg-field px-3 text-sm font-semibold text-ink disabled:cursor-default disabled:opacity-60 ${focusRing}`}
          >
            Fill in from URL
          </button>
          <p role="status" className="text-sm text-ink-muted">
            {autofill.message}
          </p>
        </div>
      </div>

      <fieldset className="flex flex-col gap-1.5">
        <legend className={`${monoLabel} pb-1.5`}>Type</legend>
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[2px] border border-ink bg-ink">
          {FAVORITE_TYPES.map((value) => (
            <label key={value} className={segmentClass}>
              <input
                type="radio"
                name="type"
                value={value}
                required
                defaultChecked={(favorite?.type ?? "video") === value}
                className="sr-only"
              />
              {TYPE_LABELS[value]}
            </label>
          ))}
        </div>
        {errorText("type")}
      </fieldset>

      <fieldset className="flex flex-col gap-1.5">
        <legend className={`${monoLabel} pb-1.5`}>Status</legend>
        <div className="grid grid-cols-3 gap-px overflow-hidden rounded-[2px] border border-ink bg-ink">
          <label className={`${segmentClass} normal-case`}>
            <input
              type="radio"
              name="status"
              value=""
              defaultChecked={!favorite?.status}
              className="sr-only"
            />
            None
          </label>
          {FAVORITE_STATUSES.map((value) => (
            <label key={value} className={`${segmentClass} normal-case`}>
              <input
                type="radio"
                name="status"
                value={value}
                defaultChecked={favorite?.status === value}
                className="sr-only"
              />
              {STATUS_LABELS[value]}
            </label>
          ))}
        </div>
        {errorText("status")}
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={fieldId("tags")} className={monoLabel}>
          Tags
        </label>
        <span id={`${formId}-tags-hint`} className="text-sm text-ink-muted">
          Separate with commas, up to 10.
        </span>
        <input
          id={fieldId("tags")}
          name="tags"
          defaultValue={favorite?.tags.join(", ")}
          placeholder="lace, socks"
          autoCapitalize="none"
          className={`h-11 ${inputClass}`}
          {...errorProps("tags", `${formId}-tags-hint`)}
        />
        {errorText("tags")}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={fieldId("notes")} className={monoLabel}>
          Notes
        </label>
        <textarea
          id={fieldId("notes")}
          name="notes"
          rows={4}
          maxLength={2000}
          defaultValue={favorite?.notes ?? undefined}
          placeholder="Needle size, start time, anything to remember"
          className={`py-2.5 leading-snug ${inputClass}`}
          {...errorProps("notes")}
        />
        {errorText("notes")}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={fieldId("thumbnail_url")} className={monoLabel}>
          Thumbnail URL (optional)
        </label>
        <span
          id={`${formId}-thumbnail-hint`}
          className="text-sm text-ink-muted"
        >
          YouTube videos get their thumbnail automatically.
        </span>
        <input
          id={fieldId("thumbnail_url")}
          name="thumbnail_url"
          type="url"
          pattern="https?://.+"
          inputMode="url"
          defaultValue={favorite?.thumbnail_url ?? undefined}
          placeholder="https://"
          className={`h-11 font-mono text-sm ${inputClass}`}
          {...errorProps("thumbnail_url", `${formId}-thumbnail-hint`)}
        />
        {errorText("thumbnail_url")}
      </div>

      {/* Always rendered (no display: none), so the message is announced
          when it appears; it takes space only when it has text. */}
      <p role="alert" className="-mt-4.5 text-sm text-accent not-empty:mt-0">
        {error && `Error: ${error}`}
      </p>

      <div className="grid grid-cols-2 gap-2.5">
        <Link
          href={editing ? `/favorites/${favorite.id}` : "/"}
          className={secondaryButton}
        >
          Cancel
        </Link>
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "Saving…" : editing ? "Save changes" : "Save"}
        </button>
      </div>
    </form>
  );
}

/**
 * Reads `details.fieldErrors` from a 400 response of the API.
 * @param response - A failed response (a clone, as the body is read here).
 * @returns The field errors, or null when the body has none.
 */
async function readFieldErrors(
  response: Response,
): Promise<FieldErrors | null> {
  try {
    const body = (await response.json()) as {
      details?: { fieldErrors?: FieldErrors };
    };
    return body.details?.fieldErrors ?? null;
  } catch {
    return null;
  }
}
