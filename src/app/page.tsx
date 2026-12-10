import { redirect } from "next/navigation";
import { listCollections } from "@/server/content";
import { documentHref } from "@/lib/nav";
import { EmptyState } from "@/components/viewer/EmptyState";

/** The home page opens the first available document. */
export default async function HomePage() {
  const collections = await listCollections();
  const first = collections[0]?.documents[0];
  if (first) redirect(documentHref(first.collectionId, first.id));

  return (
    <EmptyState title="No documents yet">
      Add a folder containing Markdown (.md) files to the <code>content</code> directory, then
      reload this page.
    </EmptyState>
  );
}
