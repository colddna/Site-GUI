import type { DocumentSection as Section } from "@/lib/content";
import { MarkdownBody } from "./MarkdownBody";
import styles from "./DocumentSection.module.css";

const HEADINGS = ["h1", "h2", "h3", "h4", "h5", "h6"] as const;

/**
 * One section with a stable anchor.
 * `id` lets links like #s-3-03 scroll here; `data-section-id` gives future
 * highlighting code a reliable hook that doesn't depend on styling.
 */
export function DocumentSection({ section, format }: { section: Section; format: string }) {
  const Heading = section.level > 0 ? HEADINGS[section.level - 1] : null;
  const headingId = `${section.id}-heading`;
  return (
    <section
      id={section.id}
      data-section-id={section.id}
      className={styles.section}
      data-level={section.level}
      aria-labelledby={Heading ? headingId : undefined}
      aria-label={Heading ? undefined : "Introduction"}
    >
      {Heading && (
        <Heading id={headingId} className={styles.heading}>
          {section.heading}
        </Heading>
      )}
      {section.body && <SectionBody body={section.body} format={format} />}
    </section>
  );
}

/** Chooses a renderer by format. Add cases here when new loaders are added. */
function SectionBody({ body, format }: { body: string; format: string }) {
  switch (format) {
    case "markdown":
      return <MarkdownBody markdown={body} />;
    default:
      return <pre className={styles.plain}>{body}</pre>;
  }
}
