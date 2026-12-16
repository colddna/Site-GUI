"use client";

// Everything to the right of the sidebar. It has its own scroll, so a long
// document scrolls here while the sidebar stays put. When the sidebar is
// hidden, a show button appears in the top bar to bring it back.

import { useSidebar } from "./sidebar/SidebarProvider";
import { SidebarToggle } from "./sidebar/SidebarToggle";

export function MainArea({ children }: { children: React.ReactNode }) {
  const { open } = useSidebar();

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col">
      <div className="flex h-14 shrink-0 items-center px-3">{!open && <SidebarToggle />}</div>
      <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
