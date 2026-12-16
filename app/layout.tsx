// The app shell. Next.js wraps every page in this layout and keeps it mounted
// while you move between pages, so the sidebar never reloads or loses its
// scroll position: only {children} (the page) is swapped.
//
// This is a server component, so it can read the disk and cookies directly
// and hand the results to the client components as props.

import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";

import { listFolders } from "@/lib/content";
import { getCurrentUser } from "@/lib/user";
import { THEME_COOKIE, parseTheme, themeClass } from "@/lib/theme";
import { SIDEBAR_COOKIE, SidebarProvider } from "@/components/sidebar/SidebarProvider";
import { Sidebar } from "@/components/sidebar/Sidebar";
import { SidebarNav } from "@/components/sidebar/SidebarNav";
import { SearchProvider } from "@/components/sidebar/SearchProvider";
import { SearchBox } from "@/components/sidebar/SearchBox";
import { UserCard } from "@/components/sidebar/UserCard";
import { MainArea } from "@/components/MainArea";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

// The shell reads cookies (sidebar open or hidden, light or dark) and the content folder on
// every request, so it can't be pre-built once at build time. This tells
// Next.js that waiting for it is expected.
export const instant = false;

export const metadata: Metadata = {
  title: "Site GUI",
  description: "Document viewer with an offline AI tutor",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Fetch the three things the shell needs, at the same time.
  const [folders, user, cookieStore] = await Promise.all([listFolders(), getCurrentUser(), cookies()]);
  // Open unless the user hid it last time.
  const sidebarOpen = cookieStore.get(SIDEBAR_COOKIE)?.value !== "false";
  // Light, dark, or (no class) follow the computer. See app/globals.css.
  const theme = themeClass(parseTheme(cookieStore.get(THEME_COOKIE)?.value));

  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${theme} h-full antialiased`}>
      {/* h-full + overflow-hidden: the page itself never scrolls. The sidebar
          list and the main area each scroll on their own instead. */}
      <body className="flex h-full overflow-hidden">
        <SidebarProvider initialOpen={sidebarOpen}>
          <SearchProvider>
            {/* Bottom of the sidebar: the search box, then the user under it. */}
            <Sidebar
              title="Site GUI"
              nav={<SidebarNav folders={folders} />}
              footer={
                <>
                  <SearchBox />
                  <UserCard user={user} />
                </>
              }
            />
            <MainArea>{children}</MainArea>
          </SearchProvider>
        </SidebarProvider>
      </body>
    </html>
  );
}
