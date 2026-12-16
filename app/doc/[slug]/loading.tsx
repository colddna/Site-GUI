// Shown in the main area while a document loads (for example, the first time
// a PDF's text is pulled out). Next.js shows this automatically and swaps in
// the real page when it's ready. The sidebar stays on screen the whole time.

export default function Loading() {
  return (
    <div className="mx-auto max-w-3xl animate-pulse px-8" aria-label="Loading document">
      <div className="h-4 w-24 rounded bg-zinc-200 dark:bg-zinc-800" />
      <div className="mt-3 h-8 w-2/3 rounded bg-zinc-200 dark:bg-zinc-800" />
      <div className="mt-8 space-y-3">
        {[100, 95, 98, 80, 92].map((w, i) => (
          <div key={i} className="h-4 rounded bg-zinc-200 dark:bg-zinc-800" style={{ width: `${w}%` }} />
        ))}
      </div>
    </div>
  );
}
