import Link from "next/link";
import type { NavDocument } from "@/lib/nav";
import styles from "./DocumentList.module.css";

interface DocumentListProps {
  documents: NavDocument[];
  activeHref?: string;
  onNavigate?: () => void;
}

export function DocumentList({ documents, activeHref, onNavigate }: DocumentListProps) {
  return (
    <ul className={styles.list}>
      {documents.map((doc) => {
        const current = doc.href === activeHref;
        return (
          <li key={doc.id}>
            <Link
              href={doc.href}
              className={styles.link}
              aria-current={current ? "page" : undefined}
              onClick={onNavigate}
            >
              {doc.title}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
