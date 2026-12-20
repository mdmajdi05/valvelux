import fs from "node:fs";
import path from "node:path";
import { shardIndex } from "@/lib/shard";
import { slugify } from "@/lib/utils";

const GEN = path.join(process.cwd(), "data", "generated");
const cache = new Map<string, unknown>();

function readJson<T>(rel: string, fallback: T): T {
  if (cache.has(rel)) return cache.get(rel) as T;
  try {
    const v = JSON.parse(fs.readFileSync(path.join(GEN, rel), "utf8")) as T;
    cache.set(rel, v);
    return v;
  } catch {
    return fallback;
  }
}

/* ───────────── types ───────────── */
export type Manifest = { total: number; shards: number; chunkSize: number; slimChunks: number; brands: { slug: string; name: string; count: number }[]; categories: Record<string, number>; generatedAt: string };
export type Product = {
  slug: string; id: string; partNumber: string; title: string; shortDescription: string; description: string; category: string;
  manufacturer: string; brandSlug: string; condition: string; type: string; typeSlug: string; crossReferences: string[];
  specifications: Record<string, unknown>; tags: string[]; nsn: string; cage: string; fsc: string; fsg: string; updatedAt: string;
};
export type Slim = { s: string; pn: string; t: string; c: string; b: string; bs: string; ty: string; cd: string; u: string };
export type Category = { slug: string; name: string; description: string; group: string; kind: "site" | "product" | "part"; icon: string; image?: string; features: string[]; manufacturer?: string; industryIds: string[]; productCategorySlugs: string[] };
export type Brand = { slug: string; name: string; productCount: number; categories: string[] };
export type Industry = { id: string; name: string; slug: string; icon: string; description: string; longDescription: string; keyParts: string[] };
export type Section = { h2: string; paragraphs: string[]; list?: string[] };
export type Post = { slug: string; title: string; description: string; excerpt: string; category: string; publishedAt: string; updatedAt: string; readingMinutes: number; relatedCategorySlugs: string[]; sections: Section[] };
export type MegaMenuItem = { title: string; description: string; href: string; count?: number };
export type MegaMenuGroup = { title: string; items: MegaMenuItem[] };

/* ───────────── manifest / products ───────────── */
export const getManifest = () => readJson<Manifest>("manifest.json", { total: 0, shards: 64, chunkSize: 5000, slimChunks: 0, brands: [], categories: {}, generatedAt: "" });

export function getProduct(slug: string): Product | null {
  const m = getManifest();
  if (!m.total) return null;
  const shard = readJson<Record<string, Product>>(`products/shard-${String(shardIndex(slug, m.shards)).padStart(2, "0")}.json`, {});
  return shard[slug] ?? null;
}

export const getSlimChunk = (i: number) => readJson<Slim[]>(`slim/chunk-${String(i).padStart(3, "0")}.json`, []);

type Index = { rows: Slim[]; hay: string[]; pnn: string[] };
function getIndex(): Index {
  const hit = cache.get("__index") as Index | undefined;
  if (hit) return hit;
  const m = getManifest();
  const rows: Slim[] = [];
  for (let i = 0; i < m.slimChunks; i++) rows.push(...getSlimChunk(i));
  const idx = {
    rows,
    hay: rows.map((r) => `${r.pn} ${r.t} ${r.b} ${r.ty}`.toLowerCase()),
    pnn: rows.map((r) => r.pn.toLowerCase().replace(/[^a-z0-9]/g, "")),
  };
  cache.set("__index", idx);
  return idx;
}

export type Query = { q?: string; category?: string; brand?: string; page?: number; pageSize?: number };
const platformTerm = (category: Category | null) => {
  if (!category || category.kind !== "site") return "";
  const model = category.slug.match(/^(lm(?:s)?\d{3,4}|ft8|rb211)/i)?.[1];
  if (model) return model.toLowerCase();
  const frame = category.slug.match(/^ge-frame-(\d+[a-z]?)/i)?.[1];
  return frame ? `frame ${frame.toLowerCase()}` : "";
};

/** Returns one page of slim rows. Totals are deliberately not returned: the UI never shows product counts. */
export function queryProducts({ q = "", category, brand, page = 1, pageSize = 24 }: Query) {
  const { rows, hay, pnn } = getIndex();
  const tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
  const compact = q.toLowerCase().replace(/[^a-z0-9]/g, "");
  const want = pageSize * page + 1;
  const categoryData = category ? getCategory(category) : null;
  const platform = platformTerm(categoryData);
  const platformPattern = platform ? new RegExp(`(^|[^a-z0-9])${platform.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`, "i") : null;
  const matchingCategories = categoryData?.productCategorySlugs.length
    ? categoryData.productCategorySlugs
    : category ? [category] : [];
  const hits: { r: Slim; score: number }[] = [];
  for (let i = 0; i < rows.length && hits.length < (tokens.length ? Math.max(want, 2000) : want); i++) {
    const r = rows[i];
    if (category && !matchingCategories.includes(r.c)) continue;
    if (platformPattern && !platformPattern.test(`${r.pn} ${r.t}`)) continue;
    if (brand && r.bs !== brand) continue;
    let score = 0;
    if (tokens.length) {
      if (!tokens.every((t) => hay[i].includes(t)) && !(compact.length > 2 && pnn[i].includes(compact))) continue;
      score = pnn[i] === compact ? 3 : pnn[i].startsWith(compact) ? 2 : 1;
    }
    hits.push({ r, score });
  }
  if (tokens.length) hits.sort((a, b) => b.score - a.score);
  const start = (page - 1) * pageSize;
  const slice = hits.slice(start, start + pageSize + 1);
  return { items: slice.slice(0, pageSize).map((h) => h.r), hasMore: slice.length > pageSize };
}

export function relatedProducts(p: Product, n = 6): Slim[] {
  const { rows } = getIndex();
  const out: Slim[] = [];
  for (const r of rows) { if (r.s !== p.slug && (r.c === p.category || r.bs === p.brandSlug)) { out.push(r); if (out.length >= n) break; } }
  return out;
}

export const featuredProducts = (n = 6) => queryProducts({ pageSize: n }).items;

export function getFeaturedCategoryMenu(categoryLimit = 5, productsPerCategory = 3) {
  const categories = getCategories();
  const { rows } = getIndex();
  const grouped = new Map<string, { count: number; products: Slim[] }>();
  for (const row of rows) {
    const group = grouped.get(row.c) ?? { count: 0, products: [] };
    group.count++;
    if (group.products.length < productsPerCategory) group.products.push(row);
    grouped.set(row.c, group);
  }
  return categories
    .map((category) => ({
      ...category,
      productCount: grouped.get(category.slug)?.count ?? 0,
      products: grouped.get(category.slug)?.products ?? [],
    }))
    .filter((category) => category.productCount > 0)
    .sort((a, b) => b.productCount - a.productCount || a.name.localeCompare(b.name))
    .slice(0, categoryLimit);
}

/** Resolve a part-number query to a product only when its normalized number matches exactly. */
export function getProductByPartNumber(partNumber: string): Slim | null {
  const compact = partNumber.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!compact) return null;
  return getIndex().rows.find((row) => row.pn.toLowerCase().replace(/[^a-z0-9]/g, "") === compact) ?? null;
}

/* ───────────── categories / brands / industries ───────────── */
type RawCats = { industries?: Industry[]; productCategories?: any[]; partCategories?: any[] };
const rawCats = () => readJson<RawCats>("content/categories.json", {});

const GROUPS = { product: "Product lines", part: "Parts & components" } as const;
const ICON_BY_KEYWORD: [RegExp, string][] = [
  [/sensor|tachom|speed|instrument|monitor|bently/i, "gauge"], [/valve|actuator/i, "sliders"], [/pump|compressor/i, "cog"],
  [/seal|filter|consum/i, "package"], [/defen|aerospace/i, "shield"], [/module|control|automation/i, "cpu"], [/hot|turbine|engine|lm|ft8|rolls|siemens|alstom|solar|ge /i, "zap"],
];
const iconFor = (name: string) => ICON_BY_KEYWORD.find(([re]) => re.test(name))?.[1] ?? "settings";

export function getCategories(): Category[] {
  const hit = cache.get("__cats") as Category[] | undefined;
  if (hit) return hit;
  const list: Category[] = [];
  const seen = new Set<string>();
  const add = (c: Category) => { if (!seen.has(c.slug)) { seen.add(c.slug); list.push(c); } };
  for (const s of readJson<any[]>("content/site-categories.json", [])) {
    const img = s.image && fs.existsSync(path.join(process.cwd(), "public", s.image)) ? s.image : undefined;
    add({ slug: s.slug, name: s.name, description: s.description, group: s.group || "Gas turbine platforms", kind: "site", icon: s.icon || iconFor(s.name), image: img, features: s.features || [], industryIds: [], productCategorySlugs: s.categorySlugs || [] });
  }
  const raw = rawCats();
  for (const p of raw.productCategories ?? []) add({ slug: p.slug, name: p.name, description: p.description, group: GROUPS.product, kind: "product", icon: iconFor(p.name), features: [], industryIds: p.industryIds || [], productCategorySlugs: [] });
  for (const p of raw.partCategories ?? []) add({ slug: p.slug, name: p.name, description: p.description || "", group: GROUPS.part, kind: "part", icon: iconFor(p.name), features: [], manufacturer: p.manufacturer, industryIds: p.industryIds || [], productCategorySlugs: [] });
  cache.set("__cats", list);
  return list;
}
export const getCategory = (slug: string) => getCategories().find((c) => c.slug === slug) ?? null;

const NOT_A_BRAND = new Set(["various", "na", "n-a", ""]);
export function getBrands(): Brand[] {
  const hit = cache.get("__brands") as Brand[] | undefined;
  if (hit) return hit;
  const map = new Map<string, Brand>();
  for (const b of getManifest().brands) if (!NOT_A_BRAND.has(b.slug)) map.set(b.slug, { slug: b.slug, name: b.name, productCount: b.count, categories: [] });
  for (const c of getCategories()) {
    if (!c.manufacturer) continue;
    const slug = slugify(c.manufacturer);
    if (NOT_A_BRAND.has(slug)) continue;
    const b = map.get(slug) ?? { slug, name: c.manufacturer, productCount: 0, categories: [] };
    b.categories.push(c.slug);
    map.set(slug, b);
  }
  const list = [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  cache.set("__brands", list);
  return list;
}
export const getBrand = (slug: string) => getBrands().find((b) => b.slug === slug) ?? null;
export const getIndustries = () => rawCats().industries ?? [];
export const getIndustry = (slug: string) => getIndustries().find((i) => i.slug === slug) ?? null;
export const categoriesForIndustry = (id: string) => getCategories().filter((c) => c.industryIds.includes(id));

/* ───────────── blog ───────────── */
export const getPosts = () => [...readJson<Post[]>("content/blog.json", [])].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
export const getPost = (slug: string) => getPosts().find((p) => p.slug === slug) ?? null;

export type MegaIconKey =
  | "flame" | "fan" | "plane" | "cpu" | "wrench" | "droplets"
  | "zap" | "package" | "settings" | "shield" | "file" | "layers";

export type MegaItem = { title: string; desc: string; href: string; icon: MegaIconKey };
export type MegaTab = { id: string; label: string; heading: string; items: MegaItem[] };

