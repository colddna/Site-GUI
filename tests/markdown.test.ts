import { describe, expect, it } from "vitest";
import { markdownLoader, splitSections } from "../src/lib/content/loaders/markdown";

describe("markdown loader", () => {
  it("splits on headings and keeps body text", () => {
    const sections = splitSections("# Article 1 — Recognition\n\nIntro.\n\n## 1.01 Unit\n\nBody text.\n");
    expect(sections.map((s) => [s.id, s.level, s.heading])).toEqual([
      ["art-1", 1, "Article 1 — Recognition"],
      ["s-1-01", 2, "1.01 Unit"],
    ]);
    expect(sections[1].body).toBe("Body text.");
  });

  it("keeps text before the first heading as an intro section", () => {
    const sections = splitSections("Preamble.\n\n# Title\n");
    expect(sections[0]).toMatchObject({ id: "intro", level: 0, body: "Preamble." });
  });

  it("ignores headings inside code fences", () => {
    const sections = splitSections("# A\n\n```\n# not a heading\n```\n");
    expect(sections).toHaveLength(1);
    expect(sections[0].body).toContain("# not a heading");
  });

  it("de-duplicates repeated headings", () => {
    const ids = splitSections("## Notes\n\n## Notes\n").map((s) => s.id);
    expect(ids).toEqual(["notes", "notes-2"]);
  });

  it("reads front matter and the first H1", () => {
    const doc = markdownLoader.load("---\nid: custom-id\norder: 5\n---\n# Real Title\n\nText\n");
    expect(doc.meta).toEqual({ id: "custom-id", order: 5 });
    expect(doc.inferredTitle).toBe("Real Title");
  });

  it("ignores invalid front matter ids", () => {
    expect(markdownLoader.load("---\nid: ../../x\n---\n# T\n").meta.id).toBeUndefined();
  });
});
