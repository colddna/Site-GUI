// The signed-in user, pinned to the bottom-left of the sidebar.
// A server component: it just displays what it's given, with no state.

import type { User } from "@/lib/user";

export function UserCard({ user }: { user: User }) {
  return (
    <div className="flex items-center gap-3 px-3 py-3">
      <div
        aria-hidden
        className="grid size-8 shrink-0 place-items-center rounded-full bg-zinc-900 text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900"
      >
        {user.initials}
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{user.name}</p>
        <p className="text-xs text-zinc-500">Signed in</p>
      </div>
    </div>
  );
}
