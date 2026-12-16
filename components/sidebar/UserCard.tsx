"use client";

// The signed-in user, pinned to the bottom-left of the sidebar. The whole
// card is a link to the user page (/user), where the light / dark switch and
// the keyboard shortcuts are. It's highlighted while you're on that page,
// like the current document in the tree, which is why it needs usePathname()
// and so runs in the browser.

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { User } from "@/lib/user";

export function UserCard({ user }: { user: User }) {
  const active = usePathname() === "/user";

  return (
    <div className="p-2 pt-0">
      <Link
        href="/user"
        aria-current={active ? "page" : undefined}
        title="Your account and settings"
        className={`flex items-center gap-3 rounded-md px-2 py-2 ${
          active ? "bg-zinc-200 dark:bg-zinc-800" : "hover:bg-zinc-200 dark:hover:bg-zinc-800"
        }`}
      >
        <div
          aria-hidden
          className="grid size-8 shrink-0 place-items-center rounded-full bg-zinc-900 text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900"
        >
          {user.initials}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="text-xs text-zinc-500">Signed in</p>
        </div>
        {/* A small gear: this card leads to settings. */}
        <svg
          aria-hidden
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="size-4 shrink-0 text-zinc-400"
        >
          <circle cx="10" cy="10" r="2.5" />
          <path d="M10 2.75v2M10 15.25v2M2.75 10h2M15.25 10h2M4.87 4.87l1.42 1.42M13.71 13.71l1.42 1.42M4.87 15.13l1.42-1.42M13.71 6.29l1.42-1.42" strokeLinecap="round" />
        </svg>
      </Link>
    </div>
  );
}
