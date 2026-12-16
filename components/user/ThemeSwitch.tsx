"use client";

// The Light / Dark / System switch on the user page.
//
// Clicking a choice does two things at once:
//  1. changes the class on <html> so the colors change immediately, and
//  2. saves the choice in a cookie for a year, so the server sends every
//     page in those colors from then on (no flash on reload).
//
// It's built from radio buttons (only one can be picked), styled as a row of
// three buttons, so keyboards and screen readers treat it as one choice.

import { useState } from "react";
import { THEME_COOKIE, THEMES, themeClass, type Theme } from "@/lib/theme";

const LABELS: Record<Theme, string> = { light: "Light", dark: "Dark", system: "System" };

// Small icons: a sun, a moon, and a screen.
const ICONS: Record<Theme, React.ReactNode> = {
  light: (
    <>
      <circle cx="10" cy="10" r="3.25" />
      <path d="M10 2.5v1.75M10 15.75v1.75M2.5 10h1.75M15.75 10h1.75M4.7 4.7l1.24 1.24M14.06 14.06l1.24 1.24M4.7 15.3l1.24-1.24M14.06 5.94l1.24-1.24" />
    </>
  ),
  dark: <path d="M16 12.5A6.5 6.5 0 0 1 7.5 4a6.5 6.5 0 1 0 8.5 8.5z" />,
  system: (
    <>
      <rect x="2.75" y="3.75" width="14.5" height="10" rx="1.5" />
      <path d="M7 16.75h6M10 13.75v3" />
    </>
  ),
};

// Steps 1 and 2 above, kept outside the component: they change the page
// itself, not the component's own state.
function applyTheme(theme: Theme) {
  const html = document.documentElement;
  html.classList.remove("light", "dark");
  const cls = themeClass(theme);
  if (cls) html.classList.add(cls);
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=31536000; samesite=lax`;
}

export function ThemeSwitch({ initial }: { initial: Theme }) {
  const [theme, setTheme] = useState<Theme>(initial);

  function choose(next: Theme) {
    setTheme(next);
    applyTheme(next);
  }

  return (
    <div
      role="radiogroup"
      aria-label="Appearance"
      className="inline-flex rounded-lg border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-900"
    >
      {THEMES.map((t) => (
        <label
          key={t}
          className={`flex cursor-pointer items-center gap-2 rounded-md px-3 py-1.5 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-zinc-400 ${
            theme === t
              ? "bg-white font-medium text-zinc-900 shadow-sm dark:bg-zinc-700 dark:text-zinc-100"
              : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          }`}
        >
          <input
            type="radio"
            name="theme"
            value={t}
            checked={theme === t}
            onChange={() => choose(t)}
            className="sr-only"
          />
          <svg
            aria-hidden
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-4"
          >
            {ICONS[t]}
          </svg>
          {LABELS[t]}
        </label>
      ))}
    </div>
  );
}
