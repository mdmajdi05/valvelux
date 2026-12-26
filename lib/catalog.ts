import "server-only";
import {
    getCategories,
    getManifest,
    getProduct,
    getSlimChunk,
    type Brand,
    type Category,
    type Product,
    type Slim,
} from "@/lib/data";
import { slugify } from "@/lib/utils";

type CatalogQuery = { q?: string; category?: string; brand?: string; page?: number; pageSize?: number };
type CatalogResult = { items: Slim[]; hasMore: boolean; source: "api" | "fallback" };
type ApiPage<T> = { data: T[]; pagination?: { totalPages?: number } };
type CatalogFallback = { rows: Slim[]; categories: Category[]; brands: Brand[]; products: Set<string> };
type CatalogSnapshot = { rows: Slim[]; categories: Category[]; brands: Brand[]; products: Map<string, Product>; loadedAt: number; source: "api" | "fallback" };

const FALLBACK_PRODUCT_LIMIT = 20_000;
const FALLBACK_CATEGORY_LIMIT = 100;
const FALLBACK_BRAND_LIMIT = 100;
const API_TIMEOUT_MS = 15_000;
const API_REQUEST_INTERVAL_MS = 520;
const SNAPSHOT_TTL_MS = 5 * 60_000;
const SNAPSHOT_RETRY_MS = 60_000;
let fallbackCache: CatalogFallback | undefined;
let activeSnapshot: CatalogSnapshot | undefined;
let snapshotRefresh: Promise<CatalogSnapshot | null> | undefined;
let snapshotRetryAt = 0;
let lastApiRequestAt = 0;
let apiRequestQueue = Promise.resolve();

function apiBase() {
    const configured = process.env.CATALOG_API_URL?.trim().replace(/\/+$/, "");
    if (!configured || !process.env.CATALOG_API_TOKEN?.trim()) return null;
    return configured.endsWith("/api/v1") ? configured : `${configured}/api/v1`;
}

async function getJson<T>(path: string): Promise<T | null> {
    const base = apiBase();
    if (!base) return null;
    try {
        const scheduled = apiRequestQueue.then(async () => {
            const delay = API_REQUEST_INTERVAL_MS - (Date.now() - lastApiRequestAt);
            if (delay > 0) await wait(delay);
            lastApiRequestAt = Date.now();
        });
        apiRequestQueue = scheduled.catch(() => undefined);
        await scheduled;
        const response = await fetch(`${base}${path}`, {
            headers: { Authorization: `Bearer ${process.env.CATALOG_API_TOKEN}` },
            cache: "no-store",
            signal: AbortSignal.timeout(API_TIMEOUT_MS),
        });
        if (!response.ok) return null;
        return (await response.json()) as T;
    } catch {
        return null;
    }
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function strings(value: unknown): string[] {
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function fallback(): CatalogFallback {
    if (fallbackCache) return fallbackCache;

    const manifest = getManifest();
    const topCategories = new Set(
        Object.entries(manifest.categories).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([slug]) => slug),
    );
    const topBrands = new Set(manifest.brands.slice(0, 25).map((brand) => brand.slug));
    const rows: Slim[] = [];
    for (let i = 0; i < manifest.slimChunks; i++) rows.push(...getSlimChunk(i));

    const candidates = rows
        .filter((row) => topCategories.has(row.c) || topBrands.has(row.bs))
        .sort((a, b) => {
            const scoreA = Number(topCategories.has(a.c)) + Number(topBrands.has(a.bs));
            const scoreB = Number(topCategories.has(b.c)) + Number(topBrands.has(b.bs));
            return scoreB - scoreA || a.s.localeCompare(b.s);
        })
        .slice(0, FALLBACK_PRODUCT_LIMIT);

    const productCounts = new Map<string, number>();
    const brandCounts = new Map<string, { name: string; count: number }>();
    const brandCategories = new Map<string, Set<string>>();
    const siteCategories = getCategories().filter((category) => category.kind === "site");
    const siteCategoriesByProductSlug = new Map<string, string[]>();
    for (const category of siteCategories) {
        for (const productSlug of category.productCategorySlugs) {
            const categories = siteCategoriesByProductSlug.get(productSlug) ?? [];
            categories.push(category.slug);
            siteCategoriesByProductSlug.set(productSlug, categories);
        }
    }
    for (const row of candidates) {
        productCounts.set(row.c, (productCounts.get(row.c) ?? 0) + 1);
        const brand = brandCounts.get(row.bs) ?? { name: row.b, count: 0 };
        brand.count++;
        brandCounts.set(row.bs, brand);
        for (const categorySlug of siteCategoriesByProductSlug.get(row.c) ?? []) {
            const slugs = brandCategories.get(row.bs) ?? new Set<string>();
            slugs.add(categorySlug);
            brandCategories.set(row.bs, slugs);
        }
    }

    const categories = siteCategories
        .map((category) => {
            const productCount = category.productCategorySlugs.reduce((total, slug) => total + (productCounts.get(slug) ?? 0), 0)
                || productCounts.get(category.slug) || 0;
            return { category, productCount };
        })
        .filter(({ productCount }) => productCount > 0)
        .sort((a, b) => b.productCount - a.productCount || a.category.name.localeCompare(b.category.name))
        .slice(0, FALLBACK_CATEGORY_LIMIT)
        .map(({ category }) => category);

    const brands: Brand[] = [...brandCounts]
        .map(([slug, brand]) => ({ slug, name: brand.name, productCount: brand.count, categories: [...(brandCategories.get(slug) ?? [])] }))
        .sort((a, b) => b.productCount - a.productCount || a.name.localeCompare(b.name))
        .slice(0, FALLBACK_BRAND_LIMIT);

    fallbackCache = { rows: candidates, categories, brands, products: new Set(candidates.map((row) => row.s)) };
    return fallbackCache;
}

export function getCatalogFallbackSnapshot(): CatalogFallback {
    return fallback();
}

export async function getCatalogSnapshot() {
    return currentSnapshot();
}

function toSlim(value: Record<string, unknown>): Slim {
    const manufacturer = typeof value.manufacturer === "string" ? value.manufacturer : "Various";
    const partNumber = typeof value.partNumber === "string" ? value.partNumber : "";
    const title = typeof value.displayTitle === "string" && value.displayTitle
        ? value.displayTitle
        : typeof value.shortDescription === "string" ? value.shortDescription : partNumber;
    return {
        s: String(value.slug ?? ""),
        pn: partNumber,
        t: title,
        c: String(value.categorySlug ?? value.category ?? ""),
        b: manufacturer,
        bs: String(value.brandSlug ?? slugify(manufacturer)),
        ty: String(value.type ?? ""),
        cd: String(value.condition ?? ""),
        u: String(value.updatedAt ?? ""),
    };
}

function toProduct(value: Record<string, unknown>): Product {
    const slim = toSlim(value);
    return {
        slug: slim.s,
        id: String(value.id ?? ""),
        partNumber: slim.pn,
        title: slim.t,
        shortDescription: String(value.shortDescription ?? ""),
        description: String(value.description ?? ""),
        category: slim.c,
        manufacturer: slim.b,
        brandSlug: slim.bs,
        condition: slim.cd,
        type: slim.ty,
        typeSlug: String(value.typeSlug ?? ""),
        crossReferences: strings(value.crossReferences),
        specifications: value.specifications && typeof value.specifications === "object" && !Array.isArray(value.specifications)
            ? value.specifications as Record<string, unknown> : {},
        tags: strings(value.tags),
        nsn: String(value.nsn ?? ""),
        cage: String(value.cage ?? ""),
        fsc: String(value.fsc ?? ""),
        fsg: String(value.fsg ?? ""),
        updatedAt: slim.u,
    };
}

function toCategory(value: Record<string, unknown>): Category | null {
    if (String(value.kind ?? "SITE").toUpperCase() !== "SITE") return null;
    const slug = String(value.slug ?? "");
    if (!slug) return null;
    return {
        slug,
        name: String(value.name ?? slug),
        description: String(value.description ?? ""),
        group: String(value.group ?? "Gas turbine platforms"),
        kind: "site",
        icon: String(value.icon ?? "settings"),
        image: typeof value.image === "string" ? value.image : undefined,
        features: strings(value.features),
        industryIds: strings(value.industries),
        productCategorySlugs: strings(value.productCategorySlugs ?? value.categorySlugs).length
            ? strings(value.productCategorySlugs ?? value.categorySlugs) : [slug],
    };
}

function toBrand(value: Record<string, unknown>): Brand | null {
    const slug = String(value.slug ?? "");
    if (!slug) return null;
    return {
        slug,
        name: String(value.name ?? slug),
        productCount: Number(value.productCount ?? 0),
        categories: strings(value.categories),
    };
}

async function fetchAllPages(entity: "categories" | "brands" | "products"): Promise<Record<string, unknown>[] | null> {
    const first = await getJson<ApiPage<Record<string, unknown>>>(`/${entity}?page=1&limit=100`);
    if (!first || !Array.isArray(first.data)) return null;
    const totalPages = Number(first.pagination?.totalPages);
    if (!Number.isInteger(totalPages) || totalPages < 1) return null;

    const all = [...first.data];
    for (let pageNumber = 2; pageNumber <= totalPages; pageNumber++) {
        const page = await getJson<ApiPage<Record<string, unknown>>>(`/${entity}?page=${pageNumber}&limit=100`);
        if (!page || !Array.isArray(page.data)) return null;
        all.push(...page.data);
    }
    return all;
}

async function loadSnapshot(): Promise<CatalogSnapshot | null> {
    const [rawCategories, rawBrands, rawProducts] = await Promise.all([
        fetchAllPages("categories"),
        fetchAllPages("brands"),
        fetchAllPages("products"),
    ]);
    if (!rawCategories || !rawBrands || !rawProducts) return null;

    const categories = rawCategories.map(toCategory).filter((value): value is Category => value !== null);
    const products = new Map<string, Product>();
    const productRows = rawProducts.map((raw) => {
        const product = toProduct(raw);
        if (product.slug && product.partNumber) products.set(product.slug, product);
        return toSlim(raw);
    }).filter((row) => row.s && row.pn);
    const productCounts = new Map<string, number>();
    const brandCounts = new Map<string, { name: string; count: number; categories: Set<string> }>();
    const categoryByProductSlug = new Map<string, string[]>();
    for (const category of categories) {
        for (const productSlug of category.productCategorySlugs) {
            const slugs = categoryByProductSlug.get(productSlug) ?? [];
            slugs.push(category.slug);
            categoryByProductSlug.set(productSlug, slugs);
        }
    }
    for (const row of productRows) {
        productCounts.set(row.c, (productCounts.get(row.c) ?? 0) + 1);
        const brand = brandCounts.get(row.bs) ?? { name: row.b, count: 0, categories: new Set<string>() };
        brand.count++;
        for (const slug of categoryByProductSlug.get(row.c) ?? []) brand.categories.add(slug);
        brandCounts.set(row.bs, brand);
    }

    const categoryList = categories.map((category) => ({
        ...category,
        productCount: category.productCategorySlugs.reduce((sum, slug) => sum + (productCounts.get(slug) ?? 0), 0)
            || productCounts.get(category.slug) || 0,
    }));
    const apiBrands = rawBrands.map(toBrand).filter((value): value is Brand => value !== null);
    const brandList = apiBrands.map((brand) => {
        const counts = brandCounts.get(brand.slug);
        return {
            ...brand,
            productCount: counts?.count ?? brand.productCount,
            categories: brand.categories.length ? brand.categories : [...(counts?.categories ?? [])],
        };
    });
    for (const [slug, value] of brandCounts) {
        if (!brandList.some((brand) => brand.slug === slug)) {
            brandList.push({ slug, name: value.name, productCount: value.count, categories: [...value.categories] });
        }
    }

    return {
        rows: productRows,
        products,
        categories: categoryList.sort((a, b) => b.productCount - a.productCount || a.name.localeCompare(b.name)),
        brands: brandList.sort((a, b) => b.productCount - a.productCount || a.name.localeCompare(b.name)),
        loadedAt: Date.now(),
        source: "api",
    };
}

async function refreshSnapshot(): Promise<CatalogSnapshot | null> {
    if (snapshotRefresh) return snapshotRefresh;
    snapshotRefresh = loadSnapshot()
        .then((snapshot) => {
            if (snapshot) {
                activeSnapshot = snapshot;
                snapshotRetryAt = 0;
            } else {
                snapshotRetryAt = Date.now() + SNAPSHOT_RETRY_MS;
            }
            return snapshot;
        })
        .catch(() => {
            snapshotRetryAt = Date.now() + SNAPSHOT_RETRY_MS;
            return null;
        })
        .finally(() => { snapshotRefresh = undefined; });
    return snapshotRefresh;
}

async function currentSnapshot(): Promise<CatalogSnapshot> {
    if (activeSnapshot && Date.now() - activeSnapshot.loadedAt < SNAPSHOT_TTL_MS) return activeSnapshot;
    if (apiBase() && Date.now() >= snapshotRetryAt) {
        await refreshSnapshot();
    }
    // A prior complete API snapshot is preferable to local data if a later refresh fails.
    if (activeSnapshot) return activeSnapshot;
    const local = fallback();
    return { rows: local.rows, categories: local.categories, brands: local.brands, products: new Map(), loadedAt: 0, source: "fallback" };
}

export async function getCatalogCategories(): Promise<Category[]> {
    return (await currentSnapshot()).categories;
}

export async function getCatalogCategory(slug: string): Promise<Category | null> {
    return (await getCatalogCategories()).find((category) => category.slug === slug) ?? null;
}

export async function getCatalogBrands(): Promise<Brand[]> {
    return (await currentSnapshot()).brands;
}

export async function getCatalogBrand(slug: string): Promise<Brand | null> {
    return (await getCatalogBrands()).find((brand) => brand.slug === slug) ?? null;
}

export async function getCatalogProducts({ q = "", category, brand, page = 1, pageSize = 24 }: CatalogQuery = {}): Promise<CatalogResult> {
    const safePage = Math.max(1, Math.floor(page));
    const safeLimit = Math.min(100, Math.max(1, Math.floor(pageSize)));
    const snapshot = await currentSnapshot();
    const categoryData = category ? snapshot.categories.find((item) => item.slug === category) : undefined;
    const categorySlugs = categoryData?.productCategorySlugs.length ? categoryData.productCategorySlugs : category ? [category] : [];
    const tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
    const matches = snapshot.rows.filter((row) => {
        if (categorySlugs.length && !categorySlugs.includes(row.c)) return false;
        if (brand && row.bs !== brand) return false;
        const haystack = `${row.pn} ${row.t} ${row.b} ${row.ty}`.toLowerCase();
        return tokens.every((token) => haystack.includes(token));
    });
    const start = (safePage - 1) * safeLimit;
    return {
        items: matches.slice(start, start + safeLimit),
        hasMore: start + safeLimit < matches.length,
        source: snapshot.source,
    };
}

export async function getCatalogProduct(slug: string): Promise<Product | null> {
    const snapshot = await currentSnapshot();
    if (snapshot.source === "api") return snapshot.products.get(slug) ?? null;
    if (!fallback().products.has(slug)) return null;
    return getProduct(slug);
}

export async function getCatalogProductByPartNumber(partNumber: string): Promise<Slim | null> {
    const result = await getCatalogProducts({ q: partNumber, pageSize: 100 });
    const normalized = partNumber.toLowerCase().replace(/[^a-z0-9]/g, "");
    return result.items.find((row) => row.pn.toLowerCase().replace(/[^a-z0-9]/g, "") === normalized) ?? null;
}

