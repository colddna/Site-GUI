"use client";

import { useState, type FormEvent, type KeyboardEvent, type Ref } from "react";
import { MAX_MESSAGE_LENGTH } from "@/lib/tutor/types";
import styles from "./MessageInput.module.css";

interface MessageInputProps {
  ref?: Ref<HTMLTextAreaElement>;
  disabled: boolean;
  onSend: (text: string) => void;
}

/** Enter sends; Shift+Enter adds a new line. */
export function MessageInput({ ref, disabled, onSend }: MessageInputProps) {
  const [text, setText] = useState("");
  const trimmed = text.trim();

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setText("");
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) submit(event);
  };

  return (
    <form className={styles.form} onSubmit={submit}>
      <label htmlFor="tutor-input" className="visually-hidden">
        Message the tutor
      </label>
      <textarea
        ref={ref}
        id="tutor-input"
        className={styles.input}
        rows={1}
        maxLength={MAX_MESSAGE_LENGTH}
        placeholder="Ask about this document…"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
      />
      <button type="submit" className={styles.send} disabled={disabled || !trimmed}>
        Send
      </button>
    </form>
  );
}
