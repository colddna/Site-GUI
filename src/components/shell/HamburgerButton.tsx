import type { Ref } from "react";
import styles from "./HamburgerButton.module.css";

interface HamburgerButtonProps {
  ref?: Ref<HTMLButtonElement>;
  expanded: boolean;
  controls: string;
  onClick: () => void;
}

/** Three-bar menu button that shows and hides the navigation sidebar. */
export function HamburgerButton({ ref, expanded, controls, onClick }: HamburgerButtonProps) {
  return (
    <button
      ref={ref}
      type="button"
      className={styles.button}
      aria-expanded={expanded}
      aria-controls={controls}
      aria-label={expanded ? "Hide navigation" : "Show navigation"}
      onClick={onClick}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </button>
  );
}
