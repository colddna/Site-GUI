# 0004: Simulated tutor behind an API route

**Decision.** The tutor posts `{ collectionId, documentId, message }` to
`POST /api/tutor`, which looks the document up on the server and returns a
`TutorReply` from `simulatedProvider`. Replies carry `simulated: true` and are
labelled in the UI.

**Why.** The real tutor will run on a server (restricted RAG + LLM). Using the same
request/response shape now means only the provider changes later. Looking the
document up on the server means the browser can't change what the tutor reads.

**Trade-offs.** One more file than faking replies in the browser. The keyword
matching used for "related sections" is a placeholder, not retrieval.
