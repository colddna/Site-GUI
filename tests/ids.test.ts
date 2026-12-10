import { describe, expect, it } from "vitest";
import {
  slugify,
  stripOrderPrefix,
  orderFromName,
  titleFromName,
  sectionBaseId,
  uniqueId,
  isValidId,
} from "../src/lib/content/ids";

describe("ids", () => {
  it("slugifies text", () => {
    expect(slugify("Article 1 — Recognition")).toBe("article-1-recognition");
    expect(slugify("  Café & Co.  ")).toBe("cafe-co");
  });

  it("handles ordering prefixes", () => {
    expect(stripOrderPrefix("02-article-2")).toBe("article-2");
    expect(orderFromName("02-article-2")).toBe(2);
    expect(orderFromName("article-2")).toBeUndefined();
    expect(titleFromName("01-hours_of-work")).toBe("Hours of work");
  });

  it("builds section ids from heading numbers", () => {
    expect(sectionBaseId("Article 12 — Wages")).toBe("art-12");
    expect(sectionBaseId("12.03 Overtime")).toBe("s-12-03");
    expect(sectionBaseId("Section 4.1: Scope")).toBe("sec-4-1");
    expect(sectionBaseId("Part IV Remedies")).toBe("part-iv");
  });

  it("is stable when heading wording changes", () => {
    expect(sectionBaseId("3.02 Step Progression")).toBe(sectionBaseId("3.02 Progression Through Steps"));
  });

  it("prefers explicit {#id} markers, then text slugs", () => {
    expect(sectionBaseId("Step 1 — Informal {#step-1}")).toBe("step-1");
    expect(sectionBaseId("Purpose and Scope")).toBe("purpose-and-scope");
    expect(sectionBaseId("Civil matters")).toBe("civil-matters");
  });

  it("de-duplicates ids", () => {
    const used = new Set<string>();
    expect(uniqueId("a", used)).toBe("a");
    expect(uniqueId("a", used)).toBe("a-2");
    expect(uniqueId("a", used)).toBe("a-3");
  });

  it("validates ids", () => {
    expect(isValidId("article-1")).toBe(true);
    expect(isValidId("../etc")).toBe(false);
    expect(isValidId("Article-1")).toBe(false);
    expect(isValidId("")).toBe(false);
  });
});
