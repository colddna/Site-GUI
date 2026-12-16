// Draws a table found in the PDF text (see "Tables" in lib/paragraphs.ts),
// such as the salary schedules in Exhibit B.
//
//  - Header row (if the table has one) on a shaded background.
//  - When there's a header, the first column labels each row (the range
//    number, or the job title), so it's bold.
//  - Numbers are right-aligned with equal-width digits, so their columns line
//    up and are easy to compare down a column.
//  - Every other row is lightly shaded, to keep your place across a wide row.
//  - A wide table scrolls sideways inside its own box instead of pushing the
//    page wider than the window.

import { isNum, type TableBlock } from "@/lib/paragraphs";

export function DataTable({ table }: { table: TableBlock }) {
  const { header, rows } = table;
  const rowLabels = header !== null; // first column names each row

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
                  className={`whitespace-nowrap px-3 py-2 font-semibold ${c === 0 ? "text-left" : align(rows[0]?.[c] ?? "")}`}
                >
                  {cell}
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
                  <th key={c} scope="row" className={`whitespace-nowrap px-3 py-1.5 font-semibold ${align(cell)}`}>
                    {cell}
                  </th>
                ) : (
                  <td key={c} className={`whitespace-nowrap px-3 py-1.5 ${align(cell)}`}>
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
