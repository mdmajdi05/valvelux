import { abs } from "@/lib/site";
import { getBrands, getCategories, getIndustries, getManifest, getPosts, getSlimChunk } from "@/lib/data";

export const HTML_SITEMAP_PAGE_SIZE = 2000;
export const STATIC_PATHS = ["/", "/about", "/products", "/categories", "/brands", "/industries", "/quality-compliance", "/blog", "/faq", "/request-a-quote", "/contact", "/sitemap-html"];
export type Entry = { loc: string; lastmod?: string };

const day = (s?: string) => (s ? new Date(s).toISOString().slice(0, 10) : undefined);
export const productPageCount = () => Math.ceil(getManifest().total / HTML_SITEMAP_PAGE_SIZE);

export function sitemapFiles(): string[] {
  const m = getManifest();
  return ["pages.xml", ...Array.from({ length: m.slimChunks }, (_, i) => `products-${i}.xml`)];
}

export function entriesFor(name: string): Entry[] | null {
  const m = getManifest(); const gen = day(m.generatedAt);
  if (name === "pages.xml") {
    return [
      ...STATIC_PATHS.map((p) => ({ loc: abs(p), lastmod: gen })),
      ...getCategories().map((c) => ({ loc: abs(`/categories/${c.slug}`), lastmod: gen })),
      ...getBrands().map((b) => ({ loc: abs(`/brands/${b.slug}`), lastmod: gen })),
      ...getIndustries().map((i) => ({ loc: abs(`/industries/${i.slug}`), lastmod: gen })),
      ...getPosts().map((p) => ({ loc: abs(`/blog/${p.slug}`), lastmod: day(p.updatedAt) })),
      ...Array.from({ length: productPageCount() }, (_, i) => ({ loc: abs(`/sitemap-html/products/${i + 1}`), lastmod: gen })),
    ];
  }
  const match = /^products-(\d+)\.xml$/.exec(name);
  if (match) {
    const i = Number(match[1]);
    if (i >= m.slimChunks) return null;
    return getSlimChunk(i).map((r) => ({ loc: abs(`/products/${r.s}`), lastmod: day(r.u) }));
  }
  return null;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const urlsetXml = (es: Entry[]) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${es.map((e) => `<url><loc>${esc(e.loc)}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ""}</url>`).join("\n")}\n</urlset>`;
export const indexXml = () => {
  const lastmod = day(getManifest().generatedAt);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapFiles().map((f) => `<sitemap><loc>${abs(`/sitemaps/${f}`)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}</sitemap>`).join("\n")}\n</sitemapindex>`;
};
