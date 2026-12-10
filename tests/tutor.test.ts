import { describe, expect, it } from "vitest";
import { matchSections, simulatedProvider } from "../src/lib/tutor/simulatedProvider";

const doc = {
  title: "Article 3 — Wages",
  sections: [
    { id: "art-3", heading: "Article 3 — Wages", body: "" },
    { id: "s-3-03", heading: "3.03 Overtime", body: "Overtime is paid at time and a half." },
    { id: "s-3-02", heading: "3.02 Steps", body: "Advance after 2,080 hours." },
  ],
};

describe("simulated tutor", () => {
  it("always marks replies as simulated", async () => {
    const reply = await simulatedProvider.reply("hello", doc);
    expect(reply.simulated).toBe(true);
    expect(reply.text).toContain("Article 3 — Wages");
  });

  it("points to sections that share words with the question", () => {
    expect(matchSections("How is overtime paid?", doc).map((r) => r.sectionId)).toEqual(["s-3-03"]);
    expect(matchSections("what is this", doc)).toEqual([]);
  });
});
