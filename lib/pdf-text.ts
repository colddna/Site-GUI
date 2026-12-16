// Pulls the text out of a PDF page by page.
//
// There are three ways to read a page, and each is right for different pages:
//
//  A. File order: the order the PDF stores its text in. Right for ordinary
//     pages of paragraphs.
//  B. Position order: by where the text sits on the paper, keeping table
//     columns apart. Needed for tables of short cells. In file order, each
//     salary schedule's title came out AFTER its table, and the "Position /
//     Range" table came out as a column of numbers followed by a separate list
//     of names.
//  C. Text grid: for tables whose cells hold sentences that wrap over several
//     lines, like the question-and-answer grid in Exhibit C. Read line by line,
//     its four columns would be mixed together, so each cell's lines are
//     gathered back into whole sentences instead. See "Text grids" below.
//
// Each page uses B if that gives clean tables (hasCleanTables in
// lib/paragraphs.ts), else C if the page is a text grid, else A.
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

// 1 + 2. Group pieces into lines by height on the page, top to bottom, each
// line's pieces left to right.
function toLines(pieces: Piece[]): Line[] {
  const lines: Line[] = [];
  for (const p of [...pieces].sort((a, b) => b.y - a.y)) {
    const line = lines.find((l) => Math.abs(l.y - p.y) <= LINE_TOLERANCE);
    if (line) line.pieces.push(p);
    else lines.push({ y: p.y, pieces: [p] });
  }
  lines.sort((a, b) => b.y - a.y);
  for (const line of lines) line.pieces.sort((a, b) => a.x - b.x);
  return lines;
}

// 6. Page number from the bottom to the top.
function pageNumberFirst(text: string[]): string {
  const last = text[text.length - 1];
  if (last && /^\d+$/.test(last)) text.unshift(text.pop()!);
  return text.join("\n");
}

function positionOrder(lines: Line[]): string {
  // 3 + 4 + 5. Lines to text, with stacked column labels.
  return pageNumberFirst(stackColumnLabels(lines).filter((t): t is string => Boolean(t)));
}

// --- Text grids (way C) ----------------------------------------------------
//
// Exhibit C is a grid: a question in the first column, then an answer for
// each of three kinds of leave. Every cell wraps over several lines:
//
//   I am eligible if:   I have a pregnancy-       I have a new child (via   ...
//                       related disability and my birth, adoption, or ...
//
// 1. Find the columns: x positions where text starts on at least
//    MIN_COLUMN_LINES lines. Needs 3 or more columns, and some line in a cell
//    starting with a lowercase letter (a sign that sentences wrap in cells).
// 2. The grid runs from the first line with text in two or more columns (the
//    column headings; a title above the grid is one piece of text, so it's
//    left out) to the last line with text in any column.
// 3. Each piece of text goes to the column it starts in: the last column
//    starting at or before it. This is done piece by piece, not by gaps,
//    because a sentence that fills its column can end only a few points
//    before the next column starts.
// 4. Rows: a new row starts where a new question starts in the first column:
//    after a line with nothing there, or after a question that ended with "?"
//    or ":" (questions sometimes follow each other with no gap).
// 5. Lines before the first question form a row with an empty first cell:
//    on the first page that's the column headings, and on later pages it's
//    the rest of a row cut off by the page break. lib/paragraphs.ts uses the
//    first as the header and joins the second to the row above it.
// 6. Each cell's lines are joined into one: with a space, or with nothing
//    after a hyphen at the end of a line ("pregnancy-" + "related"). Each row
//    is written as one line, cells separated by tabs, like any other table.

const COLUMN_SNAP = 6; // points; text starting this close to a column is in it
const MIN_COLUMN_LINES = 6;
const MIN_GRID_COLUMNS = 3;

function joinCellLines(parts: string[]): string {
  return parts.reduce((out, part) => {
    if (!out) return part;
    if (/\p{L}-$/u.test(out)) return out + part; // "pregnancy-" + "related"
    return out + " " + part;
  }, "");
}

function textGrid(allLines: Line[]): string | null {
  // The printed page number at the bottom sits under a column; set it aside
  // so it isn't read as part of an answer. It's put back first, as usual.
  const bottom = allLines[allLines.length - 1];
  const pageNumber = bottom && /^\d+$/.test(lineToText(bottom)) ? lineToText(bottom) : null;
  const lines = pageNumber ? allLines.slice(0, -1) : allLines;

  // 1. Columns.
  const starts: { x: number; lines: number }[] = [];
  for (const line of lines) {
    const cells = cellsOf(line);
    if (cells.length < 2) continue;
    for (const c of cells) {
      const col = starts.find((s) => Math.abs(s.x - c.x0) <= COLUMN_SNAP);
      if (col) col.lines++;
      else starts.push({ x: c.x0, lines: 1 });
    }
  }
  const columns = starts
    .filter((s) => s.lines >= MIN_COLUMN_LINES)
    .map((s) => s.x)
    .sort((a, b) => a - b);
  if (columns.length < MIN_GRID_COLUMNS) return null;

  // 3. Each line as one list of text pieces per column.
  const columnOf = (x: number) => {
    let col = -1;
    columns.forEach((c, k) => {
      if (c - COLUMN_SNAP <= x) col = k;
    });
    return col;
  };
  const grid = lines.map((line) => {
    const cols: string[][] = columns.map(() => []);
    let outside = false; // text left of the first column
    for (const p of line.pieces) {
      const text = p.text.trim();
      if (!text) continue;
      const col = columnOf(p.x);
      if (col === -1) outside = true;
      else cols[col].push(text);
    }
    return { cols: cols.map((parts) => parts.join(" ")), outside };
  });
  const used = (g: (typeof grid)[number]) => g.cols.filter(Boolean).length;
  const wraps = grid.some((g) => g.cols.slice(1).some((t) => /^\p{Ll}/u.test(t)));
  if (!wraps) return null;

  // 2. Where the grid starts and ends.
  const first = grid.findIndex((g) => used(g) >= 2);
  let last = -1;
  grid.forEach((g, i) => {
    if (used(g) > 0 && !g.outside) last = i;
  });
  if (first === -1 || last < first) return null;

  // 4 + 5. Rows of cells, each cell a list of its lines.
  const rows: string[][][] = [];
  let prevHadQuestion = false;
  for (const g of grid.slice(first, last + 1)) {
    const hasQuestion = g.cols[0] !== "";
    const row = rows[rows.length - 1];
    const questionEnded = row ? /[?:]$/.test(row[0][row[0].length - 1] ?? "") : false;
    if (!row || (hasQuestion && (!prevHadQuestion || questionEnded))) rows.push(columns.map(() => []));
    const current = rows[rows.length - 1];
    g.cols.forEach((text, c) => text && current[c].push(text));
    prevHadQuestion = hasQuestion;
  }

  // 6. One line per row.
  const before = lines.slice(0, first).map(lineToText);
  const table = rows.map((row) => row.map(joinCellLines).join("\t"));
  const after = lines.slice(last + 1).map(lineToText);
  return [pageNumber ?? "", ...before, ...table, ...after].filter((t) => t !== "").join("\n");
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
    const lines = toLines(pieces);
    const byPosition = positionOrder(lines);
    pages.push(hasCleanTables(byPosition) ? byPosition : (textGrid(lines) ?? fileOrder[n - 1]));
  }
  return pages;
}
