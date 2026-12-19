import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";

const safeEqual = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

/** HTTP Basic auth gate for /seo-details (SEO_USER / SEO_PASSWORD). Fails closed if the env vars are missing. */
export function proxy(req: NextRequest) {
  const user = process.env.SEO_USER, pass = process.env.SEO_PASSWORD;
  if (!user || !pass) return new NextResponse("SEO area is not configured.", { status: 503, headers: { "X-Robots-Tag": "noindex" } });
  const header = req.headers.get("authorization") ?? "";
  if (header.startsWith("Basic ")) {
    const decoded = Buffer.from(header.slice(6), "base64").toString("utf8");
    const i = decoded.indexOf(":");
    if (i > -1 && safeEqual(decoded.slice(0, i), user) && safeEqual(decoded.slice(i + 1), pass)) {
      const res = NextResponse.next(); res.headers.set("X-Robots-Tag", "noindex, nofollow"); return res;
    }
  }
  return new NextResponse("Authentication required", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="SEO details", charset="UTF-8"', "X-Robots-Tag": "noindex, nofollow" } });
}

export const config = { matcher: ["/seo-details", "/seo-details/:path*"] };
