// The light / dark choice, shared by the server (app/layout.tsx reads the
// cookie and sets the class on <html>) and the browser (the switch on the
// user page writes the cookie and changes the class right away).
//
// Saved in a cookie, not localStorage, for the same reason as the sidebar:
// the server can read it, so the page arrives in the right colors instead of
// flashing white before turning dark.

export const THEME_COOKIE = "theme";

export const THEMES = ["light", "dark", "system"] as const;
export type Theme = (typeof THEMES)[number];

// Anything missing or unexpected means "system".
export function parseTheme(value: string | undefined): Theme {
  return (THEMES as readonly string[]).includes(value ?? "") ? (value as Theme) : "system";
}

// The class for <html>: "light", "dark", or none for System (see globals.css).
export function themeClass(theme: Theme): string {
  return theme === "system" ? "" : theme;
}
