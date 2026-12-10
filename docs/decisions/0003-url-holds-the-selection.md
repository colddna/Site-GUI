# 0003: The URL holds the selected document

**Decision.** The selected document is the URL path
(`/docs/<collection>/<document>`), not React state. Sections are `#anchors`.

**Why.** Pages can be bookmarked, shared and reloaded. Back/forward work.
"Jump to the cited section" becomes an ordinary link.

**Trade-offs.** A little more routing code than a single page that swaps content
in state.
