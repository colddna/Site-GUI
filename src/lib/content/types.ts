/**
 * Shared content types.
 *
 * This folder (`src/lib/content`) is plain TypeScript with no Next.js imports,
 * so a future Express backend ("Powerhouse") can reuse it unchanged.
 */

/** One heading-delimited part of a document. The unit future AI features cite. */
export interface DocumentSection {
  /** Stable anchor id, unique within the document, e.g. "art-1" or "s-2-03". */
  id: string;
  /** Heading level 1–6, or 0 for text that appears before the first heading. */
  level: number;
  /** Heading text exactly as written (without any {#custom-id} marker). Empty for level 0. */
  heading: string;
  /** The section's original body text, in the document's own format. */
  body: string;
}

/** Summary of one document, safe to send to the browser. */
export interface DocumentMeta {
  /** Stable id within its collection, e.g. "article-1". */
  id: string;
  collectionId: string;
  title: string;
  order: number;
  /** Source format, e.g. "markdown". Lets the viewer choose a renderer later. */
  format: string;
}

/** A full document, ready to render. */
export interface ContentDocument extends DocumentMeta {
  collectionTitle: string;
  sections: DocumentSection[];
}

/** One folder inside the content directory. */
export interface Collection {
  id: string;
  title: string;
  order: number;
  documents: DocumentMeta[];
}

/** What a loader extracts from one file. */
export interface LoadedDocument {
  /** Optional values from the file's front matter. */
  meta: { id?: string; title?: string; order?: number };
  /** Title found in the document itself (e.g. its first H1), if any. */
  inferredTitle?: string;
  sections: DocumentSection[];
}
