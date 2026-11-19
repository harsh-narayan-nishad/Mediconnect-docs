import type { Metadata, Viewport } from "next";
import { BRAND_NAME, BRAND_TAGLINE } from "@/lib/brand";
import { Footer } from "@/components/Footer/Footer";
import { AuthGate } from "@/components/Auth/AuthGate";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: `${BRAND_NAME} docs`, template: `%s · ${BRAND_NAME} docs` },
  description: `Engineering documentation for ${BRAND_NAME}: architecture, syllabus notes, research and interview prep. ${BRAND_TAGLINE}`,
  applicationName: `${BRAND_NAME} docs`,
  openGraph: { title: `${BRAND_NAME} docs`, description: BRAND_TAGLINE, type: "website" },
  // Same favicon as the Mediconnect patient app (Medconnect-User-main/public/logo.svg).
  icons: { icon: [{ url: "/logo.svg", type: "image/svg+xml" }] },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [{ color: "#0b0c0e" }],
};

/* Runs before the first paint: the saved theme, else the system's, so there is no flash of the wrong theme. */
const THEME_INIT = `try{var t=localStorage.getItem("mediconnect-docs-theme");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
        {/* Inter + JetBrains Mono: the same type stack as the Pacewise docs. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;900&family=JetBrains+Mono:wght@400;500&display=swap"
        />
      </head>
      <body className="bg-canvas font-sans text-ink antialiased transition-colors duration-200">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:text-canvas"
        >
          Skip to content
        </a>
        {/* sign-in gate: the docs open only for a signed-in team member (components/Auth/AuthGate.tsx) */}
        <AuthGate>
          <main id="main">{children}</main>
          <Footer />
        </AuthGate>
      </body>
    </html>
  );
}
