import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { createContentRegistry } from "../src/lib/content";

let root: string;
const warnings: string[] = [];
const registry = () => createContentRegistry({ root, warn: (m) => warnings.push(m), maxFileBytes: 1000 });

async function write(rel: string, text: string) {
  const file = path.join(root, rel);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, text);
}

beforeEach(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), "site-gui-content-"));
  warnings.length = 0;
  await write("01-handbook/_collection.json", JSON.stringify({ title: "Employee Handbook" }));
  await write("01-handbook/02-second.md", "# Second Doc\n\nText");
  await write("01-handbook/01-first.md", "# First Doc\n\n## 1.01 Part\n\nText");
});

afterEach(async () => {
  await fs.rm(root, { recursive: true, force: true });
});

describe("content registry", () => {
  it("discovers folders and documents in order", async () => {
    const collections = await registry().listCollections();
    expect(collections).toHaveLength(1);
    expect(collections[0]).toMatchObject({ id: "handbook", title: "Employee Handbook" });
    expect(collections[0].documents.map((d) => [d.id, d.title])).toEqual([
      ["first", "First Doc"],
      ["second", "Second Doc"],
    ]);
  });

  it("never exposes file paths in listings or documents", async () => {
    const reg = registry();
    const listing = JSON.stringify(await reg.listCollections());
    const doc = JSON.stringify(await reg.getDocument("handbook", "first"));
    expect(listing).not.toContain(root);
    expect(doc).not.toContain(root);
    expect(listing).not.toContain(".md");
  });

  it("picks up new folders and edits without restarting", async () => {
    const reg = registry();
    expect(await reg.listCollections()).toHaveLength(1);
    await write("course/intro.md", "# Welcome\n");
    const after = await reg.listCollections();
    expect(after.map((c) => c.id)).toEqual(["handbook", "course"]);
    await write("01-handbook/01-first.md", "# Renamed Title\n\nMore text here");
    expect((await reg.getDocument("handbook", "first"))?.title).toBe("Renamed Title");
  });

  it("skips hidden, underscore, unsupported, oversized and symlinked files", async () => {
    await write("01-handbook/.hidden.md", "# Hidden");
    await write("01-handbook/_draft.md", "# Draft");
    await write("01-handbook/notes.pdf", "binary");
    await write("01-handbook/huge.md", "# Huge\n" + "x".repeat(2000));
    await write(".secret/doc.md", "# Secret");
    await fs.writeFile(path.join(os.tmpdir(), "site-gui-outside.md"), "# Outside");
    await fs.symlink(path.join(os.tmpdir(), "site-gui-outside.md"), path.join(root, "01-handbook/link.md"));

    const [collection] = await registry().listCollections();
    expect(collection.documents.map((d) => d.id)).toEqual(["first", "second"]);
    expect(warnings.some((w) => w.includes("huge.md"))).toBe(true);
    expect(warnings.join(" ")).not.toContain(root);
  });

  it("returns null for unknown or malicious ids", async () => {
    const reg = registry();
    expect(await reg.getDocument("handbook", "nope")).toBeNull();
    expect(await reg.getDocument("..", "etc")).toBeNull();
    expect(await reg.getDocument("handbook", "../../etc/passwd")).toBeNull();
    expect(await reg.getDocument("handbook/..", "first")).toBeNull();
  });

  it("returns sections with stable ids", async () => {
    const doc = await registry().getDocument("handbook", "first");
    expect(doc?.sections.map((s) => s.id)).toEqual(["first-doc", "s-1-01"]);
    expect(doc?.collectionTitle).toBe("Employee Handbook");
  });

  it("handles a missing content directory", async () => {
    const reg = createContentRegistry({ root: path.join(root, "missing"), warn: () => {} });
    expect(await reg.listCollections()).toEqual([]);
  });
});
