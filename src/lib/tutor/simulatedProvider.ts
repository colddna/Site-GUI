import type { SectionRef, TutorDocumentContext, TutorProvider } from "./types";

const STOP_WORDS = new Set([
  "about", "after", "again", "also", "because", "before", "being", "could", "does", "doing",
  "from", "have", "here", "into", "just", "like", "mean", "means", "more", "much", "only",
  "other", "should", "some", "than", "that", "their", "them", "then", "there", "these",
  "they", "this", "what", "when", "where", "which", "while", "with", "would", "your",
]);

/** Words worth matching: 4+ letters, not a stop word. */
function keywords(text: string): string[] {
  const words = text.toLowerCase().match(/[a-z0-9]{4,}/g) ?? [];
  return [...new Set(words.filter((w) => !STOP_WORDS.has(w)))];
}

/**
 * Finds up to `limit` sections that mention words from the question.
 * This is plain keyword matching, used only so the simulated tutor can
 * demonstrate "jump to section" links. It is not retrieval or AI.
 */
export function matchSections(question: string, document: TutorDocumentContext, limit = 2): SectionRef[] {
  const words = keywords(question);
  if (words.length === 0) return [];
  return document.sections
    .filter((s) => s.heading)
    .map((s) => {
      const haystack = `${s.heading} ${s.body}`.toLowerCase();
      const score = words.reduce((n, w) => n + (haystack.includes(w) ? 1 : 0), 0);
      return { ref: { sectionId: s.id, heading: s.heading }, score };
    })
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((m) => m.ref);
}

export const simulatedProvider: TutorProvider = {
  async reply(question, document) {
    const sectionRefs = matchSections(question, document);
    const lines = [
      "No AI is connected yet.",
      `When the tutor goes live, it will answer questions like this using only "${document.title}".`,
    ];
    if (sectionRefs.length > 0) {
      lines.push("These sections contain words from your question:");
    }
    return { text: lines.join(" "), simulated: true, sectionRefs };
  },
};
