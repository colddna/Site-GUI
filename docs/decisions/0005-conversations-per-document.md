# 0005: Conversations stored per document, with a reset option

**Decision.** Chats are kept in memory keyed by `collection/document`. A setting
in the panel switches between *Keep per document* (default) and *Reset on switch*.
Minimize keeps the chat; Close clears it for the current document.

**Why.** A chat about one document must never appear against another. Keeping each
one lets a reader return to it. The toggle lets both behaviours be tried, as
requested.

**Trade-offs.** Everything is lost on reload (no database in Phase 1). The setting
itself isn't remembered between visits.
