// One part of a document: /doc/csea-agreement-2024-2027/24-1 shows only
// section 24.1. /doc/.../article-24 shows the whole article, with each of its
// sections under its own heading (click one to see just that section).
//
// At the bottom are Previous / Next links, in reading order, so you can read
// straight through without going back to the sidebar.

import Link from "next/link";
import { notFound } from "next/navigation";
import { getDoc } from "@/lib/content";
import { findSection, flatten, headingOf, type Section } from "@/lib/outline";
import { SectionText } from "@/components/reader/SectionText";

export default async function SectionPage({ params }: PageProps<"/doc/[slug]/[section]">) {
  const { slug, section: id } = await params;
  const doc = await getDoc(slug);
  const section = doc?.sections && findSection(doc.sections, id);
  if (!doc || !doc.sections || !section) notFound();

  // Which part comes before and after this one.
  const order = flatten(doc.sections);
  const i = order.findIndex((s) => s.id === id);
  const prev = order[i - 1];
  const next = order[i + 1];
  // The article this section belongs to, if it's a section like 24.1.
  const parent = doc.sections.find((s) => s.children.some((c) => c.id === id));

  const href = (s: Section) => `/doc/${slug}/${s.id}`;

  return (
    <article className="mx-auto max-w-3xl px-8 pb-16">
      {/* Where you are: document › article › section */}
      <nav aria-label="Breadcrumb" className="text-sm text-zinc-500">
        <Link href={`/doc/${slug}`} className="hover:underline">
          {doc.title}
        </Link>
        {parent && (
          <>
            {" › "}
            <Link href={href(parent)} className="hover:underline">
              {parent.label || parent.title}
            </Link>
          </>
        )}
      </nav>

      <h1 className="mt-2 text-3xl font-semibold leading-tight">
        {section.label && <span className="block text-base font-medium text-zinc-500">{section.label}</span>}
        {section.title}
      </h1>

      <div className="mt-6">
        <SectionText text={section.text} />
      </div>

      {/* An article with sections: show each section under its own heading. */}
      {section.children.map((child) => (
        <section key={child.id} className="mt-10">
          <h2 className="text-xl font-semibold">
            <Link href={href(child)} className="hover:underline">
              {headingOf(child)}
            </Link>
          </h2>
          <div className="mt-3">
            <SectionText text={child.text} />
          </div>
        </section>
      ))}

      {/* Three columns: Previous on the left, where this part starts in the
          printed contract in the middle, Next on the right. */}
      <nav
        aria-label="Previous and next"
        className="mt-12 grid grid-cols-[1fr_auto_1fr] items-start gap-6 border-t border-zinc-200 pt-6 text-sm dark:border-zinc-800"
      >
        <div>
          {prev && (
            <Link href={href(prev)} className="group block">
              <span className="text-zinc-500">← Previous</span>
              <span className="block font-medium group-hover:underline">{headingOf(prev)}</span>
            </Link>
          )}
        </div>
        <div className="text-center text-zinc-500">
          {section.page && (
            <>
              <span className="block font-medium text-zinc-700 dark:text-zinc-300">Starts on page {section.page}</span>
              <span className="block">of the contract</span>
            </>
          )}
        </div>
        <div className="text-right">
          {next && (
            <Link href={href(next)} className="group block">
              <span className="text-zinc-500">Next →</span>
              <span className="block font-medium group-hover:underline">{headingOf(next)}</span>
            </Link>
          )}
        </div>
      </nav>
    </article>
  );
}
