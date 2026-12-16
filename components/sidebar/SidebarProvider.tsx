"use client";

// Holds one piece of state, "is the sidebar open?", and shares it with every
// component that needs it (the sidebar itself, the hide button inside it and
// the show button in the main area) through React context.
//
// The choice is saved in a cookie, not localStorage, because the server can
// read cookies. That lets the layout render the sidebar already open or
// already hidden on the first paint, so it never flashes open and then snaps
// shut on reload.

import { createContext, useCallback, useContext, useEffect, useState } from "react";

export const SIDEBAR_COOKIE = "sidebar-open";

type SidebarState = {
  open: boolean;
  toggle: () => void;
};

const SidebarContext = createContext<SidebarState | null>(null);

export function SidebarProvider({
  initialOpen,
  children,
}: {
  initialOpen: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(initialOpen);

  const toggle = useCallback(() => {
    setOpen((was) => {
      const next = !was;
      // Remember for a year. path=/ makes it apply on every page.
      document.cookie = `${SIDEBAR_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
      return next;
    });
  }, []);

  // Keyboard shortcut: Ctrl+B (Cmd+B on Mac) hides or shows the sidebar.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        toggle();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle]);

  return <SidebarContext value={{ open, toggle }}>{children}</SidebarContext>;
}

// Any client component inside the provider calls this to read or flip the state.
export function useSidebar(): SidebarState {
  const state = useContext(SidebarContext);
  if (!state) throw new Error("useSidebar must be used inside <SidebarProvider>");
  return state;
}
