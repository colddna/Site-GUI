# 0006: Loaders chosen by file extension

**Decision.** `lib/content/loaders/` holds one loader per format behind a
`DocumentLoader` interface. Phase 1 has Markdown only. Each document records its
`format`, and `DocumentSection` picks a renderer for it.

**Why.** New formats (plain text, HTML, text extracted from PDF or Word) can be
added without touching the UI or the registry.

**Trade-offs.** Every format must be turned into the same heading-based sections,
and some formats will lose layout detail in that conversion.
