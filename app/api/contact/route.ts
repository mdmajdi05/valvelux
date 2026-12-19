import { NextResponse } from "next/server";
import { contactSchema } from "@/lib/schemas";
import { deliver, rateLimited } from "@/lib/mail";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (rateLimited(ip)) return NextResponse.json({ ok: false, error: "Too many requests. Please try again later." }, { status: 429 });
  let json: unknown;
  try { json = await req.json(); } catch { return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 }); }
  const parsed = contactSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Please check the highlighted fields.", fields: parsed.error.flatten().fieldErrors }, { status: 422 });
  const { website: _hp, ...data } = parsed.data as Record<string, string>;
  try {
    await deliver("contact", "[contact] " + (data.partNumber || data.company) + " - " + data.name, data);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ ok: false, error: "We could not send your request. Please email sales@valvelux.com directly." }, { status: 500 });
  }
}
