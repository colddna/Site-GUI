"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { findByPath, type NavCollection } from "@/lib/nav";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { Header } from "./Header";
import { Sidebar } from "@/components/navigation/Sidebar";
import { TutorWidget } from "@/components/tutor/TutorWidget";
import styles from "./AppShell.module.css";

/** Desktop layout starts here. Keep in sync with AppShell.module.css. */
const DESKTOP_QUERY = "(min-width: 1024px)";
const SIDEBAR_ID = "site-sidebar";

interface AppShellProps {
  nav: NavCollection[];
  children: ReactNode;
}

/**
 * The page frame: header, collapsible sidebar, reading area and tutor.
 *
 * Sidebar behaviour:
 * - Desktop: open by default, sits beside the document; collapsing it widens
 *   the reading area.
 * - Tablet/phone: closed by default, slides over the document; Esc, the
 *   backdrop, or picking a document closes it.
 */
export function AppShell({ nav, children }: AppShellProps) {
  const pathname = usePathname();
  const active = findByPath(nav, pathname);
  const isDesktop = useMediaQuery(DESKTOP_QUERY);

  // null = "use the default for this screen size"
  const [override, setOverride] = useState<boolean | null>(null);
  const [lastIsDesktop, setLastIsDesktop] = useState(isDesktop);
  if (lastIsDesktop !== isDesktop) {
    // Crossing the breakpoint returns to that size's default.
    setLastIsDesktop(isDesktop);
    setOverride(null);
  }
  const sidebarOpen = override ?? isDesktop;
  const isDrawer = !isDesktop;

  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);

  const closeDrawer = useCallback(() => {
    setOverride(false);
    menuButtonRef.current?.focus();
  }, []);

  const toggleSidebar = () => {
    const next = !sidebarOpen;
    setOverride(next);
    // On small screens, move focus into the drawer so keyboard users land in it.
    if (next && isDrawer) requestAnimationFrame(() => sidebarRef.current?.focus());
  };

  // Esc closes the drawer on small screens.
  useEffect(() => {
    if (!(isDrawer && sidebarOpen)) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeDrawer();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isDrawer, sidebarOpen, closeDrawer]);

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to document
      </a>
      <Header
        ref={menuButtonRef}
        sidebarOpen={sidebarOpen}
        sidebarId={SIDEBAR_ID}
        onToggleSidebar={toggleSidebar}
      />
      <div className={styles.body} data-sidebar-open={sidebarOpen}>
        <Sidebar
          ref={sidebarRef}
          id={SIDEBAR_ID}
          nav={nav}
          activeHref={active?.document.href}
          activeCollectionId={active?.collection.id}
          open={sidebarOpen}
          onNavigate={isDrawer ? () => setOverride(false) : undefined}
        />
        {isDrawer && sidebarOpen && (
          <div className={styles.backdrop} onClick={closeDrawer} aria-hidden="true" />
        )}
        <main id="main-content" className={styles.main} tabIndex={-1}>
          {children}
        </main>
      </div>
      <TutorWidget
        active={
          active
            ? {
                collectionId: active.collection.id,
                collectionTitle: active.collection.title,
                documentId: active.document.id,
                title: active.document.title,
              }
            : null
        }
      />
    </>
  );
}
