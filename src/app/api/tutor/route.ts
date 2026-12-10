import { getDocument } from "@/server/content";
import { simulatedProvider } from "@/lib/tutor/simulatedProvider";
import { MAX_MESSAGE_LENGTH, type TutorRequest } from "@/lib/tutor/types";

/**
 * POST /api/tutor — Phase 1 simulated tutor.
 *
 * The document is looked up on the server from its ids, so the browser never
 * sends (or can tamper with) the text the tutor "reads". A later phase replaces
 * `simulatedProvider` with a call to the Powerhouse backend.
 */
const MAX_BODY_BYTES = 8 * 1024;

function error(status: number, message: string) {
  return Response.json({ error: message }, { status });
}

function parse(body: unknown): TutorRequest | null {
  if (!body || typeof body !== "object") return null;
  const { collectionId, documentId, message } = body as Record<string, unknown>;
  if (typeof collectionId !== "string" || typeof documentId !== "string" || typeof message !== "string") {
    return null;
  }
  return { collectionId, documentId, message: message.trim() };
}

export async function POST(request: Request) {
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return error(413, "Request too large");

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return error(400, "Invalid JSON");
  }

  const input = parse(body);
  if (!input || !input.message) return error(400, "A collectionId, documentId and message are required");
  if (input.message.length > MAX_MESSAGE_LENGTH) return error(400, "Message is too long");

  const document = await getDocument(input.collectionId, input.documentId);
  if (!document) return error(404, "Document not found");

  const reply = await simulatedProvider.reply(input.message, document);
  return Response.json(reply);
}
