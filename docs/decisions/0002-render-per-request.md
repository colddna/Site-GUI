# 0002: Render pages per request (Cache Components off)

**Decision.** `cacheComponents` is not enabled in `next.config.ts`, and the root
layout sets `dynamic = "force-dynamic"`. Each request scans the content folder.

**Why.** Next.js 16's Cache Components prerenders pages at build time. File reads
would then be frozen into the build, so new or edited documents wouldn't appear
until the next build, which breaks the "no code changes" requirement. Per-request
rendering is also the simpler model to learn.

**Trade-offs.** Slightly slower responses and no CDN-cached pages. Parsed files are
cached in memory by size and modified time, so the cost is mostly one directory
listing per request. When the Powerhouse arrives, caching can be reintroduced
with explicit invalidation when content is published.
