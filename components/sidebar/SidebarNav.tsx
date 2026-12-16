"use client";

// The middle of the sidebar: the document tree normally, the search results
// while something is typed in the search box.
//
// The tree is hidden rather than removed during a search, so the articles
// you had opened are still open when you clear the search.

import type { DocFolder } from "@/lib/content";
import { DocTree } from "./DocTree";
import { SearchResults } from "./SearchResults";
import { useSearch } from "./SearchProvider";

export function SidebarNav({ folders }: { folders: DocFolder[] }) {
  const { active } = useSearch();
  return (
    <>
      <div hidden={active}>
        <DocTree folders={folders} />
      </div>
      {active && <SearchResults />}
    </>
  );
}
