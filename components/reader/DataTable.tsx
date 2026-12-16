// Draws a table found in the PDF text (see "Tables" in lib/paragraphs.ts),
// such as the salary schedules in Exhibit B.
//
//  - Header row (if the table has one) on a shaded background. Labels of
//    three or more words go on two lines, breaking after the second word
//    ("YEARS OF" / "SERVICE"), so a table with long labels like Article 20's
//    stays narrow enough to fit the page without scrolling sideways.
//  - When there's a header, the first column labels each row (the range
//    number, or the job title), so it's bold.
//  - Numbers are right-aligned with equal-width digits, so their columns line
//    up and are easy to compare down a column.
//  - Every other row is lightly shaded, to keep your place across a wide row.
//  - Tables of sentences (Exhibit C's questions and answers) are drawn
//    differently: any cell longer than LONG_CELL characters makes it a text
//    table, where cells wrap onto several lines, rows line up along the top,
//    and the header labels wrap naturally instead of breaking after two words.
//  - Only if the window is too narrow for a table does it scroll sideways,
//    inside its own box, instead of pushing the page wider than the window.

import { isNum, type TableBlock } from "@/lib/paragraphs";

// "MAXIMUM CAP in HOURS" -> "MAXIMUM CAP" / "in HOURS". One or two words stay
// on one line.
function HeaderLabel({ text }: { text: string }) {
  const words = text.split(" ");
  if (words.length < 3) return <>{text}</>;
  return (
    <>
      {words.slice(0, 2).join(" ")}
      <br />
      {words.slice(2).join(" ")}
    </>
  );
}

const LONG_CELL = 40;

export function DataTable({ table }: { table: TableBlock }) {
  const { header, rows } = table;
  const rowLabels = header !== null; // first column names each row
  const textTable = rows.some((row) => row.some((cell) => cell.length > LONG_CELL));

  // Classes that differ between number tables and text tables.
  const headCell = textTable ? "min-w-[9rem] align-bottom" : "whitespace-nowrap align-bottom";
  const bodyCell = textTable ? "min-w-[9rem] py-2 align-top leading-relaxed" : "whitespace-nowrap py-1.5";

  const align = (cell: string) => (isNum(cell) ? "text-right" : "text-left");

  return (
    <div className="overflow-x-auto rounded-md border border-zinc-200 dark:border-zinc-800">
      <table className="w-full border-collapse text-sm tabular-nums">
        {header && (
          <thead className="bg-zinc-100 dark:bg-zinc-800/60">
            <tr>
              {header.map((cell, c) => (
                <th
                  key={c}
                  scope="col"
                  className={`${headCell} px-3 py-2 font-semibold leading-snug ${c === 0 ? "text-left" : align(rows[0]?.[c] ?? "")}`}
                >
                  {textTable ? cell : <HeaderLabel text={cell} />}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map((row, r) => (
            <tr
              key={r}
              className="border-t border-zinc-200 even:bg-zinc-50 dark:border-zinc-800 dark:even:bg-zinc-900/60"
            >
              {row.map((cell, c) =>
                rowLabels && c === 0 ? (
                  <th key={c} scope="row" className={`${bodyCell} px-3 font-semibold ${align(cell)}`}>
                    {cell}
                  </th>
                ) : (
                  <td key={c} className={`${bodyCell} px-3 ${align(cell)}`}>
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
