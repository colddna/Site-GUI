/**
 * Navigation types shared by server and browser code.
 * Only ids, titles and links: nothing about files or paths.
 */
export interface NavDocument {
  id: string;
  title: string;
  href: string;
}

export interface NavCollection {
  id: string;
  title: string;
  documents: NavDocument[];
}

/** The URL of a document page. Kept in one place so links never drift. */
export function documentHref(collectionId: string, documentId: string): string {
  return `/docs/${collectionId}/${documentId}`;
}

/** Finds the document a URL path points at, if any. */
export function findByPath(nav: NavCollection[], pathname: string) {
  for (const collection of nav) {
    const document = collection.documents.find((d) => d.href === pathname);
    if (document) return { collection, document };
  }
  return null;
}
