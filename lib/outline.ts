// Splits a document's text into its parts (articles, sections, exhibits) so
// each part can have its own link in the sidebar and its own page.
//
// How it finds the parts: the document's own table of contents. A table of
// contents line looks like
//
//   ARTICLE 24 – PROFESSIONAL DEVELOPMENT ............................ 23
//   24.1 PROFESSIONAL DEVELOPMENT ..................................... 23
//
// so any line ending in a row of dots and a page number is a heading. Then we
// walk through the body text in order, and each time we reach the next heading
// from that list, a new part starts. Everything until the following heading is
// that part's text. Headings like "24.1" go inside the article above them.
//
// A document without a table of contents gets no outline (null) and is shown
// as plain pages, like before.

export type Section = {
  id: string; // used in the URL: "article-24", "24-1", "exhibit-a"
  label: string; // "Article 24", "24.1", "Exhibit A", or "" if it has no number
  title: string; // "Professional Development"
  page: number | null; // printed page number where it starts
  text: string; // the part's own text, not counting its subsections
  children: Section[]; // subsections, e.g. 24.1 and 24.2 inside Article 24
};

// The same tree without the text: all the sidebar needs, kept small because
// it's sent to the browser.
export type OutlineNode = {
  id: string;
  label: string;
  title: string;
  children: OutlineNode[];
};

const TOC_LINE = /\s*\.{4,}\s*\d+\s*$/; // "...... 23" at the end of a line
const SUBSECTION = /^(\d+)\.(\d+)\s+(.+)$/; // "24.1 PROFESSIONAL DEVELOPMENT"
const ARTICLE = /^ARTICLE\s+(\d+)\s*[–-]\s*(.+)$/i; // "ARTICLE 24 – ..."
const EXHIBIT = /^EXHIBIT\s+([A-Z0-9]+)\s*[–-]\s*(.+)$/i; // "EXHIBIT A – ..."

const tidy = (s: string) => s.replace(/\s+/g, " ").trim();

// "DISTRICT/CSEA RELATIONS - CSEA RIGHTS" -> "District/CSEA Relations - CSEA Rights"
const ACRONYMS = new Set(["CSEA", "CFRA", "FMLA", "PDL"]);
const SMALL_WORDS = new Set(["a", "an", "and", "as", "at", "by", "for", "in", "of", "on", "or", "the", "to"]);
function titleCase(s: string): string {
  return s.replace(/[A-Za-z'’]+/g, (word, offset: number) => {
    if (ACRONYMS.has(word)) return word;
    const lower = word.toLowerCase();
    if (offset > 0 && SMALL_WORDS.has(lower)) return lower;
    return lower[0].toUpperCase() + lower.slice(1);
  });
}

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function newSection(heading: string, page: number | null): Section {
  let m;
  const base = { page, text: "", children: [] };
  if ((m = heading.match(ARTICLE))) return { ...base, id: `article-${m[1]}`, label: `Article ${m[1]}`, title: titleCase(m[2]) };
  if ((m = heading.match(SUBSECTION))) return { ...base, id: `${m[1]}-${m[2]}`, label: `${m[1]}.${m[2]}`, title: titleCase(m[3]) };
  if ((m = heading.match(EXHIBIT))) return { ...base, id: `exhibit-${m[1].toLowerCase()}`, label: `Exhibit ${m[1]}`, title: titleCase(m[2]) };
  // No number: use its first three words, e.g. "approval-of-agreement".
  return { ...base, id: slugify(heading.split(" ").slice(0, 3).join(" ")), label: "", title: titleCase(heading) };
}

export function buildOutline(pages: string[]): Section[] | null {
  // 1. Read the table of contents to get the list of headings, in order.
  const headings: string[] = [];
  for (const page of pages) {
    for (const line of page.split("\n")) {
      if (TOC_LINE.test(line)) headings.push(tidy(line.replace(TOC_LINE, "")));
    }
  }
  if (headings.length < 3) return null; // no real table of contents

  // 2. Walk the body and cut it at each heading.
  const outline: Section[] = [];
  let next = 0; // index of the next heading we're looking for
  let top: Section | null = null; // current article (or exhibit, etc.)
  let current: Section | null = null; // where body lines go right now

  for (const pageText of pages) {
    const lines = pageText.split("\n");
    // Most pages start with their printed page number on a line of its own.
    // Take it off so it doesn't end up in the middle of a paragraph.
    let printedPage: number | null = null;
    if (/^\d+$/.test(lines[0]?.trim() ?? "")) printedPage = Number(lines.shift());

    for (const line of lines) {
      if (TOC_LINE.test(line)) continue; // the table of contents itself

      const clean = tidy(line);
      if (next < headings.length && clean === headings[next]) {
        next++;
        const section = newSection(clean, printedPage);
        if (SUBSECTION.test(clean) && top) {
          top.children.push(section);
        } else {
          outline.push(section);
          top = section;
        }
        current = section;
        continue;
      }
      // Text before the first heading (the cover page) is skipped.
      if (current) current.text += line + "\n";
    }
  }
  return outline.length ? outline : null;
}

// Drops the text, for the sidebar.
export function toNodes(sections: Section[]): OutlineNode[] {
  return sections.map(({ id, label, title, children }) => ({ id, label, title, children: toNodes(children) }));
}

// Every part in reading order: Article 1, Article 2, ..., Article 22, 22.1, 22.2, ...
export function flatten(sections: Section[]): Section[] {
  return sections.flatMap((s) => [s, ...flatten(s.children)]);
}

export function findSection(sections: Section[], id: string): Section | null {
  return flatten(sections).find((s) => s.id === id) ?? null;
}

// The heading as one line of text: "Article 24 – Professional Development".
export function headingOf(s: { label: string; title: string }): string {
  return s.label ? `${s.label} – ${s.title}` : s.title;
}
