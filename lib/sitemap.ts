import { abs } from "@/lib/site";
import { getIndustries, getManifest, getPosts } from "@/lib/data";
import { getCatalogBrands, getCatalogCategories, getCatalogProductRows, getCatalogProductTotal } from "@/lib/catalog";

export const HTML_SITEMAP_PAGE_SIZE = 2000;
export const STATIC_PATHS = ["/", "/about", "/products", "/categories", "/brands", "/industries", "/quality-compliance", "/blog", "/faq", "/request-a-quote", "/contact", "/sitemap-html"];
export type Entry = { loc: string; lastmod?: string };

const day = (s?: string) => (s ? new Date(s).toISOString().slice(0, 10) : undefined);
export async function productPageCount() {
  return Math.ceil((await getCatalogProductTotal()) / HTML_SITEMAP_PAGE_SIZE);
}

export async function sitemapFiles(): Promise<string[]> {
  const chunkSize = getManifest().chunkSize || 5000;
  const productChunks = Math.ceil((await getCatalogProductTotal()) / chunkSize);
  return ["pages.xml", ...Array.from({ length: productChunks }, (_, i) => `products-${i}.xml`)];
}

export async function entriesFor(name: string): Promise<Entry[] | null> {
  const m = getManifest(); const gen = day(m.generatedAt);
  if (name === "pages.xml") {
    const [categories, brands, total] = await Promise.all([
      getCatalogCategories(), getCatalogBrands(), getCatalogProductTotal(),
    ]);
    return [
      ...STATIC_PATHS.map((p) => ({ loc: abs(p), lastmod: gen })),
      ...categories.map((c) => ({ loc: abs(`/categories/${c.slug}`), lastmod: gen })),
      ...brands.map((b) => ({ loc: abs(`/brands/${b.slug}`), lastmod: gen })),
      ...getIndustries().map((i) => ({ loc: abs(`/industries/${i.slug}`), lastmod: gen })),
      ...getPosts().map((p) => ({ loc: abs(`/blog/${p.slug}`), lastmod: day(p.updatedAt) })),
      ...Array.from({ length: Math.ceil(total / HTML_SITEMAP_PAGE_SIZE) }, (_, i) => ({ loc: abs(`/sitemap-html/products/${i + 1}`), lastmod: gen })),
    ];
  }
  const match = /^products-(\d+)\.xml$/.exec(name);
  if (match) {
    const i = Number(match[1]);
    const chunkSize = m.chunkSize || 5000;
    const rows = await getCatalogProductRows(i * chunkSize, chunkSize);
    if (!rows.length) return null;
    return rows.map((r) => ({ loc: abs(`/products/${r.s}`), lastmod: day(r.u) }));
  }
  return null;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const urlsetXml = (es: Entry[]) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${es.map((e) => `<url><loc>${esc(e.loc)}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ""}</url>`).join("\n")}\n</urlset>`;
export const indexXml = async () => {
  const lastmod = day(getManifest().generatedAt);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${(await sitemapFiles()).map((f) => `<sitemap><loc>${abs(`/sitemaps/${f}`)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}</sitemap>`).join("\n")}\n</sitemapindex>`;
};
