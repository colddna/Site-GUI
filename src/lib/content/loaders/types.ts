import type { LoadedDocument } from "../types";

/**
 * A loader turns one file's raw text into sections.
 *
 * To support a new format later (e.g. .txt, .html, or text extracted from PDF),
 * write a new loader and add it to `loaders/index.ts`. Nothing in the UI changes,
 * though the viewer may need a matching renderer for the new `format`.
 */
export interface DocumentLoader {
  /** Name stored on each document, e.g. "markdown". */
  format: string;
  /** Lowercase file extensions this loader handles, including the dot. */
  extensions: string[];
  load(raw: string): LoadedDocument;
}
