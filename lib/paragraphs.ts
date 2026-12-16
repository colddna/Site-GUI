// Turns a block of text pulled from a PDF into paragraphs, list items,
// subheadings and tables. Used by components/reader/SectionText.tsx to
// display them.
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

export type TextBlock = { kind: "paragraph" | "item" | "heading"; text: string };
export type TableBlock = { kind: "table"; header: string[] | null; rows: string[][] };
export type Block = TextBlock | TableBlock;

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
  if (p.includes("\t")) return false; // column labels, like "MONTHS WORKED   HOURS"
  const words = p.replace(/:$/, "").match(/[\p{L}'’]+/gu) ?? [];
  const first = words[0];
  if (!first || !/^\p{Lu}/u.test(first)) return false;
  const allCaps = p === p.toUpperCase();
  const titleCase = words.every((w) => w.length < 4 || /^\p{Lu}/u.test(w));
  return allCaps || titleCase;
}

// --- Tables --------------------------------------------------------------
//
// lib/pdf-text.ts writes a tab wherever a line has a wide gap, i.e. between
// table columns. Here, MIN_TABLE_ROWS or more lines in a row with the same
// number of columns become a table: the salary schedules in Exhibit B, the
// vacation table in Article 20, the two-column holiday list in Article 19.
// A lone tabbed line, like "6% increase   Effective 1/1/24", is just text.
//
// Not a table: a run where some cell starts with a lowercase letter. That
// means sentences wrapping inside cells (the question-and-answer grid in
// Exhibit C), which reads better as ordinary text.
//
// The first row is the header when it reads like column names:
//  - its first cell is a word while the other rows start with numbers
//    ("Range" over 11, 12, 13...), or
//  - none of its cells are numbers while the other rows have some
//    ("Position | Range" over "Athletic Trainer | 1"), or
//  - its first cell is empty, the usual blank top-left corner above a column
//    of row labels (Exhibit C's "PDL | CFRA | FMLA" over its questions).
//
// A later row whose first cell is empty is the rest of the row above it, cut
// off by a page break (Exhibit C), so its cells are added to that row.

const MIN_TABLE_ROWS = 3;
const NUMBER = /^[$]?[\d,.]+%?$|^\d+\s*[-–]\s*\d+$/; // 3057, $78,579, 17.65, 50%, 0-5

const cellsOf = (line: string) => line.split("\t").map((c) => c.trim());
export const isNum = (c: string) => NUMBER.test(c); // also used by components/reader/DataTable.tsx
const wrapsText = (rows: string[][]) => rows.some((r) => r.some((c) => /^\p{Ll}/u.test(c)));

function toTable(rows: string[][]): TableBlock {
  const [first, ...rest] = rows;
  const restStartWithNumbers = rest.every((r) => isNum(r[0]));
  const restHaveNumbers = rest.some((r) => r.some(isNum));
  const isHeader =
    first[0] === "" || (!isNum(first[0]) && restStartWithNumbers) || (!first.some(isNum) && restHaveNumbers);
  if (!isHeader) return { kind: "table", header: null, rows };

  // A blank top-left corner over a column of questions (each row label ends
  // in "?" or ":", like Exhibit C's) is labeled "Question".
  const header = [...first];
  if (header[0] === "" && rest.every((r) => /[?:]$/.test(r[0]))) header[0] = "Question";
  return { kind: "table", header, rows: rest };
}

function joinContinuations(rows: string[][]): string[][] {
  const out: string[][] = [];
  for (const row of rows) {
    const above = out[out.length - 1];
    if (above && row[0] === "") above.forEach((cell, c) => (above[c] = [cell, row[c]].filter(Boolean).join(" ")));
    else out.push([...row]);
  }
  return out;
}

// Splits lines into tables and ordinary lines, in order. Ordinary lines keep
// their tabs here; callers decide what to do with them.
type Segment = TableBlock | { kind: "line"; text: string };

function segment(text: string): Segment[] {
  const lines = text.split("\n");
  const out: Segment[] = [];
  for (let i = 0; i < lines.length; ) {
    const columns = cellsOf(lines[i]).length;
    if (columns >= 2) {
      let end = i + 1;
      while (end < lines.length && cellsOf(lines[end]).length === columns) end++;
      const rows = joinContinuations(lines.slice(i, end).map(cellsOf));
      if (rows.length >= MIN_TABLE_ROWS && !wrapsText(rows)) {
        out.push(toTable(rows));
        i = end;
        continue;
      }
    }
    out.push({ kind: "line", text: lines[i] });
    i++;
  }
  return out;
}

// Used by lib/pdf-text.ts to decide, page by page, whether reading the page by
// position gives clean tables. True when the page has at least one table and
// almost every tabbed line belongs to one (a couple of stray ones, like
// "6% increase   Effective 1/1/24" above a schedule, are fine).
const MAX_STRAY_TABBED_LINES = 2;

export function hasCleanTables(text: string): boolean {
  const parts = segment(text);
  const tables = parts.filter((p) => p.kind === "table").length;
  const stray = parts.filter((p) => p.kind === "line" && p.text.includes("\t")).length;
  return tables > 0 && stray <= MAX_STRAY_TABBED_LINES;
}

// Tables plus paragraphs: ordinary lines are joined into paragraphs. Tabs
// left in them (column gaps that weren't part of a table) are kept for now so
// toBlocks can tell such lines aren't headings, then turned into spaces.
function paragraphsAndTables(text: string): (string | TableBlock)[] {
  const out: (string | TableBlock)[] = [];
  let plain: string[] = [];
  const flush = () => {
    out.push(...toParagraphs(plain.join("\n")));
    plain = [];
  };
  for (const part of segment(text)) {
    if (part.kind === "table") {
      flush();
      out.push(part);
    } else {
      plain.push(part.text);
    }
  }
  flush();
  return out;
}

// Table titles: a heading-looking line of 3+ words with a table coming up
// within TITLE_LOOKAHEAD steps, with only short lines between, is a heading
// too. That makes "Classified Monthly Salary Schedule 2023-24" bold even
// though "6% increase   Effective 1/1/24" sits between it and its table. The
// 3-word minimum keeps one-word labels like "Step" plain.
const TITLE_LOOKAHEAD = 3;

function tableComesUp(units: (string | TableBlock)[], i: number): boolean {
  for (let k = i + 1; k <= i + TITLE_LOOKAHEAD && k < units.length; k++) {
    const u = units[k];
    if (typeof u !== "string") return true;
    if (u.length >= LONG_PARAGRAPH) return false;
  }
  return false;
}

const wordCount = (p: string) => (p.match(/[\p{L}]+/gu) ?? []).length;

export function toBlocks(text: string): Block[] {
  const units = paragraphsAndTables(text);
  const blocks: Block[] = [];

  units.forEach((p, i) => {
    if (typeof p !== "string") {
      blocks.push(p); // a table
      return;
    }
    const next = units[i + 1];
    const prev = blocks[blocks.length - 1];
    // A table counts as content a heading can introduce.
    const followedByContent =
      next !== undefined && (typeof next !== "string" || next.length >= LONG_PARAGRAPH || LIST_MARKER.test(next));
    const prevIsShortLine = prev && prev.kind === "paragraph" && prev.text.length < LONG_PARAGRAPH;

    const isTableTitle = wordCount(p) >= 3 && tableComesUp(units, i);

    if (looksLikeHeading(p) && ((followedByContent && !prevIsShortLine) || isTableTitle)) {
      blocks.push({ kind: "heading", text: p.replace(/:$/, "") });
    } else {
      blocks.push({ kind: LIST_MARKER.test(p) ? "item" : "paragraph", text: p.replace(/\t/g, " ") });
    }
  });
  return blocks;
}
