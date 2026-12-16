"use client";

// Shared search state for the sidebar. The search box (at the bottom) writes
// the query; the results list (in the middle, where the tree normally is)
// reads the results. They're in different parts of the sidebar, so they
// share this through React context, like SidebarProvider does for open/hidden.
//
// Each time the query changes, it waits 200 ms for you to stop typing, then
// asks /api/search. If you type again before the answer arrives, the old
// request is cancelled so a slow, out-of-date answer can't replace a newer one.

import { createContext, useContext, useEffect, useState } from "react";
import type { SearchResult } from "@/lib/search";

type Status = "idle" | "loading" | "done" | "error";

type SearchState = {
  query: string;
  setQuery: (q: string) => void;
  results: SearchResult[];
  status: Status;
  active: boolean; // true while there's something typed: show results, not the tree
};

const SearchContext = createContext<SearchState | null>(null);

const DELAY_MS = 200;

export function SearchProvider({ children }: { children: React.ReactNode }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const trimmed = query.trim();

  useEffect(() => {
    if (!trimmed) return; // nothing typed: the tree is shown, nothing to fetch

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setStatus("loading");
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, { signal: controller.signal });
        if (!res.ok) throw new Error(`search failed: ${res.status}`);
        const data: { results: SearchResult[] } = await res.json();
        setResults(data.results);
        setStatus("done");
      } catch (err) {
        if (!controller.signal.aborted) {
          console.error(err);
          setStatus("error");
        }
      }
    }, DELAY_MS);

    // Runs when the query changes again (or the sidebar goes away):
    // cancel the wait and any request still in flight.
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed]);

  return (
    <SearchContext value={{ query, setQuery, results, status, active: trimmed.length > 0 }}>{children}</SearchContext>
  );
}

export function useSearch(): SearchState {
  const state = useContext(SearchContext);
  if (!state) throw new Error("useSearch must be used inside <SearchProvider>");
  return state;
}
