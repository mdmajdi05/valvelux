import { SITE } from "@/lib/site";
export const slugify = (s: string) =>
  String(s ?? "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export const BRAND_PAGE_SIZE = 60;

export function fit(text: string, max: number): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:\-–]+$/, "") + ".";
}

/** Meta description normaliser: aims for 150–160 characters. */
export function metaDesc(text: string, pad = " Send the part number for availability, condition and lead time."): string {
  let t = text.replace(/\s+/g, " ").trim();
  if (t.length < 150) t = `${t}${pad}`;
  return fit(t, 160);
}

export function metaTitle(base: string, suffix = ` | ${SITE.name}`): string {
  const full = `${base}${suffix}`;
  if (full.length > 60) return base.length <= 60 ? base : fit(base, 60).replace(/\.$/, "");
  const longer = `${base} - Request a Quote${suffix}`;
  return full.length < 50 && longer.length <= 60 ? longer : full;
}

export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
