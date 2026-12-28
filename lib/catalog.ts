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
type ApiPage<T> = {
    data: T[];
    pagination?: { totalPages?: number; total?: number; limit?: number; page?: number };
    totalPages?: number;
    meta?: { totalPages?: number; total?: number };
};
type CatalogFallback = { rows: Slim[]; categories: Category[]; brands: Brand[]; products: Set<string> };
type CatalogSnapshot = { rows: Slim[]; categories: Category[]; brands: Brand[]; products: Map<string, Product>; loadedAt: number; source: "api" | "fallback" };

const FALLBACK_PRODUCT_LIMIT = 20_000;
const FALLBACK_BRAND_LIMIT = 100;
const API_PAGE_SIZE = 100;
const MAX_API_PAGES = 1_000; // safety cap: 100k records per entity
const SNAPSHOT_TTL_MS = 5 * 60_000;
const SNAPSHOT_RETRY_MS = 60_000;
const API_TIMEOUT_MS = envInt("CATALOG_API_TIMEOUT_MS", 15_000, 1_000, 60_000);
const API_SNAPSHOT_TIMEOUT_MS = envInt("CATALOG_API_SNAPSHOT_TIMEOUT_MS", 45_000, 5_000, 180_000);
const API_REQUEST_INTERVAL_MS = envInt("CATALOG_API_REQUEST_INTERVAL_MS", 0, 0, 5_000);
const API_CONCURRENCY = envInt("CATALOG_API_CONCURRENCY", 6, 1, 16);
let fallbackCache: CatalogFallback | undefined;
let activeSnapshot: CatalogSnapshot | undefined;
let snapshotRefresh: Promise<CatalogSnapshot | null> | undefined;
let snapshotRetryAt = 0;
let lastApiRequestAt = 0;
let apiRequestQueue = Promise.resolve();
let configWarningLogged = false;
let lastApiErrorAt = 0;
let activeApiRequests = 0;
type ApiWaiter = { resolve: (acquired: boolean) => void; signal?: AbortSignal; onAbort?: () => void };
const waitingApiRequests: ApiWaiter[] = [];

function envInt(name: string, fallback: number, min: number, max: number) {
    const raw = process.env[name]?.trim();
    if (!raw) return fallback;
    const value = Number(raw);
    if (!Number.isFinite(value)) return fallback;
    return Math.min(max, Math.max(min, Math.floor(value)));
}

function apiConfig() {
    const url = process.env.CATALOG_API_URL?.trim().replace(/\/+$/, "");
    const token = process.env.CATALOG_API_TOKEN?.trim();
    if (!url || !token) {
        if (!configWarningLogged) {
            configWarningLogged = true;
            console.warn(url || token
                ? "[catalog] Both CATALOG_API_URL and CATALOG_API_TOKEN are required for the external catalog; serving bundled fallback data."
                : "[catalog] CATALOG_API_URL and CATALOG_API_TOKEN are not configured; serving bundled fallback data.");
        }
        return null;
    }
    return {
        base: url.endsWith("/api/v1") ? url : `${url}/api/v1`,
        token,
    };
}

function logApiFailure(message: string) {
    const now = Date.now();
    if (now - lastApiErrorAt < 10_000) return;
    lastApiErrorAt = now;
    console.error(`[catalog] External API request failed: ${message}`);
}

function describeError(error: unknown) {
    if (!(error instanceof Error)) return "unknown error";
    if (error.name === "TimeoutError" || error.name === "AbortError") return "request timed out";
    const cause = (error as Error & { cause?: { code?: string } }).cause;
    return cause?.code ? `${error.message} (${cause.code})` : error.message;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function throttleApiRequest() {
    if (API_REQUEST_INTERVAL_MS <= 0) return;
    const scheduled = apiRequestQueue.then(async () => {
        const delay = API_REQUEST_INTERVAL_MS - (Date.now() - lastApiRequestAt);
        if (delay > 0) await wait(delay);
        lastApiRequestAt = Date.now();
    });
    apiRequestQueue = scheduled.catch(() => undefined);
    await scheduled;
}

function acquireApiSlot(signal?: AbortSignal): Promise<boolean> {
    if (signal?.aborted) return Promise.resolve(false);
    if (activeApiRequests < API_CONCURRENCY) {
        activeApiRequests++;
        return Promise.resolve(true);
    }
    return new Promise<boolean>((resolve) => {
        const waiter: ApiWaiter = { resolve, signal };
        if (signal) {
            waiter.onAbort = () => {
                const index = waitingApiRequests.indexOf(waiter);
                if (index >= 0) waitingApiRequests.splice(index, 1);
                resolve(false);
            };
            signal.addEventListener("abort", waiter.onAbort, { once: true });
        }
        waitingApiRequests.push(waiter);
    });
}

function releaseApiSlot() {
    const next = waitingApiRequests.shift();
    if (!next) {
        activeApiRequests = Math.max(0, activeApiRequests - 1);
        return;
    }
    if (next.signal && next.onAbort) next.signal.removeEventListener("abort", next.onAbort);
    // Ownership of the active slot transfers to the waiting request.
    next.resolve(true);
}

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T | null> {
    const config = apiConfig();
    if (!config) return null;

    for (let attempt = 1; attempt <= 2; attempt++) {
        if (signal?.aborted) return null;
        await throttleApiRequest();
        const acquired = await acquireApiSlot(signal);
        if (!acquired) return null;
        try {
            if (signal?.aborted) return null;
            const timeout = AbortSignal.timeout(API_TIMEOUT_MS);
            const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
            const response = await fetch(`${config.base}${path}`, {
                headers: { Authorization: `Bearer ${config.token}`, Accept: "application/json" },
                cache: "no-store",
                signal: requestSignal,
            });
            if (!response.ok) {
                logApiFailure(`${path} returned HTTP ${response.status}`);
                if (attempt < 2 && (response.status === 429 || response.status >= 500)) {
                    await wait(300 * attempt);
                    continue;
                }
                return null;
            }
            return (await response.json()) as T;
        } catch (error) {
            logApiFailure(`${path}: ${describeError(error)}`);
            if (attempt < 2 && !signal?.aborted) {
                await wait(250 * attempt);
                continue;
            }
            return null;
        } finally {
            releaseApiSlot();
        }
    }
    return null;
}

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

function readTotalPages(page: ApiPage<Record<string, unknown>>): number | null {
    const direct = Number(page.pagination?.totalPages ?? page.totalPages ?? page.meta?.totalPages);
    if (Number.isInteger(direct) && direct >= 1) return direct;
    const total = Number(page.pagination?.total ?? page.meta?.total);
    if (Number.isInteger(total) && total >= 0) {
        const limit = Number(page.pagination?.limit) || API_PAGE_SIZE;
        return Math.max(1, Math.ceil(total / limit));
    }
    return null;
}

async function fetchAllPages(entity: "categories" | "brands" | "products", signal?: AbortSignal): Promise<Record<string, unknown>[] | null> {
    const first = await getJson<ApiPage<Record<string, unknown>>>(`/${entity}?page=1&limit=${API_PAGE_SIZE}`, signal);
    if (!first || !Array.isArray(first.data)) return null;

    const totalPages = readTotalPages(first);
    if (totalPages !== null) {
        if (totalPages > MAX_API_PAGES) {
            logApiFailure(`${entity}: ${totalPages} pages exceeds the ${MAX_API_PAGES}-page safety limit`);
            return null;
        }
        if (totalPages === 1) return first.data;
        const pageNumbers = Array.from({ length: totalPages - 1 }, (_, index) => index + 2);
        const pages = await Promise.all(pageNumbers.map((pageNumber) =>
            getJson<ApiPage<Record<string, unknown>>>(`/${entity}?page=${pageNumber}&limit=${API_PAGE_SIZE}`, signal),
        ));
        const all = [...first.data];
        for (const page of pages) {
            if (!page || !Array.isArray(page.data)) return null;
            all.push(...page.data);
        }
        return all;
    }

    // Some APIs omit pagination metadata. A short first page is the whole result;
    // otherwise probe subsequent pages until a short/empty page is returned.
    if (first.data.length < API_PAGE_SIZE) return first.data;
    const all = [...first.data];
    for (let pageNumber = 2; pageNumber <= MAX_API_PAGES; pageNumber++) {
        const page = await getJson<ApiPage<Record<string, unknown>>>(`/${entity}?page=${pageNumber}&limit=${API_PAGE_SIZE}`, signal);
        if (!page || !Array.isArray(page.data)) return null;
        if (!page.data.length) return all;
        all.push(...page.data);
        if (page.data.length < API_PAGE_SIZE) return all;
    }
    logApiFailure(`${entity}: pagination did not terminate within ${MAX_API_PAGES} pages`);
    return null;
}

async function loadSnapshot(signal?: AbortSignal): Promise<CatalogSnapshot | null> {
    const [rawCategories, rawBrands, rawProducts] = await Promise.all([
        fetchAllPages("categories", signal),
        fetchAllPages("brands", signal),
        fetchAllPages("products", signal),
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
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), API_SNAPSHOT_TIMEOUT_MS);
    snapshotRefresh = loadSnapshot(controller.signal)
        .then((snapshot) => {
            if (snapshot) {
                activeSnapshot = snapshot;
                snapshotRetryAt = 0;
                console.info(`[catalog] Loaded external catalog snapshot: ${snapshot.rows.length} products, ${snapshot.categories.length} categories, ${snapshot.brands.length} brands`);
            } else {
                snapshotRetryAt = Date.now() + SNAPSHOT_RETRY_MS;
                console.error("[catalog] External catalog snapshot failed or timed out; serving bundled fallback data.");
            }
            return snapshot;
        })
        .catch((error) => {
            snapshotRetryAt = Date.now() + SNAPSHOT_RETRY_MS;
            console.error(`[catalog] External catalog snapshot error; serving bundled fallback data: ${describeError(error)}`);
            return null;
        })
        .finally(() => {
            clearTimeout(timer);
            snapshotRefresh = undefined;
        });
    return snapshotRefresh;
}

async function currentSnapshot(): Promise<CatalogSnapshot> {
    if (activeSnapshot && Date.now() - activeSnapshot.loadedAt < SNAPSHOT_TTL_MS) return activeSnapshot;
    if (apiConfig() && Date.now() >= snapshotRetryAt) {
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

