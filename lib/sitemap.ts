import { abs } from "@/lib/site";
import { getIndustries, getManifest, getPosts } from "@/lib/data";
import { getCatalogBrands, getCatalogCategories, getCatalogProductSitemapRows, getCatalogProductTotal } from "@/lib/catalog";
import { getOrLoadSitemapChunk, normalizeLastmod } from "@/lib/sitemap-cache";

export const HTML_SITEMAP_PAGE_SIZE = 2000;
export const MAX_SITEMAP_URLS = 50_000;
export const STATIC_PATHS = ["/", "/about", "/products", "/categories", "/brands", "/industries", "/quality-compliance", "/blog", "/faq", "/request-a-quote", "/contact", "/sitemap-html"];
export type Entry = { loc: string; lastmod?: string };

export function getSitemapChunkSize(): number {
  const envRaw = process.env.SITEMAP_CHUNK_SIZE?.trim();
  const parsed = envRaw ? Number(envRaw) : NaN;
  const raw = Number.isFinite(parsed) && parsed > 0 ? parsed : (getManifest().chunkSize || 10_000);
  return Math.min(MAX_SITEMAP_URLS, Math.max(1, Math.floor(raw)));
}

function dedupeEntries(entries: Entry[]): Entry[] {
  const seen = new Set<string>();
  const out: Entry[] = [];
  for (const entry of entries) {
    if (!entry.loc || seen.has(entry.loc)) continue;
    seen.add(entry.loc);
    out.push(entry);
  }
  return out;
}

export async function productPageCount() {
  return Math.ceil((await getCatalogProductTotal()) / HTML_SITEMAP_PAGE_SIZE);
}

export async function sitemapFiles(): Promise<string[]> {
  const chunkSize = getSitemapChunkSize();
  const productChunks = Math.ceil((await getCatalogProductTotal()) / chunkSize);
  return ["pages.xml", ...Array.from({ length: productChunks }, (_, i) => `products-${i}.xml`)];
}

export async function entriesFor(name: string): Promise<Entry[] | null> {
  const m = getManifest();
  const gen = normalizeLastmod(m.generatedAt);
  if (name === "pages.xml") {
    const [categories, brands, total] = await Promise.all([
      getCatalogCategories(), getCatalogBrands(), getCatalogProductTotal(),
    ]);
    return dedupeEntries([
      ...STATIC_PATHS.map((p) => ({ loc: abs(p), lastmod: gen })),
      ...categories.map((c) => ({ loc: abs(`/categories/${c.slug}`), lastmod: gen })),
      ...brands.map((b) => ({ loc: abs(`/brands/${b.slug}`), lastmod: gen })),
      ...getIndustries().map((i) => ({ loc: abs(`/industries/${i.slug}`), lastmod: gen })),
      ...getPosts().map((p) => ({ loc: abs(`/blog/${p.slug}`), lastmod: normalizeLastmod(p.updatedAt) })),
      ...Array.from({ length: Math.ceil(total / HTML_SITEMAP_PAGE_SIZE) }, (_, i) => ({ loc: abs(`/sitemap-html/products/${i + 1}`), lastmod: gen })),
    ]);
  }
  const match = /^products-(\d+)\.xml$/.exec(name);
  if (match) {
    const i = Number(match[1]);
    if (!Number.isSafeInteger(i) || i < 0) return null;
    const chunkSize = getSitemapChunkSize();
    const rows = await getOrLoadSitemapChunk(i, async () => {
      const batch = await getCatalogProductSitemapRows(i * chunkSize, chunkSize);
      return batch.length ? batch : null;
    });
    if (!rows?.length) return null;
    return dedupeEntries(rows.map((r) => ({ loc: abs(`/products/${r.slug}`), lastmod: r.lastmod })));
  }
  return null;
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
export const urlsetXml = (es: Entry[]) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${es.map((e) => `<url><loc>${esc(e.loc)}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ""}</url>`).join("\n")}\n</urlset>`;
export const indexXml = async () => {
  const lastmod = normalizeLastmod(getManifest().generatedAt);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${(await sitemapFiles()).map((f) => `<sitemap><loc>${esc(abs(`/sitemaps/${f}`))}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}</sitemap>`).join("\n")}\n</sitemapindex>`;
};
