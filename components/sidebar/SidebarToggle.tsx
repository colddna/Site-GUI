"use client";

// One button used in two places:
//  - inside the sidebar header, where it hides the sidebar
//  - at the top of the main area, where it shows the sidebar again
// The icon and label change with the state; the action is always toggle().

import { useSidebar } from "./SidebarProvider";

export function SidebarToggle({ className = "" }: { className?: string }) {
  const { open, toggle } = useSidebar();
  const label = open ? "Hide sidebar" : "Show sidebar";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      aria-expanded={open}
      aria-controls="app-sidebar"
      title={`${label} (Ctrl+B)`}
      className={`grid size-8 place-items-center rounded-md text-zinc-500 hover:bg-zinc-200 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 ${className}`}
    >
      {/* A panel icon: a box with a divider on the left. */}
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className="size-5">
        <rect x="2.75" y="3.75" width="14.5" height="12.5" rx="2" />
        <path d="M7.5 3.75v12.5" />
      </svg>
    </button>
  );
}
