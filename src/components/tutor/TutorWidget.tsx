"use client";

import { useRef, useState } from "react";
import type { TutorReply } from "@/lib/tutor/types";
import { TutorPanel } from "./TutorPanel";
import type { ActiveDocument, ChatMessage, HistoryMode } from "./types";
import styles from "./TutorWidget.module.css";

const PANEL_ID = "tutor-panel";

let nextId = 0;
const newId = () => `m${Date.now().toString(36)}-${(nextId++).toString(36)}`;

/**
 * Floating AI tutor (Phase 1: simulated).
 *
 * States: minimized (just the round button) or open (chat panel).
 * - Minimize keeps the conversation.
 * - Close ends the conversation for the current document and minimizes.
 *
 * Conversations are stored per document key ("collection/document"), so a
 * document's chat can never show up while another document is active.
 */
export function TutorWidget({ active }: { active: ActiveDocument | null }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<HistoryMode>("per-document");
  const [conversations, setConversations] = useState<Record<string, ChatMessage[]>>({});
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const launcherRef = useRef<HTMLButtonElement>(null);

  const key = active ? `${active.collectionId}/${active.documentId}` : null;

  // When the active document changes in "reset" mode, start fresh.
  const [lastKey, setLastKey] = useState(key);
  if (lastKey !== key) {
    setLastKey(key);
    if (mode === "reset") setConversations({});
  }

  const messages = key ? (conversations[key] ?? []) : [];

  const append = (docKey: string, message: ChatMessage) =>
    setConversations((prev) => ({ ...prev, [docKey]: [...(prev[docKey] ?? []), message] }));

  async function send(text: string) {
    if (!active || !key) return;
    const docKey = key;
    append(docKey, { id: newId(), role: "user", text });
    setPending((p) => ({ ...p, [docKey]: true }));
    try {
      const response = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collectionId: active.collectionId, documentId: active.documentId, message: text }),
      });
      if (!response.ok) throw new Error(`Tutor request failed (${response.status})`);
      const reply = (await response.json()) as TutorReply;
      append(docKey, {
        id: newId(),
        role: "assistant",
        text: reply.text,
        simulated: reply.simulated,
        sectionRefs: reply.sectionRefs,
      });
    } catch {
      append(docKey, {
        id: newId(),
        role: "assistant",
        text: "The tutor couldn't be reached. Please try again.",
        isError: true,
      });
    } finally {
      setPending((p) => ({ ...p, [docKey]: false }));
    }
  }

  const minimize = () => {
    setOpen(false);
    requestAnimationFrame(() => launcherRef.current?.focus());
  };

  const close = () => {
    if (key) setConversations((prev) => ({ ...prev, [key]: [] }));
    minimize();
  };

  const changeMode = (next: HistoryMode) => {
    setMode(next);
    // Switching to "reset" keeps only the current document's chat.
    if (next === "reset" && key) setConversations((prev) => ({ [key]: prev[key] ?? [] }));
  };

  return (
    <div className={styles.root}>
      {open ? (
        <TutorPanel
          id={PANEL_ID}
          active={active}
          messages={messages}
          pending={key ? Boolean(pending[key]) : false}
          mode={mode}
          onModeChange={changeMode}
          onSend={send}
          onMinimize={minimize}
          onClose={close}
        />
      ) : (
        <button
          ref={launcherRef}
          type="button"
          className={styles.launcher}
          aria-expanded={false}
          aria-controls={PANEL_ID}
          aria-label="Open AI tutor"
          onClick={() => setOpen(true)}
        >
          <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.2 3.6c-.5.4-1.3.1-1.3-.6V16A2.5 2.5 0 0 1 4 13.5z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path d="M8.5 9.5h7M8.5 12.5h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          {messages.length > 0 && <span className={styles.dot} aria-hidden="true" />}
        </button>
      )}
    </div>
  );
}
