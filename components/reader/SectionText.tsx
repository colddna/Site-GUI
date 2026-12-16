// Shows a block of text pulled from a PDF as readable paragraphs.
//
// Text from a PDF comes out one printed line at a time, so a paragraph arrives
// as several lines cut wherever the page edge was. Shown as-is, those breaks
// land in odd places in a narrower or wider window. This joins the lines of
// each paragraph back together. A new paragraph starts when:
//  - the line begins with a list marker: "•", "a.", "1.", "(c)", "A."
//  - the line before it was short (under 80 characters), meaning it ended
//    before reaching the page edge, so that's where a paragraph or list
//    item finished. Full printed lines here run about 95–112 characters.
//  - the line before it ended with "." or ":" and stopped a little short of
//    the page edge (under 95 characters), like the end of a list item.

const LIST_MARKER = /^(•|[a-zA-Z]\.|\d+(\.\d+)*\.|\([a-zA-Z0-9]+\))\s/;
const SHORT_LINE = 80;
const SHORT_SENTENCE_END = 95;

function toParagraphs(text: string): string[] {
  const paragraphs: string[] = [];
  let prev = "";
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) {
      prev = "";
      continue;
    }
    const startsNew =
      !paragraphs.length ||
      !prev ||
      LIST_MARKER.test(line) ||
      prev.length < SHORT_LINE ||
      (/[.:]$/.test(prev) && prev.length < SHORT_SENTENCE_END);
    if (startsNew) paragraphs.push(line);
    else paragraphs[paragraphs.length - 1] += " " + line;
    prev = line;
  }
  return paragraphs;
}

export function SectionText({ text }: { text: string }) {
  const paragraphs = toParagraphs(text);
  if (!paragraphs.length) return null;

  return (
    <div className="space-y-3 leading-7">
      {paragraphs.map((p, i) =>
        LIST_MARKER.test(p) ? (
          // List items: indent the item and hang its marker to the left.
          <p key={i} className="pl-6 -indent-4">
            {p}
          </p>
        ) : (
          <p key={i}>{p}</p>
        ),
      )}
    </div>
  );
}
