import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Suspense } from "react";
import { Overlays } from "@/components/overlays";
import { BottomNav, SidebarContent } from "@/components/sidebar";
import { themeScript } from "@/lib/theme-script";
import "./globals.css";

const geist = localFont({ src: "../fonts/geist-latin.woff2", variable: "--font-geist", weight: "100 900" });

export const metadata: Metadata = {
  title: { default: "Taskflow", template: "%s | Taskflow" },
  description: "A calm, capable to-do app that keeps your tasks in your browser.",
};
export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f7f5" },
    { media: "(prefers-color-scheme: dark)", color: "#111412" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The theme script sets data-theme before React loads.
    <html lang="en" className={`${geist.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans">
        <a href="#main" className="btn fixed left-3 top-3 z-40 -translate-y-20 focus:translate-y-0">
          Skip to content
        </a>
        <aside className="fixed inset-y-0 left-0 hidden w-60 border-r border-line md:block">
          <Suspense>
            <SidebarContent />
          </Suspense>
        </aside>
        <main id="main" tabIndex={-1} className="px-4 pb-44 pt-6 outline-none md:ml-60 md:px-10 md:pb-28 md:pt-10">
          <div className="mx-auto max-w-4xl">{children}</div>
        </main>
        <Suspense>
          <BottomNav />
        </Suspense>
        <Overlays />
      </body>
    </html>
  );
}
