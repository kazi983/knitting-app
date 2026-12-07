/** A reference a chart's values were checked against. */
export type DataSource = { title: string; publisher: string; url: string };

type Props = {
  /** The references, in the order they should be listed. */
  sources: readonly DataSource[];
  /** A sentence shown above the list, e.g. that values are guidelines. */
  note: string;
};

/**
 * The small source note at the end of a reference chart (F1-6, F2-5).
 */
export function DataSources({ sources, note }: Props) {
  return (
    <p className="p-3 text-xs leading-snug text-ink-muted">
      {note} Sources:{" "}
      {sources.map((source, index) => (
        <span key={source.url}>
          {index > 0 && "; "}
          {source.publisher},{" "}
          <a
            href={source.url}
            className="text-ink underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            {source.title}
          </a>
        </span>
      ))}
      .
    </p>
  );
}
