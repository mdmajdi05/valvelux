#!/usr/bin/env node
/**
 * Splits the (potentially 50k+) raw product JSON into small shards so the app never
 * loads the whole catalogue to render one page.
 *
 *   data/raw/products.json  ->  data/generated/products/shard-XX.json   (full records, keyed by slug)
 *                               data/generated/slim/chunk-XXX.json      (slim list/search/sitemap records)
 *                               data/generated/manifest.json            (counts, brands, categories)
 *
 * Usage: node scripts/shard-data.mjs [--input data/raw/products.json] [--shards 64] [--chunk 5000]
 * Unit prices and stock quantities are intentionally NOT copied: the site is quotation-only.
 */
import fs from "node:fs";
import path from "node:path";

const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, all) => (v.startsWith("--") ? [...a, [v.slice(2), all[i + 1]]] : a), []));
try { process.loadEnvFile(".env"); } catch {}
const root = process.cwd();
const input = path.resolve(root, args.input ?? "data/raw/products.json");
const SHARDS = Number(args.shards ?? 64);
const CHUNK = Math.min(Number(args.chunk ?? process.env.SITEMAP_CHUNK_SIZE ?? 5000), 50000); // also the sitemap file size
const out = path.join(root, "data", "generated");

// MUST stay identical to lib/shard.ts
export function shardIndex(slug, n) {
  let h = 0x811c9dc5;
  for (let i = 0; i < slug.length; i++) { h ^= slug.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h % n;
}
const slugify = (s) => String(s ?? "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

function readExportedArray(file, exportName) {
  if (!fs.existsSync(file)) return [];
  try {
    const text = fs.readFileSync(file, "utf8");
    const marker = `export const ${exportName}`;
    const markerIndex = text.indexOf(marker);
    if (markerIndex < 0) return [];
    const eqIndex = text.indexOf("=", markerIndex + marker.length);
    const first = text.indexOf("[", eqIndex);
    const last = text.lastIndexOf("]");
    if (eqIndex < 0 || first < 0 || last < first) return [];
    const parsed = JSON.parse(text.slice(first, last + 1));
    return Array.isArray(parsed)
      ? parsed.filter((item) => item && typeof item.slug === "string" && item.slug.trim())
      : [];
  } catch (error) {
    console.warn(`[shard] could not read ${file}: ${error instanceof Error ? error.message : String(error)}`);
    return [];
  }
}

const canonicalCategories = readExportedArray(path.join(root, "data", "raw", "categories.js"), "categories");
const canonicalBrands = readExportedArray(path.join(root, "data", "raw", "brands.js"), "brands");
const categorySet = new Set(canonicalCategories.map((category) => category.slug));
const brandSet = new Set(canonicalBrands.map((brand) => brand.slug));

if (!fs.existsSync(input)) { console.error(`[shard] input not found: ${input}`); process.exit(1); }
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, "products"), { recursive: true });
fs.mkdirSync(path.join(out, "slim"), { recursive: true });

const raw = JSON.parse(fs.readFileSync(input, "utf8"));
const shards = Array.from({ length: SHARDS }, () => ({}));
const slim = [];
const seen = new Set();
const brands = new Map();
const cats = new Map();
let dupes = 0;

for (const p of raw) {
  const slug = p.slug || slugify(`${p.manufacturer}-${p.partNumber}`);
  if (!slug || seen.has(slug)) { dupes++; continue; }
  seen.add(slug);
  const tags = Array.isArray(p.tags) ? p.tags.filter((tag) => typeof tag === "string" && tag.trim()).map((tag) => tag.trim()) : [];
  const tagCategories = [...new Set(tags.filter((tag) => categorySet.size === 0 || categorySet.has(tag)))];
  const brandCandidates = [
    slugify(p.manufacturer || "various"),
    String(p.brandSlug ?? "").trim(),
    String(p.manufacturerSlug ?? "").trim(),
    ...tags,
  ].filter(Boolean);
  const brandSlug = brandCandidates.find((candidate) => brandSet.size === 0 || brandSet.has(candidate))
    ?? slugify(p.manufacturer || "various");
  const full = {
    slug, id: p.id, partNumber: p.partNumber, title: p.displayTitle || p.shortDescription || p.partNumber,
    shortDescription: p.shortDescription || "", description: p.description || "",
    category: p.categorySlug || p.category, manufacturer: p.manufacturer || "Various", brandSlug,
    condition: p.condition || "", type: p.type || "", typeSlug: p.typeSlug || "",
    crossReferences: p.crossReferences || [], specifications: p.specifications || {},
    tags, nsn: p.nsn || "", cage: p.cage || "", fsc: p.fsc || "", fsg: p.fsg || "",
    datasheetUrl: p.datasheetUrl || "", updatedAt: p.updatedAt || p.createdAt || "",
  };
  shards[shardIndex(slug, SHARDS)][slug] = full;
  slim.push({ s: slug, pn: full.partNumber, t: full.title, c: full.category, tc: tagCategories, b: full.manufacturer, bs: brandSlug, ty: full.type, cd: full.condition, u: full.updatedAt });
  const b = brands.get(brandSlug) ?? { slug: brandSlug, name: full.manufacturer, count: 0 }; b.count++; brands.set(brandSlug, b);
  for (const categorySlug of new Set([full.category, ...tagCategories].filter(Boolean))) {
    cats.set(categorySlug, (cats.get(categorySlug) ?? 0) + 1);
  }
}

shards.forEach((s, i) => fs.writeFileSync(path.join(out, "products", `shard-${String(i).padStart(2, "0")}.json`), JSON.stringify(s)));
const chunks = Math.max(1, Math.ceil(slim.length / CHUNK));
for (let i = 0; i < chunks; i++) fs.writeFileSync(path.join(out, "slim", `chunk-${String(i).padStart(3, "0")}.json`), JSON.stringify(slim.slice(i * CHUNK, (i + 1) * CHUNK)));

fs.writeFileSync(path.join(out, "manifest.json"), JSON.stringify({
  generatedAt: new Date().toISOString(), total: slim.length, shards: SHARDS, chunkSize: CHUNK, slimChunks: chunks,
  brands: [...brands.values()].sort((a, b) => b.count - a.count),
  categories: Object.fromEntries(cats),
}));
// Copy small content files next to the shards so the runtime image does not need data/raw.
fs.mkdirSync(path.join(out, "content"), { recursive: true });
for (const f of ["blog.json", "categories.json", "site-categories.json"]) {
  const src = path.join(root, "data", "raw", f);
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(out, "content", f));
}
fs.writeFileSync(path.join(out, "content", "categories-list.json"), JSON.stringify(canonicalCategories.map(({ name, slug }) => ({ name, slug }))));
fs.writeFileSync(path.join(out, "content", "brands-list.json"), JSON.stringify(canonicalBrands.map(({ name, slug }) => ({ name, slug }))));
console.log(`[shard] ${slim.length} products -> ${SHARDS} shards, ${chunks} slim chunks, ${brands.size} brands, ${cats.size} categories (${dupes} skipped duplicates); canonical filters: ${canonicalBrands.length} brands / ${canonicalCategories.length} categories`);
