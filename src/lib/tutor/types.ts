/**
 * Tutor contracts.
 *
 * The browser sends a TutorRequest to POST /api/tutor and gets a TutorReply.
 * Phase 1 answers with a simulated provider. A later phase swaps in a real
 * provider (restricted RAG + LLM in the "Powerhouse") behind the same shapes,
 * so the UI does not change.
 */

export interface TutorRequest {
  collectionId: string;
  documentId: string;
  message: string;
}

/** A pointer to a section of the active document, for "go to section" links. */
export interface SectionRef {
  sectionId: string;
  heading: string;
}

export interface TutorReply {
  text: string;
  /** True while no real AI is connected. The UI labels these replies. */
  simulated: boolean;
  sectionRefs: SectionRef[];
}

/** Minimal view of a document that a provider may read. */
export interface TutorDocumentContext {
  title: string;
  sections: { id: string; heading: string; body: string }[];
}

export interface TutorProvider {
  reply(question: string, document: TutorDocumentContext): Promise<TutorReply>;
}

export const MAX_MESSAGE_LENGTH = 2000;
