import type { Metadata } from "next";
import { SITE } from "@/lib/site";
import { buildReport } from "./audit";
import SeoReport from "./SeoReport";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: { absolute: `SEO report (internal) | ${SITE.name}` },
  description: "Private internal SEO audit of pages, metadata, canonical URLs, crawlability and sitemap coverage.",
  robots: { index: false, follow: false, nocache: true },
};

// Access is enforced by proxy.ts (SEO_USER / SEO_PASSWORD).
export default async function SeoDetailsPage() {
  const report = await buildReport();
  return <SeoReport report={report} />;
}