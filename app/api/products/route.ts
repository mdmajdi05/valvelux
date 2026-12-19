import { NextResponse } from "next/server";
import { queryProducts } from "@/lib/data";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const page = Math.min(Math.max(Number(sp.get("page")) || 1, 1), 2000);
  const res = queryProducts({ q: (sp.get("q") || "").slice(0, 80), category: sp.get("category") || undefined, brand: sp.get("brand") || undefined, page, pageSize: 24 });
  return NextResponse.json(res, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
}
