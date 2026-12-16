// The reader: /doc/welcome shows content/<folder>/welcome.md.
// For now the text is shown as-is. Proper Markdown rendering comes with the
// Reader feature in phase 1 of the build plan.
//
// A PDF is shown page by page, each with a "Page N" label, so you can match
// what you read here to the printed document.

import { notFound } from "next/navigation";
import { getDoc } from "@/lib/content";

export default async function DocPage({ params }: PageProps<"/doc/[slug]">) {
  const { slug } = await params;
  const doc = await getDoc(slug);
  if (!doc) notFound(); // shows the 404 page for a slug that doesn't exist

  // Markdown: drop the "# Title" line, since the title is shown above it.
  const pages = doc.type === "md" ? [doc.pages[0].replace(/^#\s+.+\n+/, "")] : doc.pages;

  return (
    <article className="mx-auto max-w-3xl px-8 pb-16">
      <p className="text-sm text-zinc-500">
        {doc.folder}
        {doc.type === "pdf" && ` · PDF · ${pages.length} pages`}
      </p>
      <h1 className="mt-1 text-3xl font-semibold">{doc.title}</h1>

      {pages.map((text, i) => (
        <section key={i} className="mt-8">
          {pages.length > 1 && (
            <p className="mb-2 border-b border-zinc-200 pb-1 text-xs font-medium uppercase tracking-wide text-zinc-400 dark:border-zinc-800">
              Page {i + 1}
            </p>
          )}
          <div className="whitespace-pre-wrap leading-7">{text}</div>
        </section>
      ))}
    </article>
  );
}
