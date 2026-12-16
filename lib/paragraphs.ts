// Turns a block of text pulled from a PDF into paragraphs, list items and
// subheadings. Used by components/reader/SectionText.tsx to display them.
//
// Text from a PDF comes out one printed line at a time, so a paragraph arrives
// as several lines cut wherever the page edge was. This joins the lines of
// each paragraph back together. A new paragraph starts when:
//  - the line begins with a list marker: "•", "a.", "1.", "(c)", "A."
//  - the line before it was short (under 80 characters), meaning it ended
//    before reaching the page edge, so that's where a paragraph or list
//    item finished. Full printed lines here run about 95–112 characters.
//  - the line before it ended with "." or ":" and stopped a little short of
//    the page edge (under 95 characters), like the end of a list item.

export type Block = { kind: "paragraph" | "item" | "heading"; text: string };

export const LIST_MARKER = /^(•|[a-zA-Z]\.|\d+(\.\d+)*\.|\([a-zA-Z0-9]+\))\s/;
const SHORT_LINE = 80;
const SHORT_SENTENCE_END = 95;

export function toParagraphs(text: string): string[] {
  const paragraphs: string[] = [];
  let prev = "";
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) {
      prev = "";
      continue;
    }
    const startsNew =
      !paragraphs.length ||
      !prev ||
      LIST_MARKER.test(line) ||
      prev.length < SHORT_LINE ||
      (/[.:]$/.test(prev) && prev.length < SHORT_SENTENCE_END);
    if (startsNew) paragraphs.push(line);
    else paragraphs[paragraphs.length - 1] += " " + line;
    prev = line;
  }
  return paragraphs;
}

// --- Unnumbered subheadings -------------------------------------------------
//
// Some articles have headings with no number, like "Summer Hours" in
// Article 17 or "DEFINITIONS:" in 22.5. They come out of the PDF as a short
// paragraph of their own. A short paragraph counts as a heading when:
//  1. it LOOKS like a heading: under 70 characters, no list marker, doesn't
//     end like a sentence (".", ",", ";"), and is either ALL CAPS or Title
//     Case (every word of 4+ letters starts with a capital), and
//  2. a real paragraph or list FOLLOWS it (a heading introduces something),
//     and
//  3. it isn't one item in a run of short lines. That's what keeps the
//     holiday list in Article 19 ("Memorial Day", "Labor Day"), the names on
//     the approval page and the pieces of the salary tables from turning bold.
//     Two headings in a row are fine ("RECLASSIFICATION PROCESS" then
//     "Request for Reclassification").
// A trailing ":" is dropped, since the heading's bold already sets it apart.

const HEADING_MAX = 70;
const LONG_PARAGRAPH = 80;

function looksLikeHeading(p: string): boolean {
  if (p.length >= HEADING_MAX || LIST_MARKER.test(p) || /[.,;]$/.test(p)) return false;
  const words = p.replace(/:$/, "").match(/[\p{L}'’]+/gu) ?? [];
  const first = words[0];
  if (!first || !/^\p{Lu}/u.test(first)) return false;
  const allCaps = p === p.toUpperCase();
  const titleCase = words.every((w) => w.length < 4 || /^\p{Lu}/u.test(w));
  return allCaps || titleCase;
}

export function toBlocks(text: string): Block[] {
  const paragraphs = toParagraphs(text);
  const blocks: Block[] = [];

  paragraphs.forEach((p, i) => {
    const next = paragraphs[i + 1];
    const prev = blocks[blocks.length - 1];
    const followedByContent = next !== undefined && (next.length >= LONG_PARAGRAPH || LIST_MARKER.test(next));
    const prevIsShortLine = prev && prev.kind === "paragraph" && prev.text.length < LONG_PARAGRAPH;

    if (looksLikeHeading(p) && followedByContent && !prevIsShortLine) {
      blocks.push({ kind: "heading", text: p.replace(/:$/, "") });
    } else {
      blocks.push({ kind: LIST_MARKER.test(p) ? "item" : "paragraph", text: p });
    }
  });
  return blocks;
}
