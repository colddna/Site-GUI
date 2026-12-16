// Searches every document for the words typed in the sidebar search box.
//
// What gets searched: each part on its own, so a result takes you straight
// to the part that matched:
//   - every article, section and exhibit of a split PDF (its own text only;
//     24.1 and 24.2 are searched separately from Article 24's intro)
//   - every other document as a whole
//
// How matching works: the search is split into words, and a part matches only
// if it contains every word, in any order, ignoring capitals. Each word must
// match the start of a word (see lib/search-words.ts), so "leav" finds
// "leave" but "jury" doesn't find "injury".
//
// Order: parts whose title contains the words come first, then parts that
// mention them most often.
//
// This reads the documents already held in memory by lib/content.ts, so it's
// quick. Phase 2 of the build plan replaces it with SQLite full-text search,
// keeping the same function.

import { listDocs } from "./content";
import { flatten, headingOf } from "./outline";
import { patternsOf } from "./search-words";

export type SearchResult = {
  href: string; // where clicking the result goes
  heading: string; // "Article 24 – Professional Development"
  docTitle: string; // "CSEA Agreement 2024-2027"
  snippet: string; // a short piece of the text around the first match
};

const MAX_RESULTS = 50;
const SNIPPET_BEFORE = 50; // characters shown before the match
const SNIPPET_LENGTH = 160;

const countOf = (text: string, p: RegExp) => text.match(p)?.length ?? 0;
const test = (text: string, p: RegExp) => text.search(p) !== -1; // .search ignores the "g" position

// A short excerpt starting a little before the first match, cut at word
// edges, with "…" where it was trimmed.
function snippetOf(text: string, patterns: RegExp[]): string {
  const flat = text.replace(/\s+/g, " ").trim();
  const hits = patterns.map((p) => flat.search(p)).filter((i) => i !== -1);
  if (!hits.length) return flat.slice(0, SNIPPET_LENGTH) + (flat.length > SNIPPET_LENGTH ? "…" : "");

  let start = Math.max(0, Math.min(...hits) - SNIPPET_BEFORE);
  if (start > 0) start = flat.indexOf(" ", start) + 1; // don't start mid-word
  let end = Math.min(flat.length, start + SNIPPET_LENGTH);
  if (end < flat.length) end = flat.lastIndexOf(" ", end); // don't end mid-word
  return (start > 0 ? "…" : "") + flat.slice(start, end) + (end < flat.length ? "…" : "");
}

export async function search(query: string): Promise<SearchResult[]> {
  const patterns = patternsOf(query);
  if (!patterns.length) return [];

  // Everything that can be a result: its heading, its text, where it links.
  const units = (await listDocs()).flatMap((doc) =>
    doc.sections
      ? flatten(doc.sections).map((s) => ({
          heading: headingOf(s),
          text: s.text,
          href: `/doc/${doc.slug}/${s.id}`,
          docTitle: doc.title,
        }))
      : [
          {
            heading: doc.title,
            // Markdown: leave out the "# Title" line, it's already the heading.
            text: doc.pages.join("\n").replace(/^#\s+.+\n+/, ""),
            href: `/doc/${doc.slug}`,
            docTitle: doc.folder || doc.title,
          },
        ],
  );

  const scored = [];
  for (const u of units) {
    if (!patterns.every((p) => test(u.heading, p) || test(u.text, p))) continue;

    const titleHits = patterns.filter((p) => test(u.heading, p)).length;
    const bodyHits = patterns.reduce((sum, p) => sum + countOf(u.text, p), 0);
    scored.push({
      score: titleHits * 1000 + bodyHits,
      result: { href: u.href, heading: u.heading, docTitle: u.docTitle, snippet: snippetOf(u.text, patterns) },
    });
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_RESULTS)
    .map((s) => s.result);
}
