"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import { MessageList } from "./MessageList";
import { MessageInput } from "./MessageInput";
import type { ActiveDocument, ChatMessage, HistoryMode } from "./types";
import styles from "./TutorPanel.module.css";

interface TutorPanelProps {
  id: string;
  active: ActiveDocument | null;
  messages: ChatMessage[];
  pending: boolean;
  mode: HistoryMode;
  onModeChange: (mode: HistoryMode) => void;
  onSend: (text: string) => void;
  onMinimize: () => void;
  onClose: () => void;
}

export function TutorPanel(props: TutorPanelProps) {
  const { id, active, messages, pending, mode, onModeChange, onSend, onMinimize, onClose } = props;
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Put the cursor in the message box when the panel opens.
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      onMinimize();
    }
  };

  return (
    <section
      id={id}
      className={styles.panel}
      role="dialog"
      aria-modal="false"
      aria-labelledby={`${id}-title`}
      onKeyDown={onKeyDown}
    >
      <header className={styles.header}>
        <h2 id={`${id}-title`} className={styles.title}>
          AI Tutor <span className={styles.badge}>Simulated</span>
        </h2>
        <button type="button" className={styles.iconButton} aria-label="Minimize tutor" onClick={onMinimize}>
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
        <button
          type="button"
          className={styles.iconButton}
          aria-label="Close tutor and clear this chat"
          title="Close and clear this chat"
          onClick={onClose}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </header>

      <div className={styles.context}>
        <p className={styles.contextLine}>
          <span className={styles.contextLabel}>Active document</span>
          <span className={styles.contextValue}>{active ? active.title : "None selected"}</span>
        </p>
        <label className={styles.mode}>
          <span>Chat history</span>
          <select value={mode} onChange={(e) => onModeChange(e.target.value as HistoryMode)}>
            <option value="per-document">Keep per document</option>
            <option value="reset">Reset on switch</option>
          </select>
        </label>
      </div>

      <MessageList messages={messages} pending={pending} documentTitle={active?.title} />

      <MessageInput ref={inputRef} disabled={!active || pending} onSend={onSend} />
    </section>
  );
}
