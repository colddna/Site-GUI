// Reads documents straight from the content/ folder on disk.
//
// content/
//   CSEA Agreement 2024-2027.pdf  -> no folder (top level), slug "csea-agreement-2024-2027"
//   Getting Started/welcome.md    -> folder "Getting Started", slug "welcome"
//
// A file directly in content/ has folder "" and shows at the top level of the
// sidebar. A file in a subfolder shows under that folder's name.
//
// Supported files: .md and .txt (read as text) and .pdf (text pulled out page
// by page with unpdf). This runs on the server only (it uses Node's fs).
// Phase 2 of the build plan replaces it with SQLite, but the functions below
// keep the same shape, so the sidebar and reader won't need to change.

import fs from "node:fs/promises";
import path from "node:path";
import { extractText, getDocumentProxy } from "unpdf";
import { buildOutline, toNodes, type OutlineNode, type Section } from "./outline";

const CONTENT_DIR = path.join(process.cwd(), "content");

export type DocType = "md" | "txt" | "pdf";

export type DocSummary = {
  slug: string; // used in the URL: /doc/[slug]
  title: string; // shown in the sidebar
  folder: string; // the sidebar group it sits under; "" for the top level
  type: DocType;
  // The document's parts (articles and their sections) for the sidebar, or
  // null if it has no table of contents to split it by.
  outline: OutlineNode[] | null;
};

export type DocFolder = {
  name: string;
  docs: DocSummary[];
};

export type Doc = DocSummary & {
  // The document's text, one entry per page. Markdown and text files are a
  // single page; a PDF has one entry per printed page.
  pages: string[];
  // The same parts with their text, for the reader. See lib/outline.ts.
  sections: Section[] | null;
};

function typeOf(fileName: string): DocType | null {
  const ext = path.extname(fileName).toLowerCase().slice(1);
  return ext === "md" || ext === "txt" || ext === "pdf" ? ext : null;
}

function slugOf(fileName: string): string {
  return path
    .parse(fileName)
    .name.toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// Markdown: the first "# Heading" line. Everything else (including PDFs,
// whose built-in titles are often leftovers from the program that made them):
// the file name.
function titleOf(fileName: string, type: DocType, firstPage: string): string {
  const heading = type === "md" ? firstPage.match(/^#\s+(.+)$/m) : null;
  return heading ? heading[1].trim() : path.parse(fileName).name;
}

async function readPages(filePath: string, type: DocType): Promise<string[]> {
  if (type !== "pdf") return [await fs.readFile(filePath, "utf8")];
  const data = new Uint8Array(await fs.readFile(filePath));
  // verbosity 0 hides harmless font warnings pdf.js prints to the console.
  const pdf = await getDocumentProxy(data, { verbosity: 0 });
  const { text } = await extractText(pdf, { mergePages: false });
  return text;
}

// Pulling text out of a 46-page PDF takes a moment, and the sidebar asks for
// the list on every page load. So each file's result is kept in memory and
// reused until the file's modified time changes.
const cache = new Map<string, { mtimeMs: number; doc: Doc }>();

async function readFileAsDoc(folder: string, file: string, type: DocType): Promise<Doc> {
  const filePath = path.join(CONTENT_DIR, folder, file);
  const { mtimeMs } = await fs.stat(filePath);
  const hit = cache.get(filePath);
  if (hit && hit.mtimeMs === mtimeMs) return hit.doc;

  const pages = await readPages(filePath, type);
  // Only PDFs are split for now; Markdown files are short single pages.
  const sections = type === "pdf" ? buildOutline(pages) : null;
  const doc: Doc = {
    slug: slugOf(file),
    title: titleOf(file, type, pages[0] ?? ""),
    folder,
    type,
    pages,
    sections,
    outline: sections && toNodes(sections),
  };
  cache.set(filePath, { mtimeMs, doc });
  return doc;
}

async function readAll(): Promise<Doc[]> {
  let entries;
  try {
    entries = await fs.readdir(CONTENT_DIR, { withFileTypes: true });
  } catch {
    return []; // no content/ folder yet
  }

  const jobs: Promise<Doc>[] = [];
  // Files directly in content/: top level, no folder.
  for (const e of entries) {
    const type = e.isFile() ? typeOf(e.name) : null;
    if (type) jobs.push(readFileAsDoc("", e.name, type));
  }
  // Files one folder down.
  for (const folder of entries.filter((e) => e.isDirectory()).map((e) => e.name)) {
    for (const file of await fs.readdir(path.join(CONTENT_DIR, folder))) {
      const type = typeOf(file);
      if (type) jobs.push(readFileAsDoc(folder, file, type));
    }
  }
  return Promise.all(jobs);
}

// Everything the sidebar needs: folders in A-Z order, each with its documents.
// The top-level group (name "") sorts first, so those documents sit above the
// folders.
export async function listFolders(): Promise<DocFolder[]> {
  const byFolder = new Map<string, DocSummary[]>();
  for (const { slug, title, folder, type, outline } of await readAll()) {
    if (!byFolder.has(folder)) byFolder.set(folder, []);
    byFolder.get(folder)!.push({ slug, title, folder, type, outline });
  }
  return [...byFolder.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, docs]) => ({
      name,
      docs: docs.sort((a, b) => a.title.localeCompare(b.title)),
    }));
}

// Every document with its full text, for search (lib/search.ts).
export async function listDocs(): Promise<Doc[]> {
  return readAll();
}

// One document, for the reader page. Returns null if the slug doesn't exist.
export async function getDoc(slug: string): Promise<Doc | null> {
  return (await readAll()).find((d) => d.slug === slug) ?? null;
}
