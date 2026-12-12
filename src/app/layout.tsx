import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/manrope";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";
import { SITE } from "@/lib/site";
import { env } from "@/lib/env";

// Every page is rendered per-request so the CSP nonce set in src/proxy.ts is applied to Next's scripts.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: { default: `${SITE.name} — ${SITE.tagline}`, template: `%s | ${SITE.short}` },
  description: "Building world-class infrastructure for a stronger, more connected India. Highways, expressways and long-term value for investors and communities.",
  openGraph: { type: "website", siteName: SITE.name, title: `${SITE.name} — ${SITE.tagline}`, description: "Building world-class infrastructure for a stronger, more connected India.", images: ["/images/hero-aerial.jpg"] },
  robots: { index: true, follow: true },
  referrer: "strict-origin-when-cross-origin",
};
export const viewport: Viewport = { themeColor: "#071426", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
