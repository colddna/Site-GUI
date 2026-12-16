// The user page, at /user. Opened by clicking your name at the bottom of the
// sidebar. Three parts:
//  - who's signed in (from lib/user.ts; real login later only changes that file)
//  - Appearance: the Light / Dark / System switch
//  - Keyboard shortcuts: every shortcut the app has, in one place

import { cookies } from "next/headers";
import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/user";
import { THEME_COOKIE, parseTheme } from "@/lib/theme";
import { ThemeSwitch } from "@/components/user/ThemeSwitch";

export const metadata: Metadata = { title: "Your account · Site GUI" };

const SHORTCUTS: { keys: string[]; action: string }[] = [
  { keys: ["Ctrl", "B"], action: "Hide or show the sidebar" },
  { keys: ["Ctrl", "K"], action: "Jump to the search box" },
  { keys: ["Esc"], action: "Clear the search (while typing in it)" },
];

export default async function UserPage() {
  const [user, cookieStore] = await Promise.all([getCurrentUser(), cookies()]);
  const theme = parseTheme(cookieStore.get(THEME_COOKIE)?.value);

  return (
    <div className="mx-auto max-w-2xl px-8 pb-16">
      {/* Who's signed in */}
      <div className="flex items-center gap-4">
        <div
          aria-hidden
          className="grid size-16 shrink-0 place-items-center rounded-full bg-zinc-900 text-xl font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900"
        >
          {user.initials}
        </div>
        <div>
          <h1 className="text-2xl font-semibold">{user.name}</h1>
          <p className="text-sm text-zinc-500">Signed in</p>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Appearance</h2>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          System follows your computer&apos;s light or dark setting.
        </p>
        <div className="mt-3">
          <ThemeSwitch initial={theme} />
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Keyboard shortcuts</h2>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">On a Mac, use Cmd instead of Ctrl.</p>
        <ul className="mt-3 divide-y divide-zinc-200 rounded-md border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
          {SHORTCUTS.map(({ keys, action }) => (
            <li key={action} className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm">
              <span>{action}</span>
              <span className="flex shrink-0 items-center gap-1">
                {keys.map((k, i) => (
                  <span key={k} className="flex items-center gap-1">
                    {i > 0 && <span className="text-zinc-400">+</span>}
                    <kbd className="rounded border border-zinc-300 bg-zinc-50 px-1.5 py-0.5 font-sans text-xs dark:border-zinc-700 dark:bg-zinc-900">
                      {k}
                    </kbd>
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
