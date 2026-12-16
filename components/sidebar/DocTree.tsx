"use client";

// The list of documents in the middle of the sidebar, grouped by folder.
// Each folder can be folded shut with its arrow, and the document you're
// reading is highlighted. It's a client component only because it needs
// usePathname() to know which page is open and useState() for the folding.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { DocFolder } from "@/lib/content";

export function DocTree({ folders }: { folders: DocFolder[] }) {
  const pathname = usePathname();
  const [closed, setClosed] = useState<Set<string>>(new Set());

  function toggleFolder(name: string) {
    setClosed((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }

  if (folders.length === 0) {
    return <p className="px-3 py-2 text-sm text-zinc-500">No documents yet. Add files to content/.</p>;
  }

  return (
    <ul className="space-y-1">
      {folders.map((folder) => {
        const isOpen = !closed.has(folder.name);
        return (
          <li key={folder.name}>
            <button
              type="button"
              onClick={() => toggleFolder(folder.name)}
              aria-expanded={isOpen}
              className="flex w-full items-center gap-1 rounded-md px-2 py-1.5 text-xs font-semibold uppercase tracking-wide text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800"
            >
              <svg
                viewBox="0 0 20 20"
                fill="currentColor"
                className={`size-3.5 transition-transform ${isOpen ? "rotate-90" : ""}`}
              >
                <path d="M7 5l6 5-6 5V5z" />
              </svg>
              {folder.name}
            </button>

            {isOpen && (
              <ul className="mt-0.5 space-y-0.5">
                {folder.docs.map((doc) => {
                  const href = `/doc/${doc.slug}`;
                  const active = pathname === href;
                  return (
                    <li key={doc.slug}>
                      <Link
                        href={href}
                        aria-current={active ? "page" : undefined}
                        className={`block truncate rounded-md py-1.5 pl-7 pr-2 text-sm ${
                          active
                            ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                            : "text-zinc-700 hover:bg-zinc-200 dark:text-zinc-300 dark:hover:bg-zinc-800"
                        }`}
                      >
                        {doc.title}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}
