# Architecture (Phase 1)

## The big picture

The finished platform has three parts. Phase 1 builds only the first.

| System | Phase 1 status |
|---|---|
| **User Portal**: reading, navigation, tutor UI | Built (this repo) |
| **Powerhouse**: backend API, restricted RAG, LLM, access control | Not started. The tutor calls `/api/tutor`, which a later phase points at it |
| **Admin / Instructor Portal**: uploads, permissions, publishing | Not started. For now, "publishing" means putting files in `content/` |

## Layers

```
content/  ──▶  lib/content  ──▶  app/ (routes)  ──▶  components/
 files         reads, ids,       fetches data,      only render
               safety            passes props       props
```

1. **Content layer** (`src/lib/content`): the only code that touches the content
   folder. Scans folders, picks a loader by file extension, assigns stable ids,
   splits documents into sections. Plain TypeScript with no Next.js imports, so a
   future Express server can import it unchanged.
2. **Next.js adapter** (`src/server/content.ts`): creates the registry and marks
   itself `server-only`, so the build fails if browser code ever imports it.
3. **Routes** (`src/app`): the root layout loads the document list for the
   sidebar; `/docs/[collection]/[document]` loads one document; `/api/tutor`
   answers the tutor.
4. **Components** (`src/components`): render what they're given. None of them
   know where content comes from, and none name a specific document.

## What happens when you open an article

1. The browser asks for `/docs/sample-agreement/article-3`.
2. The root layout scans `content/` and passes titles and links (no file paths)
   to `AppShell`, which draws the header, sidebar and tutor.
3. The page asks the registry for `sample-agreement` / `article-3`. The ids are
   checked against the scan; anything unknown is a 404.
4. `DocumentViewer` renders each section as `<section id="s-3-03" data-section-id="s-3-03">`.
5. `AppShell` works out the active document from the URL and hands it to the
   tutor, which shows it as its context.
6. A tutor message goes to `POST /api/tutor` with just the ids and the question.
   The server looks the document up itself and returns a simulated reply.

## Data shapes

```ts
Collection      { id, title, order, documents: DocumentMeta[] }
DocumentMeta    { id, collectionId, title, order, format }
ContentDocument { ...DocumentMeta, collectionTitle, sections: DocumentSection[] }
DocumentSection { id, level, heading, body }      // body = original text
TutorReply      { text, simulated, sectionRefs: { sectionId, heading }[] }
```

A section can be cited anywhere as `collectionId/documentId#sectionId`, which is
the hook for future citations, highlighting and "jump to section".

## Getting ready for the AI phases

| Future feature | What Phase 1 already provides |
|---|---|
| Answer only from the active document | Server looks the document up from ids; the client never sends text |
| Highlight the exact source text | Every section has a stable `id` and `data-section-id`; `:target` styling exists |
| Scroll to referenced sections | `sectionRefs` in replies render as `#anchor` links (simulated by keyword match today) |
| Citations | `collectionId/documentId#sectionId` addresses |
| Separate original text from explanations | Viewer renders only source (`data-source="original"`); generated text lives in the tutor panel |
| Document-specific context | Conversations are stored per document key |
| Swap in a real model | `TutorProvider` interface; replace `simulatedProvider` in `app/api/tutor/route.ts` |
| Other file formats | Add a loader in `lib/content/loaders/` and a renderer case in `DocumentSection` |
| Redirect without revealing other documents | Must be enforced in the registry/API on the server, not hidden in the UI |

## Security

- **No path from the URL reaches the disk.** URL segments must match
  `^[a-z0-9-]+$` and an id found by the folder scan. `../` and similar are
  rejected before any file access.
- **Scanner skips** symlinks, hidden (`.`) and underscore (`_`) entries, sub-folders
  inside collections, unsupported types and files over 2 MB.
- **No path leaks.** Listings and documents never include file paths; log
  messages use paths relative to `content/`. A unit test checks this.
- **`content/` is not public.** It sits outside `public/`, so the raw files can't
  be downloaded. Only rendered output is sent.
- **Markdown can't run scripts.** Raw HTML in Markdown is not rendered.
- **Tutor API** limits request size (8 KB) and message length (2,000 characters),
  and validates every field.
- **Not yet in place (out of Phase 1 scope):** login, per-user permissions and rate
  limiting. Anyone who can reach the server can read every document. Don't put
  confidential documents on a public server until those exist.

## Known limitations

- Every request re-scans the content folder. That's fast for hundreds of files.
  Thousands would need a watcher or an index.
- Pages are rendered per request (no static pre-rendering), which trades some
  speed for instant pickup of content changes. See decision 0002.
- Only `#`-style Markdown headings start sections; underlined (setext) headings
  render but don't get their own section.
- Markdown tables can't merge cells. Contract numbering like `12.03(a)(ii)` is kept
  exactly as written rather than generated.
- Images referenced from Markdown aren't served (the content folder is private).
- Tutor conversations live in browser memory and are lost on reload.
- Hosting needs a Node.js server (`next start` or similar). Serverless hosts need
  the `content/` folder included in the deployment (configured in `next.config.ts`).
