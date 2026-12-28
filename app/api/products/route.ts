import { NextResponse } from "next/server";
import { getCatalogProducts } from "@/lib/catalog";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const page = Math.max(Number(sp.get("page")) || 1, 1);
  const res = await getCatalogProducts({ q: (sp.get("q") || "").slice(0, 80), category: sp.get("category") || undefined, brand: sp.get("brand") || undefined, page, pageSize: 24 });
  return NextResponse.json(res, { headers: { "Cache-Control": "private, no-store" } });
}
