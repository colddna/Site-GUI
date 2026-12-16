# Site GUI build plan

Dec 14, 2026 · @Travis Lindsey

## Overview

Site GUI is a Next.js document viewer with a built-in AI tutor that runs fully offline. It reads documents from a content folder and lists them in a searchable left sidebar. A floating tutor (the "buddy") stays on screen on every page and answers questions about the page being read. By default it answers only from the content library. An Online switch lets it also search the web, still at no cost.

**Core experience**

1. Search or browse the sidebar and click a document.
2. The document opens in the main reading pane.
3. Click the buddy, type "help me understand this," and get an answer grounded in that page.
4. Highlight a passage to ask about just that part.
5. Ask about something not on the page, and the buddy pulls the relevant parts of other documents (RAG).

**Stack:** Next.js (App Router, TypeScript), Tailwind, SQLite (better-sqlite3 + sqlite-vec) for documents, chunks, vectors and chats, and Ollama on `localhost:11434` for the chat model and embeddings. Everything runs on one machine, with no paid APIs.

## Architecture

*Diagram: Everything runs on one machine, with no paid APIs (Site GUI architecture · 3 layers, 9 parts)*

The browser only talks to the app's own API routes. Server code is the only part that touches SQLite and Ollama, and ingestion also calls Ollama to embed each chunk.

## Systems

The app splits into seven systems: three in the browser and four on the server.

| System | Lives in | Responsibility |
| --- | --- | --- |
| App shell | `app/layout.tsx` | Persistent layout: sidebar left, reader center, buddy floating. Never unmounts, so the buddy keeps its chat across pages. |
| Sidebar and search | `components/sidebar/` | Folder tree plus a search box. Calls `/api/search` (keyword first, semantic later) and links to `/doc/[slug]`. |
| Reader | `app/doc/[slug]/page.tsx` | Renders one document (Markdown, HTML or PDF text). Publishes the current page text and any text selection to the buddy through a React context. |
| AI buddy | `components/buddy/` | Floating button and chat panel. Sends the question, page context and selection to `/api/chat` and streams the reply. |
| Ingestion | `lib/ingest/` + `scripts/ingest.ts` | Watches the content folder, parses files, splits them into chunks, embeds each chunk through Ollama and writes them to SQLite. Skips unchanged files by hash. |
| Retrieval | `lib/rag/` | Embeds the question, finds the top-k chunks with sqlite-vec, and builds the prompt: system rules, current page, retrieved chunks, chat history. |
| LLM gateway | `lib/llm/ollama.ts` | The only code that talks to Ollama. Handles chat streaming, embeddings, model names, timeouts and a health check so the UI can show "AI offline." |

**Prompt order sent to the model:** tutor system prompt → current page (or the highlighted part) → up to 4 retrieved chunks from other docs → last 6 chat messages → the question. The page goes first because most questions are about what's on screen.

### Grounding: Offline mode (default)

The buddy may only use text from the content library. A local model still holds general knowledge from its training, so the app enforces this in five layers, not just in the prompt.

1. **No outside tools.** In Offline mode the server never gives the model web search, URLs or any tool. Ollama runs with no internet access needed.
2. **Retrieval gate.** Before calling the model, `lib/rag/retrieve.ts` checks the best chunk's similarity score. If nothing passes the threshold and the question isn't about the open page or selection, the API returns "That isn't covered in the library" without calling the model.
3. **Strict system prompt.** "Answer only from the CONTEXT below. If the answer isn't in it, say it isn't covered in the library. Don't use outside knowledge." Context goes inside clearly marked `<context>` tags.
4. **Required citations.** Every answer must name the document (and heading) it came from. The UI shows these as links back into the reader, and `messages.sources` stores the chunk ids.
5. **Low temperature.** Set `temperature` to about 0.1 so the model sticks closer to the given text.

**Done when (added to phase 4):** asking about something not in `content/` gets the "not covered" reply, and every other answer shows at least one source link.

### Online mode switch

An Offline / Online toggle in the buddy's chat header decides whether the web may be used. It starts on Offline, is saved as `online_mode` in `settings`, and shows on every answer as a "Library" or "Web" badge. Online mode costs nothing extra: it uses free, self-hosted search, not a paid API.

**How Online answers work**

1. Search the library first, exactly as in Offline mode.
2. If the library has a strong match, answer from it and skip the web.
3. If not, query SearXNG, a free open-source search engine you run yourself in Docker at `localhost:8080`. Wikipedia's free API is a second source.
4. Fetch the top 3 result pages, strip them to plain text and keep the most relevant parts.
5. Send library and web text to Ollama in separate, labeled blocks. The model must still answer only from that text and cite each source.
6. Web sources show as outside links with the "Web" badge, and their URLs are saved in `messages.sources`.

**If there's no internet:** the toggle greys out and falls back to Offline, using the same health check as Ollama.

**New files:** `lib/web/searxng.ts` (search), `lib/web/fetchPage.ts` (download and clean pages), `components/buddy/ModeToggle.tsx` (the switch), and a `docker-compose.yml` that starts SearXNG. Build these in phase 5, together with the settings panel, once RAG works offline.

**Done when:** with Offline on, outside questions get "not covered in the library"; with Online on, they get an answer with web source links.

## Data model

One SQLite file (`data/site.db`) holds everything except the source documents themselves, which stay in `content/`.

```sql
-- A source file in content/
CREATE TABLE documents (
  id          INTEGER PRIMARY KEY,
  slug        TEXT UNIQUE NOT NULL,   -- URL: /doc/[slug]
  path        TEXT UNIQUE NOT NULL,   -- content/physics/forces.md
  title       TEXT NOT NULL,
  folder      TEXT NOT NULL,          -- sidebar grouping
  type        TEXT NOT NULL,          -- md | html | pdf | txt
  content     TEXT NOT NULL,          -- extracted plain text
  hash        TEXT NOT NULL,          -- skip re-ingest if unchanged
  updated_at  TEXT NOT NULL
);

-- Keyword search for the sidebar
CREATE VIRTUAL TABLE documents_fts USING fts5(title, content, content='documents', content_rowid='id');

-- A piece of a document, for RAG
CREATE TABLE chunks (
  id           INTEGER PRIMARY KEY,
  document_id  INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  idx          INTEGER NOT NULL,      -- order within the document
  heading      TEXT,                  -- nearest heading, for citations
  text         TEXT NOT NULL,
  token_count  INTEGER NOT NULL
);

-- Vectors, one row per chunk (sqlite-vec; 768 dims for nomic-embed-text)
CREATE VIRTUAL TABLE chunk_vectors USING vec0(chunk_id INTEGER PRIMARY KEY, embedding FLOAT[768]);

-- A buddy conversation
CREATE TABLE chat_sessions (
  id          TEXT PRIMARY KEY,       -- uuid
  title       TEXT,
  created_at  TEXT NOT NULL
);

CREATE TABLE messages (
  id           INTEGER PRIMARY KEY,
  session_id   TEXT NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
  role         TEXT NOT NULL,         -- user | assistant
  content      TEXT NOT NULL,
  document_id  INTEGER REFERENCES documents(id),  -- page open when asked
  selection    TEXT,                  -- highlighted text, if any
  sources      TEXT,                  -- JSON: chunk ids used for the answer
  created_at   TEXT NOT NULL
);

-- App settings: model names, top-k, buddy name
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
```

**Relationships:** a document has many chunks; each chunk has one vector; a chat session has many messages; each message can point at the document that was open when it was asked. Changing the embedding model changes the vector size, so `chunk_vectors` is rebuilt with a full re-ingest.

## File tree

The tree follows the systems above. Server-only code lives in `lib/`, UI in `components/`, routes in `app/`.

```text
site-gui/
├─ app/
│  ├─ layout.tsx               # shell: Sidebar + main + Buddy (persistent)
│  ├─ page.tsx                 # home: welcome / recent docs
│  ├─ globals.css
│  ├─ doc/
│  │  └─ [slug]/
│  │     ├─ page.tsx           # reader for one document
│  │     └─ loading.tsx
│  └─ api/
│     ├─ chat/route.ts         # POST: question + page context → streamed answer
│     ├─ search/route.ts       # GET ?q= → matching documents
│     ├─ docs/route.ts         # GET → sidebar tree
│     ├─ ingest/route.ts       # POST → re-index content folder
│     └─ health/route.ts       # GET → is Ollama up, which models
├─ components/
│  ├─ sidebar/
│  │  ├─ Sidebar.tsx
│  │  ├─ SearchBox.tsx
│  │  └─ DocTree.tsx
│  ├─ reader/
│  │  ├─ DocView.tsx            # renders md / html / pdf text
│  │  └─ SelectionWatcher.tsx   # sends highlighted text to context
│  ├─ buddy/
│  │  ├─ Buddy.tsx              # floating button + open/close
│  │  ├─ ChatPanel.tsx
│  │  ├─ MessageList.tsx
│  │  ├─ ChatInput.tsx
│  │  └─ BuddyAvatar.tsx
│  └─ ui/                       # buttons, panels, spinners
├─ context/
│  └─ PageContext.tsx           # current doc id, text, selection
├─ hooks/
│  ├─ useChat.ts                # send, stream, history
│  └─ useSelection.ts
├─ lib/
│  ├─ db/
│  │  ├─ client.ts              # better-sqlite3 + sqlite-vec setup
│  │  ├─ schema.sql
│  │  └─ queries.ts
│  ├─ ingest/
│  │  ├─ scan.ts                # walk content/, hash files
│  │  ├─ parse.ts               # md / html / pdf → text
│  │  └─ chunk.ts               # split by heading, ~800 chars, overlap
│  ├─ rag/
│  │  ├─ retrieve.ts            # embed question, top-k chunks
│  │  └─ prompt.ts              # assemble the final prompt
│  ├─ llm/
│  │  └─ ollama.ts              # chat stream, embed, health
│  └─ config.ts                 # model names, paths, top-k
├─ types/
│  └─ index.ts                  # Document, Chunk, Message, ChatSession
├─ scripts/
│  └─ ingest.ts                 # npm run ingest
├─ content/                     # your documents, by folder
├─ data/
│  └─ site.db                   # created on first run (gitignored)
├─ .env.local                   # OLLAMA_URL, CHAT_MODEL, EMBED_MODEL
└─ package.json
```

Calling Ollama from `app/api/chat` on the server, not from the browser, avoids the CORS setup (`OLLAMA_ORIGINS`) and keeps the model URL in one place.

## Build phases

Build in six phases. Each one ends with something you can click and test, so the buddy works on the current page by phase 3, before any RAG.

1. **Shell and reader.** Set up Next.js, Tailwind and the persistent layout. Read `content/` straight from disk and render documents at `/doc/[slug]`.
   - Done when: clicking a sidebar link opens the document, and the layout stays put.
2. **Database and search.** Add SQLite, the `documents` table and FTS5. `npm run ingest` fills it, and the sidebar search box queries `/api/search`.
   - Done when: typing a word filters the sidebar to matching documents.
3. **Buddy on the current page.** Build the floating buddy, `PageContext` and `/api/chat` with streaming from Ollama. Send the page text, plus the highlighted text when there is some.
   - Done when: "help me understand this" gets a streamed answer about the open page, and the chat survives page changes.
4. **RAG across documents.** Chunk and embed during ingest, store vectors in sqlite-vec, and add retrieval to the prompt. Show which documents an answer used.
   - Done when: asking about a topic from another document gets an answer that names that document.
5. **Chat history and settings.** Save sessions and messages, and add a settings panel for model names and buddy name. Add the health check and an "AI offline" state.
   - Done when: a reload keeps the conversation, and stopping Ollama shows a clear message instead of an error.
6. **Polish.** Buddy avatar and animation, keyboard shortcut to open it, dark mode, loading states, and a file watcher that re-ingests changed documents.
   - Done when: you'd hand it to someone else to use.

### Phase 1a: App shell (done)

The shell is the frame every page sits in: a fixed sidebar on the left and the page on the right. It's built from small pieces, each with one job.

| # | Piece | File | What it does |
| --- | --- | --- | --- |
| 1 | Current user | `lib/user.ts` | Returns the signed-in user's name and initials. For now the name comes from `SITE_USER` in `.env.local`; real login replaces only this file. |
| 2 | Content reader | `lib/content.ts` | Reads `.md`, `.txt` and `.pdf` files from `content/<folder>/` and groups them by folder. PDF text is pulled out page by page with `unpdf` and kept in memory until the file changes. Phase 2 swaps this for SQLite with the same function names. |
| 3 | Sidebar state | `components/sidebar/SidebarProvider.tsx` | Holds "open or hidden," shares it through React context, saves it in a cookie and adds the Ctrl+B shortcut. |
| 4 | Hide/show button | `components/sidebar/SidebarToggle.tsx` | One button, used in the sidebar header (hide) and in the main area's top bar (show). |
| 5 | Document list | `components/sidebar/DocTree.tsx` | A tree: document → article → section, with folders for files kept in subfolders of `content/`. A file placed directly in `content/` (like the CSEA agreement) is a main item with no folder above it, and starts open. Clicking an article opens it and shows its sections below it; the arrow opens or shuts it without leaving the page. Whatever contains the current page opens by itself. |
| 6 | User card | `components/sidebar/UserCard.tsx` | Avatar initials and name, pinned to the bottom-left. Links to the user page. |
| 7 | Sidebar frame | `components/sidebar/Sidebar.tsx` | Header, scrolling list and footer stacked in a full-height column. Only the list scrolls. Slides to zero width when hidden. |
| 8 | Main area | `components/MainArea.tsx` | Everything right of the sidebar, with its own scroll. |
| 9 | Layout | `app/layout.tsx` | Joins the pieces and stays mounted between pages, so the sidebar never reloads. |
| 10 | Pages | `app/page.tsx`, `app/doc/[slug]/page.tsx`, `loading.tsx` | Home page, the reader's front page for one document (a contents list for a split PDF, the full text otherwise), and a placeholder shown while a document loads. |
| 11 | Outline | `lib/outline.ts` | Splits a PDF into parts using its own table of contents: every "TITLE ..... 23" line is a heading, and each part's text runs to the next heading. "24.1"-style headings go inside the article above them. |
| 12 | Part page | `app/doc/[slug]/[section]/page.tsx` | Shows one part, e.g. `/doc/csea-agreement-2024-2027/24-1` shows only section 24.1. An article page shows all its sections. Has a breadcrumb at the top and Previous / Next links at the bottom. |
| 13 | Paragraphs | `lib/paragraphs.ts`, `components/reader/SectionText.tsx` | Joins the PDF's printed lines back into paragraphs, indents list items, and makes unnumbered headings ("Summer Hours", "DEFINITIONS:") bold subheadings. A short line only counts as a heading if a full paragraph follows it and it isn't part of a run of short lines, so lists, signatures and tables stay as they are. |
| 14 | Search | `lib/search.ts`, `lib/search-words.ts`, `app/api/search/route.ts` | Searches every article, section and document for all the typed words (each matching the start of a word), titles first. Served at `/api/search?q=`. Phase 2 swaps the in-memory scan for SQLite FTS5. |
| 15 | Search state | `components/sidebar/SearchProvider.tsx` | Shares the query and results between the box and the list. Waits 200 ms after typing stops, and cancels out-of-date requests. |
| 16 | Search box | `components/sidebar/SearchBox.tsx` | At the bottom of the sidebar, above the user. × or Esc clears it; Ctrl+K jumps to it. |
| 17 | Results list | `components/sidebar/SearchResults.tsx`, `SidebarNav.tsx` | Replaces the tree while searching: heading, document and a snippet for each match, with the words highlighted. The tree comes back as it was when the search is cleared. |
| 18 | PDF reading order | `lib/pdf-text.ts` | Reads each page one of two ways: in the order the PDF stores its text (most pages, and Exhibit C's grid of wrapped answers) or by position on the paper, top to bottom and left to right, with wide gaps marked as table columns and column labels printed over several lines stacked into one header (each piece goes to the column it sits above). Position order is used only on pages where it gives clean tables: Exhibit B and the Article 19/20 page. A third way handles grids of wrapped sentences (Exhibit C): each piece of text goes to the column it starts in, a cell's lines are joined back into whole sentences, a new row starts at each new question, and a row split by a page break is rejoined. |
| 19 | Tables | `lib/paragraphs.ts`, `components/reader/DataTable.tsx` | Three or more lines in a row with the same columns become a table (unless cells start mid-sentence). A header row is detected, the first column labels rows, and numbers are right-aligned. Tables of sentences (Exhibit C) wrap their cells and line rows up along the top. A blank top-left corner over a column of questions is labeled "Question". Short titles just above a table, like "Classified Monthly Salary Schedule 2023-24", are bold. |
| 20 | User page | `app/user/page.tsx` | Opened by clicking your name. Shows who's signed in, the appearance switch and the list of keyboard shortcuts. |
| 21 | Light / dark mode | `lib/theme.ts`, `components/user/ThemeSwitch.tsx`, `app/globals.css` | Light, Dark or System (follows the computer). Saved in a cookie so the server sends pages in the right colors with no flash; the layout puts `light` or `dark` on `<html>` and every `dark:` style follows it. |

- Done when: the sidebar stays fixed while the document scrolls, the list scrolls on its own, hide/show works and is remembered after a reload, and the username shows bottom-left.
- Done when: each article of the CSEA agreement has its own sidebar link, articles with sections (22, 24) open to show them, and clicking a section shows only that section's text.

## Risks and open decisions

| Item | Why it matters | Plan |
| --- | --- | --- |
| Long pages overflow the model's context | Small local models often run with a 4k–8k token window by default | Send the highlighted part when there is one. Otherwise send the page's most relevant chunks, not the whole page. Raise `num_ctx` in Ollama if the hardware allows. |
| Slow answers on weak hardware | An 8B model on CPU only can take several seconds per answer | Stream tokens so text appears right away. Offer a smaller model in settings. |
| PDF text quality | Scanned or multi-column PDFs extract badly | Start with Markdown and HTML; add PDF in phase 4 and flag pages with little text. |
| sqlite-vec in Next.js | It's a native extension, so it can fail to load in some builds | Load it only in server code (`lib/db`), and test the production build in phase 4. Fallback: LanceDB. |
| Hosting later | A deployed site can't reach Ollama on your own machine | Decide whether this stays a local app or gets a hosted model option later. |

**Decisions for you:**

- [x] Which document types come first: PDF (the CSEA agreement), plus Markdown and text.
- [ ] One shared chat, or a separate chat per document?
- [ ] What the buddy looks like and what it's called.
- [ ] Which chat model to start with, based on your machine's RAM and GPU.
