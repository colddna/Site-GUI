// Who is logged in.
//
// There is no real login yet, so this returns a stand-in user. The name comes
// from SITE_USER in .env.local, or "Guest" if that isn't set. When real login
// is added later, only this file changes: the sidebar keeps calling
// getCurrentUser() and doesn't care where the name came from.

export type User = {
  name: string;
  initials: string; // shown in the round avatar
};

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

export async function getCurrentUser(): Promise<User> {
  const name = process.env.SITE_USER?.trim() || "Guest";
  return { name, initials: initialsOf(name) };
}
