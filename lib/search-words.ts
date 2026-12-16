// How a search is turned into word patterns. Kept in its own file, with no
// server-only imports, so the server (to find matches) and the browser (to
// highlight them in results) use exactly the same rule.
//
// Rule: each word must match the START of a word, ignoring capitals.
//   "leav" finds "Leave" and "leaves"   (start of a word)
//   "jury" does NOT find "injury"       (middle of a word)

export function wordsOf(query: string): string[] {
  return query.toLowerCase().split(/\s+/).filter(Boolean);
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// One pattern per word. "(?<![\p{L}\p{N}])" means "not right after a letter
// or digit", i.e. the start of a word. Unlike \b, it also works for words
// that start with an accented letter.
export function patternsOf(query: string): RegExp[] {
  return wordsOf(query).map((w) => new RegExp(`(?<![\\p{L}\\p{N}])${escape(w)}`, "giu"));
}
