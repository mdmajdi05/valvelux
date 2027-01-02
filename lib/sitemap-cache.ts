import "server-only";

export type SitemapSlugEntry = {
  id: string;
  slug: string;
  lastmod?: string;
};

type CachedChunk = {
  entries: SitemapSlugEntry[];
  loadedAt: number;
};

type CacheState = {
  /** id (or slug when id is absent) -> minimal { id, slug, lastmod } */
  products: Map<string, SitemapSlugEntry>;
  /** slug -> canonical product map key (prevents duplicate slugs across ids) */
  productSlugIndex: Map<string, string>;
  categories: Map<string, SitemapSlugEntry>;
  brands: Map<string, SitemapSlugEntry>;
  chunks: Map<number, CachedChunk>;
  inFlightChunks: Map<number, Promise<SitemapSlugEntry[] | null>>;
};

function envInt(name: string, fallback: number, min: number, max: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(value)));
}

const MAX_CACHED_PRODUCTS = envInt("SITEMAP_CACHE_MAX_PRODUCTS", 250_000, 1_000, 2_500_000);
const MAX_CACHED_CHUNKS = envInt("SITEMAP_CACHE_MAX_CHUNKS", 25, 1, 200);
const CHUNK_TTL_MS = envInt("SITEMAP_CHUNK_TTL_MS", 15 * 60_000, 5_000, 24 * 60 * 60_000);

const globalForSitemap = globalThis as typeof globalThis & { __valveluxSitemapCache?: CacheState };

function getState(): CacheState {
  if (!globalForSitemap.__valveluxSitemapCache) {
    globalForSitemap.__valveluxSitemapCache = {
      products: new Map(),
      productSlugIndex: new Map(),
      categories: new Map(),
      brands: new Map(),
      chunks: new Map(),
      inFlightChunks: new Map(),
    };
  }
  return globalForSitemap.__valveluxSitemapCache;
}

export function normalizeLastmod(value?: string): string | undefined {
  if (!value) return undefined;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toISOString().slice(0, 10);
}

function evictOldest<K, V>(map: Map<K, V>, maxSize: number, onEvict?: (key: K, value: V) => void) {
  while (map.size > maxSize) {
    const first = map.entries().next();
    if (first.done) break;
    const [key, value] = first.value;
    map.delete(key);
    onEvict?.(key, value);
  }
}

export function recordProductSlugs(items: Array<{ id?: string; slug?: string; updatedAt?: string }>): void {
  if (!items.length) return;
  const state = getState();
  for (const item of items) {
    const slug = item.slug?.trim();
    if (!slug) continue;
    const id = item.id?.trim() || slug;
    const lastmod = normalizeLastmod(item.updatedAt);

    const prevKey = state.productSlugIndex.get(slug);
    if (prevKey && prevKey !== id) {
      state.products.delete(prevKey);
    }
    if (state.products.has(id)) {
      state.products.delete(id);
    }
    state.products.set(id, { id, slug, lastmod });
    state.productSlugIndex.set(slug, id);
  }
  evictOldest(state.products, MAX_CACHED_PRODUCTS, (key, value) => {
    if (state.productSlugIndex.get(value.slug) === key) {
      state.productSlugIndex.delete(value.slug);
    }
  });
}

export function recordCategorySlugs(items: Array<{ slug?: string; updatedAt?: string }>): void {
  if (!items.length) return;
  const state = getState();
  for (const item of items) {
    const slug = item.slug?.trim();
    if (!slug) continue;
    state.categories.set(slug, { id: slug, slug, lastmod: normalizeLastmod(item.updatedAt) });
  }
}

export function recordBrandSlugs(items: Array<{ slug?: string; updatedAt?: string }>): void {
  if (!items.length) return;
  const state = getState();
  for (const item of items) {
    const slug = item.slug?.trim();
    if (!slug) continue;
    state.brands.set(slug, { id: slug, slug, lastmod: normalizeLastmod(item.updatedAt) });
  }
}

export function getCachedCategorySlugs(): SitemapSlugEntry[] {
  return [...getState().categories.values()];
}

export function getCachedBrandSlugs(): SitemapSlugEntry[] {
  return [...getState().brands.values()];
}

export async function getOrLoadSitemapChunk(
  chunkIndex: number,
  loader: () => Promise<SitemapSlugEntry[] | null>,
): Promise<SitemapSlugEntry[] | null> {
  const state = getState();
  const hit = state.chunks.get(chunkIndex);
  if (hit && Date.now() - hit.loadedAt < CHUNK_TTL_MS) {
    // Refresh LRU position.
    state.chunks.delete(chunkIndex);
    state.chunks.set(chunkIndex, hit);
    return hit.entries;
  }

  const existing = state.inFlightChunks.get(chunkIndex);
  if (existing) return existing;

  const pending = loader()
    .then((entries) => {
      if (entries && entries.length > 0) {
        recordProductSlugs(entries.map((e) => ({ id: e.id, slug: e.slug, updatedAt: e.lastmod })));
        state.chunks.delete(chunkIndex);
        state.chunks.set(chunkIndex, { entries, loadedAt: Date.now() });
        evictOldest(state.chunks, MAX_CACHED_CHUNKS);
      }
      return entries;
    })
    .finally(() => {
      if (state.inFlightChunks.get(chunkIndex) === pending) {
        state.inFlightChunks.delete(chunkIndex);
      }
    });

  state.inFlightChunks.set(chunkIndex, pending);
  return pending;
}

export function getSitemapCacheStats() {
  const state = getState();
  return {
    products: state.products.size,
    maxProducts: MAX_CACHED_PRODUCTS,
    categories: state.categories.size,
    brands: state.brands.size,
    cachedChunks: state.chunks.size,
    maxChunks: MAX_CACHED_CHUNKS,
    chunkTtlMs: CHUNK_TTL_MS,
  };
}
