import matter from "gray-matter";
import { isValidId, sectionBaseId, extractCustomId, uniqueId } from "../ids";
import type { DocumentSection, LoadedDocument } from "../types";
import type { DocumentLoader } from "./types";

const ATX_HEADING = /^ {0,3}(#{1,6})[ \t]+(.+?)[ \t]*#*[ \t]*$/;
const FENCE = /^ {0,3}(`{3,}|~{3,})/;

/**
 * Splits Markdown into sections at each "#"-style heading.
 *
 * Headings inside fenced code blocks are ignored. "Underlined" (setext)
 * headings are not split on; they render normally inside their section.
 */
export function splitSections(body: string): DocumentSection[] {
  const sections: DocumentSection[] = [];
  const used = new Set<string>();
  let current: { level: number; heading: string; lines: string[]; id: string } = {
    level: 0,
    heading: "",
    lines: [],
    id: "intro",
  };
  let fence: string | null = null;

  const push = () => {
    const text = current.lines.join("\n").replace(/^\n+|\s+$/g, "");
    // Skip an empty intro (the common case: the file starts with a heading).
    if (current.level === 0 && !text) return;
    sections.push({ id: current.id, level: current.level, heading: current.heading, body: text });
  };

  for (const line of body.split(/\r?\n/)) {
    const fenceMatch = FENCE.exec(line);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      if (fence === null) fence = marker[0].repeat(marker.length);
      else if (marker[0] === fence[0] && marker.length >= fence.length) fence = null;
      current.lines.push(line);
      continue;
    }

    const heading = fence === null ? ATX_HEADING.exec(line) : null;
    if (!heading) {
      current.lines.push(line);
      continue;
    }

    if (current.level === 0) {
      // Reserve "intro" only if there was text before the first heading.
      if (current.lines.join("").trim()) used.add("intro");
    }
    push();
    const raw = heading[2];
    current = {
      level: heading[1].length,
      heading: extractCustomId(raw).text,
      lines: [],
      id: uniqueId(sectionBaseId(raw), used),
    };
  }
  push();
  return sections;
}

export const markdownLoader: DocumentLoader = {
  format: "markdown",
  extensions: [".md", ".markdown"],
  load(raw: string): LoadedDocument {
    const { data, content } = matter(raw);
    const sections = splitSections(content);
    const firstH1 = sections.find((s) => s.level === 1);

    const meta: LoadedDocument["meta"] = {};
    if (typeof data.id === "string" && isValidId(data.id)) meta.id = data.id;
    if (typeof data.title === "string" && data.title.trim()) meta.title = data.title.trim();
    if (typeof data.order === "number" && Number.isFinite(data.order)) meta.order = data.order;

    return { meta, inferredTitle: firstH1?.heading, sections };
  },
};
