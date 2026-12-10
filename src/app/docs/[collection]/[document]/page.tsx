import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDocument } from "@/server/content";
import { DocumentViewer } from "@/components/viewer/DocumentViewer";

type Props = PageProps<"/docs/[collection]/[document]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { collection, document } = await params;
  const doc = await getDocument(collection, document);
  return { title: doc?.title ?? "Not found" };
}

export default async function DocumentPage({ params }: Props) {
  const { collection, document } = await params;
  const doc = await getDocument(collection, document);
  if (!doc) notFound();
  return <DocumentViewer document={doc} />;
}
