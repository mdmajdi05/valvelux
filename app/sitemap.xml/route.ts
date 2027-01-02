import { indexXml } from "@/lib/sitemap";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
export async function GET() { return new Response(await indexXml(), { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" } }); }
