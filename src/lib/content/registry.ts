import { promises as fs } from "node:fs";
import { loaderFor } from "./loaders";
import { isIgnoredName, resolveInside, displayPath } from "./safePaths";
import { slugify, stripOrderPrefix, orderFromName, titleFromName, isValidId, uniqueId } from "./ids";
import type { Collection, ContentDocument, DocumentMeta, LoadedDocument } from "./types";

/**
 * The content registry: the only code that touches the content directory.
 *
 * Layout it expects:
 *   content/
 *     <collection-folder>/          one folder = one collection
 *       _collection.json            optional: { "title": "...", "order": 1 }
 *       01-some-document.md         one file = one document
 *
 * Every call re-scans the folder (cheap: one directory listing per collection),
 * so added, removed and renamed files show up on the next page load. Parsed
 * files are cached and reused until their size or modified time changes.
 */

export interface RegistryOptions {
  /** Absolute path of the content directory. */
  root: string;
  /** Files larger than this are skipped. Default 2 MB. */
  maxFileBytes?: number;
  /** Where warnings go. Default console.warn. */
  warn?: (message: string) => void;
}

/** Internal record: includes the file path, which must never reach the browser. */
interface ScannedDocument extends DocumentMeta {
  filePath: string;
  loaded: LoadedDocument;
}

interface ScannedCollection extends Omit<Collection, "documents"> {
  documents: ScannedDocument[];
}

interface CacheEntry {
  mtimeMs: number;
  size: number;
  format: string;
  loaded: LoadedDocument;
}

export interface ContentRegistry {
  listCollections(): Promise<Collection[]>;
  getDocument(collectionId: string, documentId: string): Promise<ContentDocument | null>;
}

const byOrderThenTitle = (a: { order: number; title: string }, b: { order: number; title: string }) =>
  a.order - b.order || a.title.localeCompare(b.title, undefined, { numeric: true });

export function createContentRegistry(options: RegistryOptions): ContentRegistry {
  const { root, maxFileBytes = 2 * 1024 * 1024, warn = (m: string) => console.warn(`[content] ${m}`) } = options;
  const cache = new Map<string, CacheEntry>();

  async function readCollectionMeta(dir: string): Promise<{ title?: string; order?: number }> {
    try {
      const raw = await fs.readFile(resolveInside(dir, "_collection.json"), "utf8");
      const data: unknown = JSON.parse(raw);
      if (!data || typeof data !== "object") return {};
      const { title, order } = data as Record<string, unknown>;
      return {
        title: typeof title === "string" && title.trim() ? title.trim() : undefined,
        order: typeof order === "number" && Number.isFinite(order) ? order : undefined,
      };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
        warn(`Ignoring unreadable ${displayPath(root, dir)}/_collection.json`);
      }
      return {};
    }
  }

  /** Loads one file through the cache. Returns null if it can't be used. */
  async function loadFile(filePath: string): Promise<CacheEntry | null> {
    const loader = loaderFor(filePath);
    if (!loader) return null;
    const stat = await fs.lstat(filePath);
    if (!stat.isFile()) return null;
    if (stat.size > maxFileBytes) {
      warn(`Skipping ${displayPath(root, filePath)}: larger than ${maxFileBytes} bytes`);
      return null;
    }
    const cached = cache.get(filePath);
    if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) return cached;

    const raw = await fs.readFile(filePath, "utf8");
    const entry: CacheEntry = { mtimeMs: stat.mtimeMs, size: stat.size, format: loader.format, loaded: loader.load(raw) };
    cache.set(filePath, entry);
    return entry;
  }

  async function scanCollection(folderName: string): Promise<ScannedCollection | null> {
    const dir = resolveInside(root, folderName);
    const meta = await readCollectionMeta(dir);
    const collectionId = slugify(stripOrderPrefix(folderName));
    if (!collectionId) return null;

    const entries = await fs.readdir(dir, { withFileTypes: true });
    const usedIds = new Set<string>();
    const documents: ScannedDocument[] = [];

    for (const entry of entries) {
      // Only real files: symlinks and sub-folders are skipped on purpose.
      if (!entry.isFile() || isIgnoredName(entry.name)) continue;
      const filePath = resolveInside(dir, entry.name);
      let file: CacheEntry | null;
      try {
        file = await loadFile(filePath);
      } catch {
        warn(`Skipping ${displayPath(root, filePath)}: could not be read`);
        continue;
      }
      if (!file) continue;

      const baseName = entry.name.replace(/\.[^.]+$/, "");
      const baseId = file.loaded.meta.id ?? slugify(stripOrderPrefix(baseName));
      if (!baseId) continue;
      const id = uniqueId(baseId, usedIds);
      if (id !== baseId) warn(`Duplicate document id "${baseId}" in ${folderName}; using "${id}"`);

      documents.push({
        id,
        collectionId,
        title: file.loaded.meta.title ?? file.loaded.inferredTitle ?? titleFromName(baseName),
        order: file.loaded.meta.order ?? orderFromName(baseName) ?? Number.MAX_SAFE_INTEGER,
        format: file.format,
        filePath,
        loaded: file.loaded,
      });
    }

    documents.sort(byOrderThenTitle);
    return {
      id: collectionId,
      title: meta.title ?? titleFromName(folderName),
      order: meta.order ?? orderFromName(folderName) ?? Number.MAX_SAFE_INTEGER,
      documents,
    };
  }

  async function scan(): Promise<ScannedCollection[]> {
    let entries;
    try {
      entries = await fs.readdir(resolveInside(root), { withFileTypes: true });
    } catch {
      warn("Content directory is missing or unreadable");
      return [];
    }
    const collections: ScannedCollection[] = [];
    const usedIds = new Set<string>();
    for (const entry of entries) {
      if (!entry.isDirectory() || isIgnoredName(entry.name)) continue;
      const collection = await scanCollection(entry.name);
      if (!collection || collection.documents.length === 0) continue;
      const id = uniqueId(collection.id, usedIds);
      if (id !== collection.id) warn(`Duplicate collection id "${collection.id}"; using "${id}"`);
      collection.id = id;
      for (const doc of collection.documents) doc.collectionId = id;
      collections.push(collection);
    }
    return collections.sort(byOrderThenTitle);
  }

  return {
    async listCollections() {
      const collections = await scan();
      // Strip internal fields (file paths, parsed bodies) before returning.
      return collections.map(({ documents, ...collection }) => ({
        ...collection,
        documents: documents.map(({ id, collectionId, title, order, format }) => ({
          id,
          collectionId,
          title,
          order,
          format,
        })),
      }));
    },

    async getDocument(collectionId, documentId) {
      // Reject anything that isn't a well-formed id before touching the disk.
      if (!isValidId(collectionId) || !isValidId(documentId)) return null;
      const collections = await scan();
      const collection = collections.find((c) => c.id === collectionId);
      const doc = collection?.documents.find((d) => d.id === documentId);
      if (!collection || !doc) return null;
      return {
        id: doc.id,
        collectionId: doc.collectionId,
        collectionTitle: collection.title,
        title: doc.title,
        order: doc.order,
        format: doc.format,
        sections: doc.loaded.sections,
      };
    },
  };
}
