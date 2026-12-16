// Pulls the text out of a PDF page by page.
//
// There are two ways to read a page, and each is right for different pages:
//
//  A. File order: the order the PDF stores its text in. Good for ordinary
//     pages, and for grids of wrapped text like Exhibit C, which the PDF
//     stores one cell at a time so each answer reads as a whole.
//  B. Position order: by where the text sits on the paper, keeping table
//     columns apart. Needed for tables. In file order, each salary schedule's
//     title came out AFTER its table, and the "Position / Range" table came
//     out as a column of numbers followed by a separate list of names.
//
// Each page uses position order only if that gives clean tables (see
// hasCleanTables in lib/paragraphs.ts); otherwise file order, as before.
//
// How position order works:
//
//  1. Every piece of text has a position on the page (x from the left, y up
//     from the bottom). Pieces whose heights are within LINE_TOLERANCE of each
//     other are one line. The tolerance is wide enough to keep a raised
//     superscript, like the "th" in "10th", on its line.
//  2. Lines are read top to bottom, pieces left to right.
//  3. A wide gap between two pieces on a line (over COLUMN_GAP points, about
//     the width of three spaces) means a new table column, written as a tab
//     character. A normal gap is a space. lib/paragraphs.ts turns runs of
//     tabbed lines into tables.
//  4. The gap after a list marker ("•", "a.", "1.") is just the marker's
//     indent, not a column, so it's written as a space.
//  5. The printed page number sits at the bottom of each page, so it comes out
//     as the last line. It's moved to the front, where lib/outline.ts looks
//     for it.

import { extractText, getDocumentProxy } from "unpdf";
import { hasCleanTables } from "./paragraphs";

const LINE_TOLERANCE = 5; // points; text lines here are 13–17 points apart
const COLUMN_GAP = 12; // points; a space is about 3
const LIST_MARKER_THEN_TAB = /^(•|[a-zA-Z]\.|\d+(\.\d+)*\.|\([a-zA-Z0-9]+\))\t/;

type Piece = { x: number; y: number; width: number; text: string };

function positionOrder(pieces: Piece[]): string {
  // 1. Group pieces into lines by height on the page.
  const lines: { y: number; pieces: Piece[] }[] = [];
  for (const p of [...pieces].sort((a, b) => b.y - a.y)) {
    const line = lines.find((l) => Math.abs(l.y - p.y) <= LINE_TOLERANCE);
    if (line) line.pieces.push(p);
    else lines.push({ y: p.y, pieces: [p] });
  }

  // 2 + 3 + 4. Read each line left to right, choosing what goes in each gap.
  const text = lines
    .sort((a, b) => b.y - a.y)
    .map((line) => {
      let out = "";
      let end: number | null = null; // where the previous piece stopped
      for (const p of line.pieces.sort((a, b) => a.x - b.x)) {
        if (end !== null) {
          const gap = p.x - end;
          if (gap > COLUMN_GAP) out += "\t";
          else if (gap > 1 && !out.endsWith(" ") && !p.text.startsWith(" ")) out += " ";
        }
        out += p.text;
        end = p.x + p.width;
      }
      return out
        .replace(/ *\t */g, "\t")
        .trim()
        .replace(LIST_MARKER_THEN_TAB, "$1 ");
    })
    .filter(Boolean);

  // 5. Page number from the bottom to the top.
  const last = text[text.length - 1];
  if (last && /^\d+$/.test(last)) text.unshift(text.pop()!);
  return text.join("\n");
}

export async function extractPdfPages(data: Uint8Array): Promise<string[]> {
  // verbosity 0 hides harmless font warnings pdf.js prints to the console.
  const pdf = await getDocumentProxy(data, { verbosity: 0 });
  const { text: fileOrder } = await extractText(pdf, { mergePages: false });

  const pages: string[] = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const { items } = await (await pdf.getPage(n)).getTextContent();
    const pieces: Piece[] = [];
    for (const item of items) {
      if (!("str" in item) || item.str === "") continue;
      pieces.push({ x: item.transform[4], y: item.transform[5], width: item.width, text: item.str });
    }
    const byPosition = positionOrder(pieces);
    pages.push(hasCleanTables(byPosition) ? byPosition : fileOrder[n - 1]);
  }
  return pages;
}
