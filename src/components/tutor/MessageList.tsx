"use client";

import { useEffect, useRef } from "react";
import type { ChatMessage } from "./types";
import styles from "./MessageList.module.css";

interface MessageListProps {
  messages: ChatMessage[];
  pending: boolean;
  documentTitle?: string;
}

/** The conversation. New messages are announced to screen readers (role="log"). */
export function MessageList({ messages, pending, documentTitle }: MessageListProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, pending]);

  return (
    <div className={styles.list} role="log" aria-live="polite" aria-label="Conversation">
      {messages.length === 0 && (
        <p className={styles.empty}>
          {documentTitle
            ? `Ask a question about “${documentTitle}”. In Phase 1, replies are simulated.`
            : "Open a document to start a conversation."}
        </p>
      )}
      {messages.map((m) => (
        <div key={m.id} className={styles.message} data-role={m.role} data-error={m.isError || undefined}>
          {m.simulated && <span className={styles.label}>Simulated response</span>}
          <p className={styles.text}>{m.text}</p>
          {m.sectionRefs && m.sectionRefs.length > 0 && (
            <ul className={styles.refs}>
              {m.sectionRefs.map((ref) => (
                <li key={ref.sectionId}>
                  <a href={`#${ref.sectionId}`}>{ref.heading}</a>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
      {pending && (
        <p className={styles.pending} aria-label="Tutor is replying">
          …
        </p>
      )}
      <div ref={endRef} />
    </div>
  );
}
