"use client";

// The list of matches, shown in the middle of the sidebar while there's
// something in the search box. Each result shows:
//   Article 22 – Leaves              (heading, matched words highlighted)
//   CSEA Agreement 2024-2027         (which document)
//   …donate earned sick leave to…    (a bit of the text around the match)
// Clicking one opens that part; the results stay so you can try the next.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { patternsOf } from "@/lib/search-words";
import { useSearch } from "./SearchProvider";

// Wraps every matched word in <mark>. The patterns are joined into one,
// inside ( ) so split() keeps the matches: odd-numbered pieces are matches.
function Highlight({ text, query }: { text: string; query: string }) {
  const patterns = patternsOf(query);
  if (!patterns.length) return <>{text}</>;
  const all = new RegExp(`(${patterns.map((p) => p.source).join("|")})`, "giu");
  return (
    <>
      {text.split(all).map((piece, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="rounded-sm bg-yellow-200 text-inherit dark:bg-yellow-700/60">
            {piece}
          </mark>
        ) : (
          piece
        ),
      )}
    </>
  );
}

export function SearchResults() {
  const { query, results, status } = useSearch();
  const pathname = usePathname();

  let summary: string;
  if (status === "error") summary = "Search isn't working right now.";
  else if (status === "loading" && !results.length) summary = "Searching…";
  else if (!results.length) summary = `No matches for “${query.trim()}”`;
  else summary = `${results.length === 50 ? "First 50" : results.length} ${results.length === 1 ? "match" : "matches"}`;

  return (
    <div aria-live="polite">
      <p className="px-2 py-1.5 text-xs font-semibold uppercase tracking-wide text-zinc-500">{summary}</p>
      <ul className="space-y-0.5">
        {results.map((r) => {
          const active = r.href === pathname;
          return (
            <li key={r.href}>
              <Link
                href={r.href}
                aria-current={active ? "page" : undefined}
                className={`block rounded-md px-2 py-2 ${
                  active ? "bg-zinc-200 dark:bg-zinc-800" : "hover:bg-zinc-200 dark:hover:bg-zinc-800"
                }`}
              >
                <span className="block text-sm font-medium leading-snug">
                  <Highlight text={r.heading} query={query} />
                </span>
                <span className="block text-xs text-zinc-500">{r.docTitle}</span>
                {r.snippet && (
                  <span className="mt-1 line-clamp-3 block text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                    <Highlight text={r.snippet} query={query} />
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
