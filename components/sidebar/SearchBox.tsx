"use client";

// The search box at the bottom of the sidebar, just above the user card.
//
//  - Type to search; the list above switches from the tree to results.
//  - The × button or Esc clears it and brings the tree back.
//  - Ctrl+K (Cmd+K on Mac) jumps to the box from anywhere, opening the
//    sidebar first if it's hidden.

import { useEffect, useRef } from "react";
import { useSearch } from "./SearchProvider";
import { useSidebar } from "./SidebarProvider";

export function SearchBox() {
  const { query, setQuery } = useSearch();
  const { open, toggle } = useSidebar();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!open) toggle();
        // Wait one tick so a just-opened sidebar can take focus.
        setTimeout(() => input.current?.focus(), 0);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, toggle]);

  return (
    <div className="p-2">
      <div className="relative">
        {/* Magnifying glass, drawn inside the box on the left. */}
        <svg
          aria-hidden
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-zinc-400"
        >
          <circle cx="8.5" cy="8.5" r="5.25" />
          <path d="M12.5 12.5l4 4" strokeLinecap="round" />
        </svg>

        <input
          ref={input}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setQuery("");
              input.current?.blur();
            }
          }}
          placeholder="Search…"
          aria-label="Search documents"
          className="w-full rounded-md border border-zinc-300 bg-white py-1.5 pl-8 pr-14 text-sm outline-none placeholder:text-zinc-400 focus:border-zinc-500 focus:ring-2 focus:ring-zinc-200 dark:border-zinc-700 dark:bg-zinc-950 dark:focus:border-zinc-500 dark:focus:ring-zinc-800"
        />

        {/* Right side: a clear button while there's text, otherwise the shortcut hint. */}
        <div className="absolute right-1.5 top-1/2 -translate-y-1/2">
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                input.current?.focus();
              }}
              aria-label="Clear search"
              className="grid size-6 place-items-center rounded text-zinc-400 hover:bg-zinc-200 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" className="size-3.5">
                <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
              </svg>
            </button>
          ) : (
            <kbd className="rounded border border-zinc-300 px-1 font-sans text-[10px] text-zinc-400 dark:border-zinc-700">
              Ctrl K
            </kbd>
          )}
        </div>
      </div>
    </div>
  );
}
