"use client";

import { useState, type Ref } from "react";
import type { NavCollection } from "@/lib/nav";
import { CollectionSelect } from "./CollectionSelect";
import { DocumentList } from "./DocumentList";
import styles from "./Sidebar.module.css";

interface SidebarProps {
  ref?: Ref<HTMLElement>;
  id: string;
  nav: NavCollection[];
  activeHref?: string;
  activeCollectionId?: string;
  open: boolean;
  /** Called after a document link is chosen (used to close the mobile drawer). */
  onNavigate?: () => void;
}

/**
 * Lists the documents found in the content folder.
 * A collection picker appears only when there is more than one folder.
 */
export function Sidebar({ ref, id, nav, activeHref, activeCollectionId, open, onNavigate }: SidebarProps) {
  const fallbackId = activeCollectionId ?? nav[0]?.id;
  const [chosenId, setChosenId] = useState(fallbackId);
  const [lastActive, setLastActive] = useState(activeCollectionId);
  if (lastActive !== activeCollectionId) {
    // Opening a document from another collection switches the picker to it.
    setLastActive(activeCollectionId);
    if (activeCollectionId) setChosenId(activeCollectionId);
  }
  const shown = nav.find((c) => c.id === chosenId) ?? nav[0];

  return (
    <nav
      ref={ref}
      id={id}
      className={styles.sidebar}
      data-open={open}
      aria-label="Documents"
      tabIndex={-1}
      inert={!open}
    >
      {nav.length > 1 && (
        <CollectionSelect collections={nav} value={shown?.id ?? ""} onChange={setChosenId} />
      )}
      {shown ? (
        <>
          <h2 className={styles.heading}>{shown.title}</h2>
          <DocumentList documents={shown.documents} activeHref={activeHref} onNavigate={onNavigate} />
        </>
      ) : (
        <p className={styles.empty}>No documents found.</p>
      )}
    </nav>
  );
}
