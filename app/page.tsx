// Home page: shown at "/" before any document is picked.

export default function Home() {
  return (
    <div className="mx-auto max-w-2xl px-8 pb-16">
      <h1 className="text-3xl font-semibold">Welcome</h1>
      <p className="mt-4 text-zinc-600 dark:text-zinc-400">
        Pick a document from the sidebar on the left. Press Ctrl+B to hide or show the sidebar.
      </p>
    </div>
  );
}
