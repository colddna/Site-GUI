import path from "node:path";
import { markdownLoader } from "./markdown";
import type { DocumentLoader } from "./types";

/** Every supported format. Add new loaders here. */
const LOADERS: DocumentLoader[] = [markdownLoader];

/** Finds the loader for a file name, or undefined if the format isn't supported. */
export function loaderFor(fileName: string): DocumentLoader | undefined {
  const ext = path.extname(fileName).toLowerCase();
  return LOADERS.find((loader) => loader.extensions.includes(ext));
}

export type { DocumentLoader };
