/**
 * Stable identifier helpers.
 *
 * Ids end up in URLs and in section anchors that future AI features will cite,
 * so they must not change when something cosmetic changes. Rules:
 *   - Documents: front matter `id` if given, else the file name without its
 *     "01-" ordering prefix and extension ("02-article-2.md" -> "article-2").
 *   - Sections: an explicit "{#my-id}" at the end of the heading wins; else the
 *     heading's number ("Article 12" -> "art-12", "12.03 Overtime" -> "s-12-03");
 *     else a slug of the heading text.
 */

/** Turns any text into a lowercase, URL-safe slug. */
export function slugify(text: string, maxLength = 80): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // drop accents
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLength)
    .replace(/-+$/g, "");
}

const ORDER_PREFIX = /^(\d+)[-_.\s]+/;

/** "02-article-2" -> "article-2" */
export function stripOrderPrefix(name: string): string {
  return name.replace(ORDER_PREFIX, "");
}

/** "02-article-2" -> 2, "article" -> undefined */
export function orderFromName(name: string): number | undefined {
  const match = ORDER_PREFIX.exec(name);
  return match ? Number(match[1]) : undefined;
}

/** "article-2" -> "Article 2" (used when a document has no title of its own). */
export function titleFromName(name: string): string {
  const words = stripOrderPrefix(name).replace(/[-_]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** True if a string is an acceptable id (also used to validate URL segments). */
export function isValidId(id: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) && id.length <= 80;
}

const CUSTOM_ID = /\s*\{#([A-Za-z0-9][A-Za-z0-9-]*)\}\s*$/;

/** Splits "Wages {#wages}" into { text: "Wages", customId: "wages" }. */
export function extractCustomId(heading: string): { text: string; customId?: string } {
  const match = CUSTOM_ID.exec(heading);
  if (!match) return { text: heading.trim() };
  return { text: heading.replace(CUSTOM_ID, "").trim(), customId: slugify(match[1]) };
}

const NUMBERED_HEADING =
  /^(?:(article|section|chapter|part|appendix|schedule)\s+)?(\d+(?:\.\d+)*|[ivxlc]+(?=[\s.:)\-–—]|$))(?=[\s.:)\-–—]|$)/i;

const PREFIXES: Record<string, string> = {
  article: "art",
  section: "sec",
  chapter: "ch",
  part: "part",
  appendix: "app",
  schedule: "sch",
};

/**
 * Builds an id from a heading's number, if it has one.
 * "Article 12 — Wages" -> "art-12", "12.03 Overtime" -> "s-12-03".
 * Returns undefined for headings without a leading number.
 */
export function idFromHeadingNumber(heading: string): string | undefined {
  const match = NUMBERED_HEADING.exec(heading.trim());
  if (!match) return undefined;
  const [, word, number] = match;
  // A bare roman numeral with no keyword ("I think…") is too ambiguous.
  if (!word && !/\d/.test(number)) return undefined;
  const prefix = word ? PREFIXES[word.toLowerCase()] : "s";
  return `${prefix}-${number.toLowerCase().replace(/\./g, "-")}`;
}

/** Produces the base (not yet de-duplicated) id for a section heading. */
export function sectionBaseId(heading: string): string {
  const { text, customId } = extractCustomId(heading);
  if (customId) return customId;
  const fromNumber = idFromHeadingNumber(text);
  if (fromNumber) return fromNumber;
  const slug = slugify(text);
  if (!slug) return "section";
  // HTML ids may start with a digit, but CSS selectors cannot; keep it simple.
  return /^\d/.test(slug) ? `s-${slug}` : slug;
}

/** Returns `base`, or `base-2`, `base-3`… if already used. Records the result. */
export function uniqueId(base: string, used: Set<string>): string {
  let id = base;
  let n = 2;
  while (used.has(id)) id = `${base}-${n++}`;
  used.add(id);
  return id;
}
