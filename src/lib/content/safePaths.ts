import path from "node:path";

/**
 * Path safety.
 *
 * Rule of thumb for this project: text from a URL never becomes a file path.
 * URLs carry ids; ids are looked up in the registry built from a directory
 * scan; only paths found by that scan are ever opened. These helpers are the
 * second line of defence for the scan itself.
 */

/** Names the scanner should skip: hidden files, "_meta" files, odd characters. */
export function isIgnoredName(name: string): boolean {
  return (
    name.startsWith(".") ||
    name.startsWith("_") ||
    name.includes("/") ||
    name.includes("\\") ||
    name.includes("\0")
  );
}

/**
 * Joins `parts` onto `root` and guarantees the result stays inside `root`.
 * Throws if it would escape (e.g. via "..").
 */
export function resolveInside(root: string, ...parts: string[]): string {
  const absoluteRoot = path.resolve(root);
  const target = path.resolve(absoluteRoot, ...parts);
  if (target !== absoluteRoot && !target.startsWith(absoluteRoot + path.sep)) {
    throw new Error("Path escapes the content directory");
  }
  return target;
}

/** Path relative to the content root, for log messages (never absolute). */
export function displayPath(root: string, target: string): string {
  return path.relative(path.resolve(root), target).split(path.sep).join("/");
}
