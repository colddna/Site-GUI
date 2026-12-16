"use client";

// The sidebar frame. Three stacked rows inside a full-height column:
//
//   ┌──────────────────────┐
//   │ header   (fixed)     │  app name + hide button
//   ├──────────────────────┤
//   │ nav      (scrolls)   │  flex-1 + overflow-y-auto: only this part scrolls
//   │                      │
//   ├──────────────────────┤
//   │ footer   (fixed)     │  the signed-in user
//   └──────────────────────┘
//
// The tree and the user card are passed in as props (slots), so this
// component only handles the frame and the open/hidden animation.

import { useSidebar } from "./SidebarProvider";
import { SidebarToggle } from "./SidebarToggle";

export function Sidebar({
  title,
  nav,
  footer,
}: {
  title: string;
  nav: React.ReactNode;
  footer: React.ReactNode;
}) {
  const { open } = useSidebar();

  return (
    // The outer <aside> animates its width between 16rem and 0. The inner box
    // stays 16rem wide, so the text doesn't squash while it slides away.
    <aside
      id="app-sidebar"
      aria-label="Sidebar"
      inert={!open}
      className={`h-full shrink-0 overflow-hidden border-zinc-200 bg-zinc-50 transition-[width] duration-200 ease-out dark:border-zinc-800 dark:bg-zinc-900 ${
        open ? "w-64 border-r" : "w-0"
      }`}
    >
      <div className="flex h-full w-64 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-zinc-200 px-3 dark:border-zinc-800">
          <span className="font-semibold">{title}</span>
          <SidebarToggle />
        </header>

        <nav aria-label="Documents" className="min-h-0 flex-1 overflow-y-auto p-2">
          {nav}
        </nav>

        <footer className="shrink-0 border-t border-zinc-200 dark:border-zinc-800">{footer}</footer>
      </div>
    </aside>
  );
}
