import type { Metadata } from "next";
import { headers } from "next/headers";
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
  const requestHeaders = await headers();
  const host = (requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "").split(",")[0].trim();
  const siteHost = new URL(SITE.url).host.toLowerCase();
  const isLoopback = /^(localhost|127(?:\.\d{1,3}){3}|\[::1\])(?::\d{1,5})?$/i.test(host);
  const trustedHost = isLoopback || host.toLowerCase() === siteHost;
  const forwardedProto = (requestHeaders.get("x-forwarded-proto") ?? "").split(",")[0].trim().toLowerCase();
  const protocol = isLoopback ? "http" : forwardedProto === "http" || forwardedProto === "https" ? forwardedProto : "https";
  const origin = trustedHost ? `${protocol}://${host}` : `http://127.0.0.1:${process.env.PORT || 3000}`;
  const report = await buildReport(origin);
  return <SeoReport report={report} />;
}