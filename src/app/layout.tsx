import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppShell } from "@/components/shell/AppShell";
import { listCollections, toNav } from "@/server/content";

// Render on every request so new or edited files in content/ appear without a
// rebuild. See docs/decisions/0002-render-per-request.md.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Site GUI", template: "%s · Site GUI" },
  description: "A folder-driven document viewer with an AI tutor.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const nav = toNav(await listCollections());
  return (
    <html lang="en">
      <body>
        <AppShell nav={nav}>{children}</AppShell>
      </body>
    </html>
  );
}
