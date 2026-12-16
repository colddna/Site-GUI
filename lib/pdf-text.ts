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
//  5. Column labels printed over several lines above a block of numbers,
//     like Article 20's vacation table, are stacked into one header line.
//     Each piece of a label goes to the number column it sits above, so
//         HOURS PER            MAXIMUM CAP in
//         MONTHS WORKED        HOURS
//     become "HOURS PER MONTHS WORKED" and "MAXIMUM CAP in HOURS". This works
//     piece by piece, so labels printed close together ("HOURS PER YEAR" and
//     "MAXIMUM CAP in", only 10 points apart) still land in their own columns.
//  6. The printed page number sits at the bottom of each page, so it comes out
//     as the last line. It's moved to the front, where lib/outline.ts looks
//     for it.

import { extractText, getDocumentProxy } from "unpdf";
import { hasCleanTables, isNum } from "./paragraphs";

const LINE_TOLERANCE = 5; // points; text lines here are 13–17 points apart
const COLUMN_GAP = 12; // points; a space is about 3
const MAX_LABEL_LINES = 3; // how many lines a column label can be printed over
const LABEL_LINE_GAP = 20; // points; label lines further apart than this aren't one label
const LIST_MARKER_THEN_TAB = /^(•|[a-zA-Z]\.|\d+(\.\d+)*\.|\([a-zA-Z0-9]+\))\t/;

type Piece = { x: number; y: number; width: number; text: string };

type Line = { y: number; pieces: Piece[] };
type Cell = { x0: number; x1: number; text: string };

// A line split into cells at wide gaps (step 3).
function cellsOf(line: Line): Cell[] {
  const cells: Cell[] = [];
  for (const p of line.pieces) {
    const cell = cells[cells.length - 1];
    if (cell && p.x - cell.x1 <= COLUMN_GAP) {
      const gap = p.x - cell.x1;
      if (gap > 1 && !cell.text.endsWith(" ") && !p.text.startsWith(" ")) cell.text += " ";
      cell.text += p.text;
      cell.x1 = p.x + p.width;
    } else {
      cells.push({ x0: p.x, x1: p.x + p.width, text: p.text });
    }
  }
  return cells.map((c) => ({ ...c, text: c.text.trim() }));
}

function lineToText(line: Line): string {
  return cellsOf(line)
    .map((c) => c.text)
    .join("\t")
    .trim()
    .replace(LIST_MARKER_THEN_TAB, "$1 ");
}

const isNumberRow = (cells: Cell[]) => cells.length >= 2 && cells.every((c) => isNum(c.text));
const isLabelRow = (cells: Cell[]) => cells.length >= 2 && !cells.some((c) => isNum(c.text));

// Step 5: returns one text line per input line; label lines that were stacked
// into a header become null (their text moved into the header line).
function stackColumnLabels(lines: Line[]): (string | null)[] {
  const out: (string | null)[] = lines.map(lineToText);
  for (let i = 0; i < lines.length; i++) {
    const row = cellsOf(lines[i]);
    // Only at the first row of a block of numbers.
    if (!isNumberRow(row) || (i > 0 && isNumberRow(cellsOf(lines[i - 1])))) continue;

    // Label lines directly above it, closest first.
    const labels: number[] = [];
    for (let j = i - 1; j >= 0 && labels.length < MAX_LABEL_LINES; j--) {
      const below = labels.length ? labels[labels.length - 1] : i;
      if (lines[j].y - lines[below].y > LABEL_LINE_GAP || !isLabelRow(cellsOf(lines[j]))) break;
      labels.push(j);
    }
    if (!labels.length) continue;

    // Put each label piece in the column whose center is nearest its own.
    const centers = row.map((c) => (c.x0 + c.x1) / 2);
    const header = row.map(() => "");
    for (const j of [...labels].reverse()) {
      for (const p of lines[j].pieces) {
        const mid = p.x + p.width / 2;
        let col = 0;
        centers.forEach((c, k) => {
          if (Math.abs(c - mid) < Math.abs(centers[col] - mid)) col = k;
        });
        header[col] = (header[col] + " " + p.text.trim()).trim();
      }
    }
    const top = labels[labels.length - 1];
    labels.forEach((j) => (out[j] = null));
    out[top] = header.join("\t");
  }
  return out;
}

function positionOrder(pieces: Piece[]): string {
  // 1 + 2. Group pieces into lines by height on the page, top to bottom,
  // each line's pieces left to right.
  const lines: Line[] = [];
  for (const p of [...pieces].sort((a, b) => b.y - a.y)) {
    const line = lines.find((l) => Math.abs(l.y - p.y) <= LINE_TOLERANCE);
    if (line) line.pieces.push(p);
    else lines.push({ y: p.y, pieces: [p] });
  }
  lines.sort((a, b) => b.y - a.y);
  for (const line of lines) line.pieces.sort((a, b) => a.x - b.x);

  // 3 + 4 + 5. Lines to text, with stacked column labels.
  const text = stackColumnLabels(lines).filter((t): t is string => Boolean(t));

  // 6. Page number from the bottom to the top.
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
