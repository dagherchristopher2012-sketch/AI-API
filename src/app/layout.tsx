import type { Metadata, Viewport } from "next";
import { GlowListener } from "@/components/ui/spotlight-card";
import { RippleListener } from "@/components/ui/ripple-listener";
import localFont from "next/font/local";
import "./globals.css";
import { SITE } from "@/lib/site";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { SourceLabels } from "@/components/SourceLink";
import { sources } from "@/data";
import { shortCite } from "@/lib/format";

const SOURCE_LABELS = Object.fromEntries(sources.map((s) => [s.id, shortCite(s)]));

// One typeface, Space Grotesk (SIL Open Font License), self-hosted: no third-party requests.
const grotesk = localFont({
  src: [{ path: "../fonts/space-grotesk-var.woff2", weight: "300 700", style: "normal" }],
  variable: "--font-grotesk",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: `${SITE.name}: how much water your AI use takes`, template: `%s · ${SITE.name}` },
  description: SITE.description,
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fcfcfc" },
    { media: "(prefers-color-scheme: dark)", color: "#172022" },
  ],
};

// Applies a saved theme choice before paint, to avoid a flash. Tiny and inline on purpose.
const themeScript = `try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={grotesk.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen flex flex-col">
        <a href="#main" className="sr-only-focusable btn btn-primary fixed left-4 top-4 z-50">
          Skip to content
        </a>
        <SourceLabels value={SOURCE_LABELS}>
          <SiteHeader />
          <main id="main" className="flex-1">
            {children}
          </main>
          <GlowListener />
          <RippleListener />
        <SiteFooter />
        </SourceLabels>
      </body>
    </html>
  );
}
