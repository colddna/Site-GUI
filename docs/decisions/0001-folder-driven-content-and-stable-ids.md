# 0001: Folder-driven content with stable ids

**Decision.** `content/` is the source of truth: one folder per collection, one
file per document. Ids come from front matter `id` if present, else the file name
without its `01-` ordering prefix. Section ids come from an explicit `{#id}`, else
the heading's number (`Article 12` → `art-12`, `12.03` → `s-12-03`), else a slug
of the heading text.

**Why.** Content changes without code changes. Future AI citations and
highlights need addresses that survive renumbering files and rewording headings.

**Trade-offs.** Headings without numbers get ids from their text, so rewording
them changes the id (pin with `{#id}` when it matters). Renaming a file's name
(not just its number) changes the document id unless front matter pins it.
