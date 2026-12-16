// Shows a block of text pulled from a PDF as readable paragraphs, list items,
// bold subheadings and tables. The work of telling them apart is in lib/paragraphs.ts;
// this only decides how each kind looks.

import { toBlocks } from "@/lib/paragraphs";
import { DataTable } from "./DataTable";

export function SectionText({ text }: { text: string }) {
  const blocks = toBlocks(text);
  if (!blocks.length) return null;

  return (
    <div className="space-y-3 leading-7">
      {blocks.map((b, i) => {
        if (b.kind === "table") {
          // A little extra space around tables, like around headings.
          return (
            <div key={i} className="py-2">
              <DataTable table={b} />
            </div>
          );
        }
        if (b.kind === "heading") {
          // Unnumbered subheading, e.g. "Summer Hours". Extra space above
          // (except at the very top) separates it from the text before it.
          return (
            <h3 key={i} className={`font-semibold ${i > 0 ? "pt-4" : ""}`}>
              {b.text}
            </h3>
          );
        }
        if (b.kind === "item") {
          // List items: indent the item and hang its marker to the left.
          return (
            <p key={i} className="pl-6 -indent-4">
              {b.text}
            </p>
          );
        }
        return <p key={i}>{b.text}</p>;
      })}
    </div>
  );
}
