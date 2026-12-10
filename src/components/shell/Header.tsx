import Link from "next/link";
import type { Ref } from "react";
import { HamburgerButton } from "./HamburgerButton";
import styles from "./Header.module.css";

interface HeaderProps {
  ref?: Ref<HTMLButtonElement>;
  sidebarOpen: boolean;
  sidebarId: string;
  onToggleSidebar: () => void;
}

export function Header({ ref, sidebarOpen, sidebarId, onToggleSidebar }: HeaderProps) {
  return (
    <header className={styles.header}>
      <HamburgerButton ref={ref} expanded={sidebarOpen} controls={sidebarId} onClick={onToggleSidebar} />
      <Link href="/" className={styles.brand}>
        Site GUI
      </Link>
    </header>
  );
}
