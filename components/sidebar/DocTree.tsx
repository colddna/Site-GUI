"use client";

// The list in the middle of the sidebar. It's a tree that can nest as deep
// as the document goes:
//
//   ▾ CSEA Agreement 2024-2027         document at the top level (link to its contents page)
//       Article 1 – Term of Agreement  article (link)
//     ▾ Article 24 – Prof. Development article with sections (link + arrow)
//         24.1 Professional Development  section (link)
//         24.2 Enrollment in College...  section (link)
//   ▾ GETTING STARTED                  folder (just folds open/shut)
//       Welcome                        document inside a folder
//
// Rules for what's open:
//  - Folders and top-level documents start open.
//  - Anything that contains the page you're on opens by itself, so after
//    clicking 24.1 you can see where you are.
//  - Clicking a link that has children opens it. The arrow opens or shuts it
//    without leaving the page.
//
// It's a client component because it needs usePathname() (which page is open)
// and useState() (what you opened or shut).

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { DocFolder } from "@/lib/content";
import { headingOf, type OutlineNode } from "@/lib/outline";

type TreeNode = {
  key: string; // unique across the whole tree
  label: React.ReactNode;
  href?: string; // folders have no page of their own
  kind: "folder" | "doc" | "part";
  children: TreeNode[];
  defaultOpen?: boolean;
};

// Turn the folders → documents → parts data into one tree shape.
function buildTree(folders: DocFolder[]): TreeNode[] {
  const parts = (slug: string, nodes: OutlineNode[]): TreeNode[] =>
    nodes.map((n) => ({
      key: `${slug}/${n.id}`,
      href: `/doc/${slug}/${n.id}`,
      kind: "part",
      label: headingOf(n),
      children: parts(slug, n.children),
    }));

  const docNode = (doc: DocFolder["docs"][number], topLevel: boolean): TreeNode => ({
    key: doc.slug,
    href: `/doc/${doc.slug}`,
    kind: "doc",
    label: doc.title,
    // A top-level document is a main item: it starts open, showing its articles.
    defaultOpen: topLevel,
    children: doc.outline ? parts(doc.slug, doc.outline) : [],
  });

  return folders.flatMap((folder): TreeNode[] =>
    // Files directly in content/ (folder "") go at the top, with no folder row.
    folder.name === ""
      ? folder.docs.map((doc) => docNode(doc, true))
      : [
          {
            key: `folder:${folder.name}`,
            kind: "folder",
            label: folder.name,
            defaultOpen: true,
            children: folder.docs.map((doc) => docNode(doc, false)),
          },
        ],
  );
}

function containsPath(node: TreeNode, pathname: string): boolean {
  return node.href === pathname || node.children.some((c) => containsPath(c, pathname));
}

export function DocTree({ folders }: { folders: DocFolder[] }) {
  const pathname = usePathname();
  // Only what you opened or shut by hand is stored. Everything else follows
  // the rules above.
  const [manual, setManual] = useState<Record<string, boolean>>({});
  const tree = buildTree(folders);

  if (tree.length === 0) {
    return <p className="px-3 py-2 text-sm text-zinc-500">No documents yet. Add files to content/.</p>;
  }

  const isOpen = (n: TreeNode) => manual[n.key] ?? (n.defaultOpen || containsPath(n, pathname));
  const setOpen = (n: TreeNode, open: boolean) => setManual((m) => ({ ...m, [n.key]: open }));

  return (
    <ul className="space-y-0.5">
      {tree.map((n) => (
        <TreeItem key={n.key} node={n} depth={0} pathname={pathname} isOpen={isOpen} setOpen={setOpen} />
      ))}
    </ul>
  );
}

function TreeItem({
  node,
  depth,
  pathname,
  isOpen,
  setOpen,
}: {
  node: TreeNode;
  depth: number;
  pathname: string;
  isOpen: (n: TreeNode) => boolean;
  setOpen: (n: TreeNode, open: boolean) => void;
}) {
  const hasChildren = node.children.length > 0;
  const open = hasChildren && isOpen(node);
  const active = node.href === pathname;

  // Keep the current item visible: if you land on 31 from a link, the
  // sidebar list scrolls down to it.
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const indent = { paddingLeft: `${depth * 0.75 + 0.25}rem` };

  const arrow = hasChildren ? (
    <button
      type="button"
      onClick={() => setOpen(node, !open)}
      aria-expanded={open}
      aria-label={open ? "Collapse" : "Expand"}
      className="grid size-6 shrink-0 place-items-center rounded text-zinc-400 hover:bg-zinc-300 hover:text-zinc-900 dark:hover:bg-zinc-700 dark:hover:text-zinc-100"
    >
      <svg viewBox="0 0 20 20" fill="currentColor" className={`size-3.5 transition-transform ${open ? "rotate-90" : ""}`}>
        <path d="M7 5l6 5-6 5V5z" />
      </svg>
    </button>
  ) : (
    <span className="size-6 shrink-0" /> // keeps leaf items lined up with their siblings
  );

  let row: React.ReactNode;
  if (node.kind === "folder") {
    // The whole row toggles; there's no page to go to.
    row = (
      <button
        type="button"
        onClick={() => setOpen(node, !open)}
        aria-expanded={open}
        style={indent}
        className="flex w-full items-center gap-0.5 rounded-md py-1 pr-2 text-xs font-semibold uppercase tracking-wide text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800"
      >
        <svg viewBox="0 0 20 20" fill="currentColor" className={`size-6 p-1.5 transition-transform ${open ? "rotate-90" : ""}`}>
          <path d="M7 5l6 5-6 5V5z" />
        </svg>
        {node.label}
      </button>
    );
  } else {
    row = (
      <div
        style={indent}
        className={`flex items-start gap-0.5 rounded-md pr-2 ${
          active
            ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
            : "text-zinc-700 hover:bg-zinc-200 dark:text-zinc-300 dark:hover:bg-zinc-800"
        }`}
      >
        <span className="pt-0.5">{arrow}</span>
        <Link
          ref={ref}
          href={node.href!}
          aria-current={active ? "page" : undefined}
          onClick={() => hasChildren && setOpen(node, true)}
          className={`min-w-0 flex-1 py-1.5 text-sm leading-snug ${node.kind === "doc" ? "font-medium" : ""}`}
        >
          {node.label}
        </Link>
      </div>
    );
  }

  return (
    <li>
      {row}
      {open && (
        <ul className="mt-0.5 space-y-0.5">
          {node.children.map((c) => (
            <TreeItem key={c.key} node={c} depth={depth + 1} pathname={pathname} isOpen={isOpen} setOpen={setOpen} />
          ))}
        </ul>
      )}
    </li>
  );
}
