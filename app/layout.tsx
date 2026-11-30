// FILE: app/layout.tsx - the ROOT LAYOUT. Wraps EVERY route (/ and /pulse). In the App Router the
// layout persists across navigations, so the nav bar and the providers are not re-mounted when you
// switch pages.
// Type for the exported `metadata` object.
import type { Metadata } from "next";
// next/font/google: self-hosts the Inter font at build time (no external request at runtime, no
// layout shift).
import { Inter } from "next/font/google";
// Global stylesheet (Tailwind).
import "./globals.css";
// Providers = Redux <Provider> + React Query <QueryClientProvider> (components/providers.tsx).
import { Providers } from "@/components/providers";
// Top navigation bar.
import { AxiomNav } from "@/components/navigation/axiom-nav";
// Fixed bottom status bar.
import { BottomBar } from "@/components/navigation/bottom-bar";

// Load Inter and expose it as the CSS variable --font-inter.
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

// `metadata` is read by Next.js to produce <title> and <meta description> (Server Component feature
// - this layout is a Server Component, it has no 'use client').
export const metadata: Metadata = {
  title: "Axiom Trade - The Gateway to DeFi",
  description: "Advanced trading platform with real-time analytics and order execution",
};

// RootLayout: receives `children` = the active page. `Readonly<{ children: React.ReactNode }>` is
// the typed props object.
// DESIGN NOTE: this is a SERVER component (no 'use client'), so it can export `metadata` and load
// the font; the interactive pieces (Providers, AxiomNav, BottomBar) are client components imported
// into it.
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // RENDER: the <html>/<body> shell (required in the root layout). className='dark' on <html>
  // enables Tailwind's dark variants; lang='en' is for accessibility. Inside <body>, <Providers>
  // wraps everything so any page can use Redux and React Query; order = nav bar, the active page
  // (`children`), bottom bar. The Inter font class goes on <body>.
  // RENDER: html > body (font + dark colours) > Providers (Redux + React Query) > [AxiomNav, the
  // current page `children`, BottomBar]. The nav and bottom bar persist across page navigations
  // because the layout is not re-mounted.
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} font-sans antialiased bg-[#0a0a0f] text-white`}>
        <Providers>
          <AxiomNav />
          {children}
          <BottomBar />
        </Providers>
      </body>
    </html>
  );
}
