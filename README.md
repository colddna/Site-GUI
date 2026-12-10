# Site GUI

A folder-driven document viewer with a floating AI tutor. Drop Markdown files into
`content/` and they appear in the app: no code changes needed.

**Status: Phase 1 (User Portal).** The tutor gives clearly labelled *simulated*
replies. There is no real AI, database or login yet.

## Run it

Requires **Node.js 20.9 or newer**.

```bash
npm install
npm run dev        # http://localhost:3000, reloads as you edit
```

Production build:

```bash
npm run build
npm start
```

Checks:

```bash
npm run lint       # code style
npm test           # unit tests for the content layer and tutor
npm run check      # lint + test + build, in one go
```

## Add or change content

```
content/
└── sample-agreement/          ← one folder = one collection
    ├── _collection.json       ← optional: { "title": "Sample Agreement", "order": 1 }
    ├── 01-article-1.md        ← one file = one document
    └── 02-article-2.md
```

- **Add a document:** put a `.md` file in a collection folder. Reload the page.
- **Order:** the number at the start of the file name (`01-`, `02-`) sets the order.
  It is not part of the document's id, so you can renumber files without breaking links.
- **Title:** taken from the first `# Heading` in the file. You can override it with
  front matter (see below).
- **Add a collection:** add a new folder. When there is more than one, a
  "Collection" picker appears at the top of the sidebar.
- **Ignored:** files and folders starting with `.` or `_`, unsupported file types,
  symlinks, and files over 2 MB.

### Optional front matter

```markdown
---
id: wages          # fixed id for the URL, survives renaming the file
title: Wages       # title shown in the sidebar
order: 3           # position in the sidebar
---
```

### Section anchors

Every heading becomes a section with a stable id, so `…/article-3#s-3-03` links
straight to it:

| Heading                     | Section id  |
|-----------------------------|-------------|
| `# Article 3 — Wages`       | `art-3`     |
| `## 3.03 Overtime`          | `s-3-03`    |
| `### Step 2 — Written {#step-2}` | `step-2` (explicit id) |
| `## Purpose`                | `purpose`   |

Ids come from the heading's **number** when it has one, so rewording a heading
doesn't change its id. Add `{#your-id}` at the end of a heading to pin an id.

## Using the app

- **☰ button** (top left) shows or hides the document list. On a desktop the
  reading area widens when the list is hidden. On a phone or tablet the list slides
  over the page and closes when you pick a document, tap outside it, or press Esc.
- **Tutor button** (bottom right) opens the chat. It always shows which document
  it's working from.
  - **Minimize (–)** keeps the conversation. **Close (×)** clears it.
  - **Chat history** setting: *Keep per document* (each document has its own chat)
    or *Reset on switch* (changing documents clears the chat).
  - Esc minimizes the panel.

## Project layout

```
content/                 Documents (the source of truth, never served directly)
src/
  app/                   Routes: pages, the 404 page and the /api/tutor endpoint
  components/
    shell/               Header, ☰ button, page frame
    navigation/          Sidebar, collection picker, document list
    viewer/              Document, sections, Markdown rendering
    tutor/               Floating tutor: launcher, panel, messages, input
  lib/
    content/             Reads the content folder (no Next.js code: reusable by a future backend)
    tutor/               Tutor request/reply types and the simulated provider
    nav.ts               Sidebar data types and URL helpers
  server/content.ts      Connects the content layer to Next.js (server-only)
  styles/tokens.css      Colours, type, spacing: restyle the app here
tests/                   Unit tests (Vitest)
docs/                    Architecture notes and decision records
```

More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/decisions/](docs/decisions/).
