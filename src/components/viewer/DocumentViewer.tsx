import type { ContentDocument, DocumentSection as Section } from "@/lib/content";
import { DocumentSection } from "./DocumentSection";
import styles from "./DocumentViewer.module.css";

/**
 * Shows a document's original text, one <section> per heading.
 *
 * Only source text is rendered here. Generated explanations live in the tutor
 * panel, never mixed into the document (data-source="original" marks it).
 */
export function DocumentViewer({ document }: { document: ContentDocument }) {
  const startsWithTitle = document.sections[0]?.level === 1;
  return (
    <article
      className={styles.article}
      data-document-id={`${document.collectionId}/${document.id}`}
      data-source="original"
    >
      <p className={styles.eyebrow}>{document.collectionTitle}</p>
      {!startsWithTitle && <h1 className={styles.title}>{document.title}</h1>}
      {document.sections.map((section: Section) => (
        <DocumentSection key={section.id} section={section} format={document.format} />
      ))}
    </article>
  );
}
