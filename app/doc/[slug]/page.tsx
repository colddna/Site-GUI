// The reader's front page for one document: /doc/welcome or
// /doc/csea-agreement-2024-2027.
//
// - A document that was split into parts (a PDF with a table of contents)
//   shows a clickable contents list. Each part opens on its own page at
//   /doc/<slug>/<part>, handled by [section]/page.tsx.
// - Anything else is shown in full: Markdown as plain text for now, a PDF
//   without a table of contents page by page with "Page N" labels.

import Link from "next/link";
import { notFound } from "next/navigation";
import { getDoc } from "@/lib/content";
import { headingOf } from "@/lib/outline";

export default async function DocPage({ params }: PageProps<"/doc/[slug]">) {
  const { slug } = await params;
  const doc = await getDoc(slug);
  if (!doc) notFound(); // shows the 404 page for a slug that doesn't exist

  // The small line above the title, e.g. "Getting Started" or "PDF · 46 pages".
  // Empty parts (no folder for a top-level file) are left out.
  const about = [doc.folder, doc.type === "pdf" && `PDF · ${doc.pages.length} pages`].filter(Boolean).join(" · ");

  if (doc.sections) {
    return (
      <article className="mx-auto max-w-3xl px-8 pb-16">
        <p className="text-sm text-zinc-500">
          {about}
        </p>
        <h1 className="mt-1 text-3xl font-semibold">{doc.title}</h1>
        <h2 className="mt-8 text-sm font-semibold uppercase tracking-wide text-zinc-500">Contents</h2>
        <ol className="mt-3 divide-y divide-zinc-200 dark:divide-zinc-800">
          {doc.sections.map((s) => (
            <li key={s.id} className="py-2">
              <div className="flex items-baseline justify-between gap-4">
                <Link href={`/doc/${slug}/${s.id}`} className="font-medium hover:underline">
                  {headingOf(s)}
                </Link>
                {s.page && <span className="shrink-0 text-sm text-zinc-500">p. {s.page}</span>}
              </div>
              {s.children.length > 0 && (
                <ul className="mt-1 space-y-1 pl-5">
                  {s.children.map((c) => (
                    <li key={c.id} className="flex items-baseline justify-between gap-4 text-sm">
                      <Link href={`/doc/${slug}/${c.id}`} className="hover:underline">
                        {headingOf(c)}
                      </Link>
                      {c.page && <span className="shrink-0 text-zinc-500">p. {c.page}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      </article>
    );
  }

  // Markdown: drop the "# Title" line, since the title is shown above it.
  const pages = doc.type === "md" ? [doc.pages[0].replace(/^#\s+.+\n+/, "")] : doc.pages;

  return (
    <article className="mx-auto max-w-3xl px-8 pb-16">
      <p className="text-sm text-zinc-500">
        {about}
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
