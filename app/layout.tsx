import type { Metadata, Viewport } from "next";
import "./globals.css";
import Providers from "@/components/Providers";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { JsonLd } from "@/components/ui";
import { SITE } from "@/lib/site";
import { organizationLd, websiteLd } from "@/lib/seo";

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#142d4e" };
// Allow the external catalog snapshot fetch to finish on Vercel instead of being cut off early.
export const maxDuration = 60;
export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  applicationName: SITE.name,
  icons: { icon: "/icon.jpg" },
  formatDetection: { telephone: false },
};


export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:bg-white focus:p-3">Skip to content</a>
        <JsonLd data={[organizationLd(), websiteLd()]} />
        <Providers>
          <Header />
          <main id="main">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
