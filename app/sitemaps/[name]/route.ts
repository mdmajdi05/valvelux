import { entriesFor, sitemapFiles, urlsetXml } from "@/lib/sitemap";
export const dynamicParams = true;
export const revalidate = 3600;
export function generateStaticParams() { return sitemapFiles().map((name) => ({ name })); }
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const es = entriesFor((await params).name);
  if (!es) return new Response("Not found", { status: 404 });
  return new Response(urlsetXml(es), { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
