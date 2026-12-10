import type { SectionRef } from "@/lib/tutor/types";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  /** Assistant replies that did not come from a real AI. Always labelled in the UI. */
  simulated?: boolean;
  sectionRefs?: SectionRef[];
  isError?: boolean;
}

/**
 * How conversations behave when the user switches documents.
 * - "per-document": each document keeps its own chat; switching back restores it.
 * - "reset": switching documents clears the chat.
 */
export type HistoryMode = "per-document" | "reset";

export interface ActiveDocument {
  collectionId: string;
  collectionTitle: string;
  documentId: string;
  title: string;
}
