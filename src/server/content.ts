import "server-only";
import path from "node:path";
import { cache } from "react";
import { createContentRegistry } from "@/lib/content";
import type { Collection } from "@/lib/content";
import { documentHref, type NavCollection } from "@/lib/nav";

/**
 * Next.js-side entry point to the content layer.
 *
 * `server-only` makes the build fail if this file is ever imported by browser
 * code, so filesystem access can't leak into the client bundle.
 * The content folder defaults to ./content and can be moved with CONTENT_DIR.
 */
// The content folder is added to deployments by outputFileTracingIncludes in
// next.config.ts, so the bundler is told not to trace this dynamic path.
const root = path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.CONTENT_DIR ?? "content");

export const contentRegistry = createContentRegistry({ root });

/** Per-request memo: the page and its metadata share one lookup. */
export const getDocument = cache((collectionId: string, documentId: string) =>
  contentRegistry.getDocument(collectionId, documentId),
);

export const listCollections = cache(() => contentRegistry.listCollections());

/** Sidebar data: ids, titles and links only. */
export function toNav(collections: Collection[]): NavCollection[] {
  return collections.map((c) => ({
    id: c.id,
    title: c.title,
    documents: c.documents.map((d) => ({ id: d.id, title: d.title, href: documentHref(c.id, d.id) })),
  }));
}
