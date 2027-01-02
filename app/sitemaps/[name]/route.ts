import { entriesFor, urlsetXml } from "@/lib/sitemap";
export const dynamicParams = true;
export const dynamic = "force-dynamic";
export const maxDuration = 60;
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const es = await entriesFor((await params).name);
  if (!es) return new Response("Not found", { status: 404 });
  return new Response(urlsetXml(es), { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=900, stale-while-revalidate=86400" } });
}
