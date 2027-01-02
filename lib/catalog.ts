import "server-only";
import {
    getCanonicalBrandMap,
    getCanonicalBrands,
    getCanonicalBrandSet,
    getCanonicalCategorySet,
    getCanonicalFilterVersion,
    getCategories,
    getManifest,
    getProduct,
    getSlimChunk,
    rowCategorySlugs,
    type Brand,
    type Category,
    type Product,
    type Slim,
} from "@/lib/data";
import { slugify } from "@/lib/utils";
import {
    normalizeLastmod,
    recordBrandSlugs,
    recordCategorySlugs,
    recordProductSlugs,
    type SitemapSlugEntry,
} from "@/lib/sitemap-cache";

type CatalogQuery = { q?: string; category?: string; brand?: string; categories?: string[]; brands?: string[]; page?: number; pageSize?: number };
type CatalogResult = { items: Slim[]; hasMore: boolean; source: "api" | "fallback" };
type ApiPage<T> = {
    data: T[];
    pagination?: { totalPages?: number; total?: number; limit?: number; page?: number };
    totalPages?: number;
    meta?: { totalPages?: number; total?: number };
};
type CatalogFallback = { rows: Slim[]; categories: Category[]; brands: Brand[]; products: Set<string>; directCategories: Set<string> };
type ListSource = "api" | "fallback";
type ListEntry<T> = { items: T[]; loadedAt: number; source: ListSource };
type ListState<T> = { cache?: ListEntry<T>; refresh?: Promise<ListEntry<T>>; retryAt: number };
type ApiResult<T> = { ok: true; data: T } | { ok: false; notFound?: boolean };

const FALLBACK_PRODUCT_LIMIT = 20_000;
const FALLBACK_BRAND_LIMIT = 100;
const API_PAGE_SIZE = 100;
const MAX_API_PAGES = 1_000; // safety cap for the cached category/brand lists
const SNAPSHOT_TTL_MS = 5 * 60_000;
const SNAPSHOT_RETRY_MS = 60_000;
const PRODUCT_TOTAL_TTL_MS = 60_000;
const API_TIMEOUT_MS = envInt("CATALOG_API_TIMEOUT_MS", 30_000, 1_000, 120_000);
const API_SNAPSHOT_TIMEOUT_MS = envInt("CATALOG_API_SNAPSHOT_TIMEOUT_MS", 60_000, 5_000, 180_000);
const API_REQUEST_INTERVAL_MS = envInt("CATALOG_API_REQUEST_INTERVAL_MS", 0, 0, 5_000);
const API_CONCURRENCY = envInt("CATALOG_API_CONCURRENCY", 10, 1, 16);
const API_MAX_ATTEMPTS = envInt("CATALOG_API_MAX_ATTEMPTS", 3, 1, 5);
const API_RETRY_BASE_MS = envInt("CATALOG_API_RETRY_BASE_MS", 400, 0, 5_000);
let fallbackCache: CatalogFallback | undefined;
let fallbackCacheVersion = "";
let productTotalCache: { total: number; loadedAt: number } | undefined;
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

function isDynamicServerUsage(error: unknown) {
    if (!error || typeof error !== "object") return false;
    const record = error as { digest?: unknown; message?: unknown };
    return record.digest === "DYNAMIC_SERVER_USAGE"
        || (typeof record.message === "string" && record.message.includes("Dynamic server usage"));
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

function retryDelay(attempt: number) {
    return API_RETRY_BASE_MS * attempt + Math.floor(Math.random() * 150);
}

async function requestJson<T>(path: string, signal?: AbortSignal): Promise<ApiResult<T>> {
    const config = apiConfig();
    if (!config) return { ok: false };

    for (let attempt = 1; attempt <= API_MAX_ATTEMPTS; attempt++) {
        if (signal?.aborted) return { ok: false };
        const isLastAttempt = attempt === API_MAX_ATTEMPTS;
        await throttleApiRequest();
        const acquired = await acquireApiSlot(signal);
        if (!acquired) return { ok: false };
        try {
            if (signal?.aborted) return { ok: false };
            const timeout = AbortSignal.timeout(API_TIMEOUT_MS);
            const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
            const response = await fetch(`${config.base}${path}`, {
                headers: { Authorization: `Bearer ${config.token}`, Accept: "application/json" },
                cache: "no-store",
                signal: requestSignal,
            });
            if (!response.ok) {
                if (response.status === 404) return { ok: false, notFound: true };
                const retryable = response.status === 408 || response.status === 429 || response.status >= 500;
                if (retryable && !isLastAttempt) {
                    await wait(retryDelay(attempt));
                    continue;
                }
                logApiFailure(`${path} returned HTTP ${response.status}`);
                return { ok: false };
            }
            return { ok: true, data: (await response.json()) as T };
        } catch (error) {
            // Let Next.js opt the current route into dynamic rendering instead of
            // treating static-prerender fetches as a failed external request.
            if (isDynamicServerUsage(error)) throw error;
            if (signal?.aborted) return { ok: false };
            if (!isLastAttempt) {
                await wait(retryDelay(attempt));
                continue;
            }
            logApiFailure(`${path}: ${describeError(error)}`);
            return { ok: false };
        } finally {
            releaseApiSlot();
        }
    }
    return { ok: false };
}

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T | null> {
    const result = await requestJson<T>(path, signal);
    return result.ok ? result.data : null;
}

function strings(value: unknown): string[] {
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function uniqueStrings(value: unknown): string[] {
    return [...new Set(strings(value).map((item) => item.trim()).filter(Boolean))];
}

function uniqueBySlug<T extends { slug: string }>(values: (T | null)[]): T[] {
    const bySlug = new Map<string, T>();
    for (const value of values) {
        if (value && value.slug && !bySlug.has(value.slug)) bySlug.set(value.slug, value);
    }
    return [...bySlug.values()];
}

function categoryTags(tags: unknown): string[] {
    const canonical = getCanonicalCategorySet();
    return uniqueStrings(tags).filter((tag) => canonical.size === 0 || canonical.has(tag));
}

function rowHasCategory(row: Slim, slug: string): boolean {
    return row.c === slug || (row.tc?.includes(slug) ?? false);
}

function platformPatternFor(category: Category | null | undefined): RegExp | null {
    if (!category || category.kind !== "site") return null;
    const model = category.slug.match(/^(lm(?:s)?\d{3,4}|ft8|rb211)/i)?.[1];
    const platform = model ? model.toLowerCase() : (() => {
        const frame = category.slug.match(/^ge-frame-(\d+[a-z]?)/i)?.[1];
        return frame ? `frame ${frame.toLowerCase()}` : "";
    })();
    if (!platform) return null;
    return new RegExp(`(^|[^a-z0-9])${platform.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`, "i");
}

function categoryMatcher(category: Category, directCategories: Set<string>): (row: Slim) => boolean {
    if (directCategories.has(category.slug)) {
        return (row) => rowHasCategory(row, category.slug);
    }
    const mapped = category.productCategorySlugs.length ? category.productCategorySlugs : [category.slug];
    return (row) => mapped.some((slug) => rowHasCategory(row, slug));
}

function matchedRowsForCategory(rows: Slim[], category: Category, directCategories: Set<string>): Slim[] {
    const matcher = categoryMatcher(category, directCategories);
    const matched = rows.filter(matcher);
    const pattern = platformPatternFor(category);
    if (!pattern) return matched;
    const narrowed = matched.filter((row) => pattern.test(`${row.pn} ${row.t}`));
    return narrowed.length ? narrowed : matched;
}

function fallback(): CatalogFallback {
    const version = getCanonicalFilterVersion();
    if (fallbackCache && fallbackCacheVersion === version) return fallbackCache;

    const manifest = getManifest();
    const topCategories = new Set(
        Object.entries(manifest.categories).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([slug]) => slug),
    );
    const topBrands = new Set(manifest.brands.slice(0, 25).map((brand) => brand.slug));
    const rows: Slim[] = [];
    for (let i = 0; i < manifest.slimChunks; i++) rows.push(...getSlimChunk(i));

    const candidates = rows
        .filter((row) => topCategories.has(row.c) || rowCategorySlugs(row).some((slug) => topCategories.has(slug)) || topBrands.has(row.bs))
        .sort((a, b) => {
            const scoreA = Number(topCategories.has(a.c) || rowCategorySlugs(a).some((slug) => topCategories.has(slug))) + Number(topBrands.has(a.bs));
            const scoreB = Number(topCategories.has(b.c) || rowCategorySlugs(b).some((slug) => topCategories.has(slug))) + Number(topBrands.has(b.bs));
            return scoreB - scoreA || a.s.localeCompare(b.s);
        })
        .slice(0, FALLBACK_PRODUCT_LIMIT);

    const directCategories = new Set<string>();
    for (const row of candidates) for (const slug of rowCategorySlugs(row)) directCategories.add(slug);

    const canonicalBrands = getCanonicalBrandMap();
    const canonicalBrandSlugs = getCanonicalBrandSet();
    const brandCounts = new Map<string, { name: string; count: number }>();
    const brandCategories = new Map<string, Set<string>>();
    for (const row of candidates) {
        if (canonicalBrandSlugs.size && !canonicalBrandSlugs.has(row.bs)) continue;
        const brand = brandCounts.get(row.bs) ?? { name: canonicalBrands.get(row.bs) || row.b, count: 0 };
        brand.count++;
        brandCounts.set(row.bs, brand);
    }

    const categories: Category[] = [];
    const categoryCounts = new Map<string, number>();
    const allCategories = getCategories();
    const categoryOrder = new Map(allCategories.map((category, index) => [category.slug, index]));
    for (const category of allCategories) {
        const matched = matchedRowsForCategory(candidates, category, directCategories);
        if (!matched.length) continue;
        categories.push({ ...category, productCount: matched.length });
        categoryCounts.set(category.slug, matched.length);
        for (const row of matched) {
            if (!brandCounts.has(row.bs)) continue;
            const slugs = brandCategories.get(row.bs) ?? new Set<string>();
            slugs.add(category.slug);
            brandCategories.set(row.bs, slugs);
        }
    }
    categories.sort((a, b) =>
        (categoryCounts.get(b.slug) ?? 0) - (categoryCounts.get(a.slug) ?? 0)
        || (categoryOrder.get(a.slug) ?? 0) - (categoryOrder.get(b.slug) ?? 0)
        || a.name.localeCompare(b.name),
    );

    const brands: Brand[] = [...brandCounts]
        .map(([slug, brand]) => ({ slug, name: brand.name, productCount: brand.count, categories: [...(brandCategories.get(slug) ?? [])] }))
        .sort((a, b) => b.productCount - a.productCount || a.name.localeCompare(b.name))
        .slice(0, FALLBACK_BRAND_LIMIT);

    fallbackCache = { rows: candidates, categories, brands, products: new Set(candidates.map((row) => row.s)), directCategories };
    fallbackCacheVersion = version;
    return fallbackCache;
}

export function getCatalogFallbackSnapshot(): CatalogFallback {
    return fallback();
}

function toSlim(value: Record<string, unknown>): Slim {
    const manufacturer = typeof value.manufacturer === "string" ? value.manufacturer : "Various";
    const partNumber = typeof value.partNumber === "string" ? value.partNumber : "";
    const title = typeof value.displayTitle === "string" && value.displayTitle
        ? value.displayTitle
        : typeof value.shortDescription === "string" ? value.shortDescription : partNumber;
    const apiCategories = Array.isArray(value.categories)
        ? value.categories.map((item) => (
            typeof item === "string" ? item : item && typeof item === "object" && "slug" in item ? String(item.slug ?? "") : ""
        ))
        : [];
    return {
        s: String(value.slug ?? "").trim(),
        pn: partNumber.trim(),
        t: title,
        c: String(value.categorySlug ?? value.category ?? "").trim(),
        tc: categoryTags([...strings(value.tags), ...apiCategories]),
        b: manufacturer,
        bs: String(value.brandSlug ?? slugify(manufacturer)).trim(),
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
    const slug = String(value.slug ?? "").trim();
    if (!slug) return null;
    const productCategorySlugs = uniqueStrings(value.productCategorySlugs ?? value.categorySlugs);
    const rawCount = value.productCount ?? value.partCount;
    const productCount = typeof rawCount === "number" && Number.isFinite(rawCount)
        ? rawCount
        : typeof rawCount === "string" && rawCount.trim() && Number.isFinite(Number(rawCount)) ? Number(rawCount) : undefined;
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
        productCategorySlugs: productCategorySlugs.length ? productCategorySlugs : [slug],
        productCount,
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

function unwrapData(value: unknown): Record<string, unknown> | null {
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    const record = value as Record<string, unknown>;
    if (record.data && typeof record.data === "object" && !Array.isArray(record.data)) {
        return record.data as Record<string, unknown>;
    }
    return record;
}

async function fetchAllPages(entity: "categories" | "brands", signal?: AbortSignal): Promise<Record<string, unknown>[] | null> {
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

function createListLoader<T extends { slug: string }>(
    entity: "categories" | "brands",
    mapValue: (value: Record<string, unknown>) => T | null,
    getFallbackItems: () => T[],
) {
    const state: ListState<T> = { retryAt: 0 };
    const fallbackEntry = (): ListEntry<T> => ({ items: getFallbackItems(), loadedAt: 0, source: "fallback" });

    async function loadFromApi(signal: AbortSignal): Promise<ListEntry<T> | null> {
        const raw = await fetchAllPages(entity, signal);
        if (!raw) return null;
        const items = uniqueBySlug(raw.map(mapValue));
        if (!items.length) return null;
        return { items, loadedAt: Date.now(), source: "api" };
    }

    function refresh(): Promise<ListEntry<T>> {
        if (state.refresh) return state.refresh;
        const pending = (async () => {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), API_SNAPSHOT_TIMEOUT_MS);
            try {
                const entry = await loadFromApi(controller.signal);
                if (entry) {
                    state.cache = entry;
                    state.retryAt = 0;
                    console.info(`[catalog] Loaded external ${entity}: ${entry.items.length} records`);
                    return entry;
                }
            } catch (error) {
                if (isDynamicServerUsage(error)) throw error;
                console.error(`[catalog] External ${entity} fetch error: ${describeError(error)}`);
            } finally {
                clearTimeout(timer);
            }
            state.retryAt = Date.now() + SNAPSHOT_RETRY_MS;
            const entry = state.cache ?? fallbackEntry();
            if (entry.source === "fallback") {
                console.error(`[catalog] External ${entity} unavailable; serving bundled fallback data.`);
            }
            return entry;
        })();
        state.refresh = pending;
        const clear = () => {
            if (state.refresh === pending) state.refresh = undefined;
        };
        void pending.then(clear, clear);
        return pending;
    }

    async function get(): Promise<ListEntry<T>> {
        if (!apiConfig()) return fallbackEntry();
        if (state.cache && Date.now() - state.cache.loadedAt < SNAPSHOT_TTL_MS) return state.cache;
        if (Date.now() < state.retryAt) return state.cache ?? fallbackEntry();
        if (state.cache) {
            // Keep serving the last complete list while refreshing in the background.
            void refresh();
            return state.cache;
        }
        return refresh();
    }

    return { get };
}

const categoryList = createListLoader<Category>("categories", toCategory, () => fallback().categories);

export async function getCatalogCategories(): Promise<Category[]> {
    const entry = await categoryList.get();
    if (entry.source === "fallback") return entry.items;
    const canonical = getCanonicalCategorySet();
    const localCategories = getCategories();
    const localBySlug = new Map(localCategories.map((category) => [category.slug, category]));
    const apiBySlug = new Map(entry.items.map((category) => [category.slug, category]));
    const slugs = canonical.size ? [...canonical] : [...apiBySlug.keys()];
    const directCount = (slug: string) => apiBySlug.get(slug)?.productCount ?? 0;
    const effectiveCount = (slug: string) => {
        const own = directCount(slug);
        if (own > 0) return own;
        const local = localBySlug.get(slug);
        const apiCategory = apiBySlug.get(slug);
        const mapped = local?.productCategorySlugs.length
            ? local.productCategorySlugs
            : (apiCategory?.productCategorySlugs ?? []).filter((item) => item !== slug);
        return mapped.reduce((total, mappedSlug) => total + (mappedSlug === slug ? 0 : directCount(mappedSlug)), 0);
    };
    const items = slugs
        .map((slug) => {
            const apiCategory = apiBySlug.get(slug);
            const local = localBySlug.get(slug);
            const base: Category = apiCategory ?? local ?? {
                slug, name: slug, description: `${slug} spare parts and components available by written quotation.`,
                group: "Component categories", kind: "product", icon: "settings", features: [], industryIds: [], productCategorySlugs: [slug],
            };
            return {
                ...base,
                name: local?.name || base.name,
                description: local?.description || base.description,
                group: local?.group || base.group,
                icon: local?.icon || base.icon,
                image: local?.image ?? base.image,
                features: local?.features.length ? local.features : base.features,
                productCategorySlugs: local?.productCategorySlugs.length ? local.productCategorySlugs : base.productCategorySlugs,
                productCount: effectiveCount(slug),
            };
        })
        .sort((a, b) => (b.productCount ?? 0) - (a.productCount ?? 0) || a.name.localeCompare(b.name));
    const resolved = items.length ? items : fallback().categories;
    recordCategorySlugs(resolved);
    return resolved;
}

export async function getCatalogCategory(slug: string): Promise<Category | null> {
    return (await getCatalogCategories()).find((category) => category.slug === slug) ?? null;
}

export async function getCatalogBrands(): Promise<Brand[]> {
    const canonical = getCanonicalBrands();
    const resolved = canonical.length
        ? canonical.map((brand) => ({ slug: brand.slug, name: brand.name, productCount: 0, categories: [] }))
        : fallback().brands;
    recordBrandSlugs(resolved);
    return resolved;
}

export async function getCatalogBrand(slug: string): Promise<Brand | null> {
    return (await getCatalogBrands()).find((brand) => brand.slug === slug) ?? null;
}

function selectValues(single: string | undefined, many: string[] | undefined): string[] {
    return [...new Set(
        [...(many ?? []), ...(single ? [single] : [])]
            .flatMap((value) => value.split(","))
            .map((value) => value.trim())
            .filter(Boolean),
    )];
}

function queryFallbackProducts({ q = "", category, brand, categories, brands, page = 1, pageSize = 24 }: CatalogQuery): CatalogResult {
    const local = fallback();
    const categorySlugs = selectValues(category, categories);
    const brandSlugs = selectValues(brand, brands);
    const tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
    let categoryRows = local.rows;
    if (categorySlugs.length) {
        const matched = new Map<string, Slim>();
        for (const slug of categorySlugs) {
            const categoryData = local.categories.find((item) => item.slug === slug);
            const rows = categoryData
                ? matchedRowsForCategory(local.rows, categoryData, local.directCategories)
                : local.rows.filter((row) => rowHasCategory(row, slug));
            for (const row of rows) matched.set(row.s, row);
        }
        categoryRows = [...matched.values()];
    }
    const matches = categoryRows.filter((row) => {
        if (brandSlugs.length && !brandSlugs.includes(row.bs)) return false;
        const haystack = `${row.pn} ${row.t} ${row.b} ${row.ty}`.toLowerCase();
        return tokens.every((token) => haystack.includes(token));
    });
    const start = (page - 1) * pageSize;
    return {
        items: matches.slice(start, start + pageSize),
        hasMore: start + pageSize < matches.length,
        source: "fallback",
    };
}

function productQueryPath(query: { page: number; limit: number; q?: string; category?: string; brand?: string }) {
    const search = new URLSearchParams({ page: String(query.page), limit: String(query.limit) });
    if (query.q) search.set("q", query.q);
    if (query.category) search.set("category", query.category);
    if (query.brand) search.set("brand", query.brand);
    return `/products?${search.toString()}`;
}

async function resolveApiCategorySlug(slug: string): Promise<string> {
    const entry = await categoryList.get();
    const directCount = new Map(entry.items.map((category) => [category.slug, category.productCount ?? 0]));
    if ((directCount.get(slug) ?? 0) > 0) return slug;
    const local = getCategories().find((category) => category.slug === slug);
    const apiCategory = entry.items.find((category) => category.slug === slug);
    const mapped = local?.productCategorySlugs.length
        ? local.productCategorySlugs
        : (apiCategory?.productCategorySlugs ?? []).filter((item) => item !== slug);
    return mapped.find((item) => item !== slug && (directCount.get(item) ?? 0) > 0)
        ?? mapped.find((item) => item !== slug)
        ?? slug;
}

function apiPageHasMore(result: ApiPage<Record<string, unknown>>, page: number, limit: number): boolean {
    const total = Number(result.pagination?.total ?? result.meta?.total);
    const totalPages = readTotalPages(result);
    return Number.isInteger(total)
        ? page * limit < total
        : totalPages !== null ? page < totalPages : result.data.length === limit;
}

export async function getCatalogProducts({ q = "", category, brand, categories, brands, page = 1, pageSize = 24 }: CatalogQuery = {}): Promise<CatalogResult> {
    const safePage = Math.max(1, Math.floor(page));
    const safeLimit = Math.min(100, Math.max(1, Math.floor(pageSize)));
    const search = q.trim();
    const categorySlugs = selectValues(category, categories);
    const brandSlugs = selectValues(brand, brands);

    if (apiConfig()) {
        const resolvedCategories = categorySlugs.length
            ? [...new Set(await Promise.all(categorySlugs.map(resolveApiCategorySlug)))]
            : [];
        const categoryOptions: (string | undefined)[] = resolvedCategories.length ? resolvedCategories : [undefined];
        const brandOptions: (string | undefined)[] = brandSlugs.length ? brandSlugs : [undefined];

        if (categoryOptions.length === 1 && brandOptions.length === 1) {
            const result = await getJson<ApiPage<Record<string, unknown>>>(productQueryPath({
                page: safePage,
                limit: safeLimit,
                q: search || undefined,
                category: categoryOptions[0],
                brand: brandOptions[0],
            }));
            if (result && Array.isArray(result.data)) {
                recordProductSlugs(result.data.map((raw) => ({
                    id: typeof raw.id === "string" || typeof raw.id === "number" ? String(raw.id) : undefined,
                    slug: typeof raw.slug === "string" ? raw.slug : undefined,
                    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : undefined,
                })));
                const items = result.data.map(toSlim).filter((row) => row.s && row.pn);
                return { items, hasMore: apiPageHasMore(result, safePage, safeLimit), source: "api" };
            }
        } else {
            const combinations = categoryOptions.flatMap((cat) => brandOptions.map((brandSlug) => ({ category: cat, brand: brandSlug })));
            const pages = await Promise.all(combinations.map((combination) => getJson<ApiPage<Record<string, unknown>>>(productQueryPath({
                page: safePage,
                limit: safeLimit,
                q: search || undefined,
                category: combination.category,
                brand: combination.brand,
            }))));
            const valid = pages.filter((pageResult): pageResult is ApiPage<Record<string, unknown>> =>
                Boolean(pageResult) && Array.isArray(pageResult!.data),
            );
            if (valid.length) {
                const seen = new Set<string>();
                const items: Slim[] = [];
                const slugBatch: { id?: string; slug?: string; updatedAt?: string }[] = [];
                let hasMore = false;
                for (const result of valid) {
                    if (apiPageHasMore(result, safePage, safeLimit)) hasMore = true;
                    for (const raw of result.data) {
                        slugBatch.push({
                            id: typeof raw.id === "string" || typeof raw.id === "number" ? String(raw.id) : undefined,
                            slug: typeof raw.slug === "string" ? raw.slug : undefined,
                            updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : undefined,
                        });
                        const row = toSlim(raw);
                        if (row.s && row.pn && !seen.has(row.s)) {
                            seen.add(row.s);
                            items.push(row);
                        }
                    }
                }
                recordProductSlugs(slugBatch);
                return { items: items.slice(0, safeLimit), hasMore, source: "api" };
            }
        }
    }
    const localResult = queryFallbackProducts({ q: search, category, brand, categories, brands, page: safePage, pageSize: safeLimit });
    recordProductSlugs(localResult.items.map((row) => ({ id: row.s, slug: row.s, updatedAt: row.u })));
    return localResult;
}

export async function getCatalogProduct(slug: string): Promise<Product | null> {
    if (apiConfig()) {
        const result = await requestJson<unknown>(`/products/${encodeURIComponent(slug)}`);
        if (result.ok) {
            const raw = unwrapData(result.data);
            const product = raw ? toProduct(raw) : null;
            if (product) recordProductSlugs([{ id: product.id, slug: product.slug, updatedAt: product.updatedAt }]);
            return product;
        }
        if (result.notFound) return null;
    }
    if (!fallback().products.has(slug)) return null;
    const product = getProduct(slug);
    if (product) recordProductSlugs([{ id: product.id, slug: product.slug, updatedAt: product.updatedAt }]);
    return product;
}

export async function getCatalogProductByPartNumber(partNumber: string): Promise<Slim | null> {
    const result = await getCatalogProducts({ q: partNumber, pageSize: 100 });
    const normalized = partNumber.toLowerCase().replace(/[^a-z0-9]/g, "");
    return result.items.find((row) => row.pn.toLowerCase().replace(/[^a-z0-9]/g, "") === normalized) ?? null;
}

export async function getCatalogProductTotal(): Promise<number> {
    if (!apiConfig()) return fallback().rows.length;
    if (productTotalCache && Date.now() - productTotalCache.loadedAt < PRODUCT_TOTAL_TTL_MS) return productTotalCache.total;
    const result = await getJson<ApiPage<Record<string, unknown>>>("/products?page=1&limit=1");
    if (result && Array.isArray(result.data)) {
        const total = Number(result.pagination?.total ?? result.meta?.total);
        if (Number.isInteger(total) && total >= 0) {
            productTotalCache = { total, loadedAt: Date.now() };
            return total;
        }
    }
    return fallback().rows.length;
}

/** Fetch a slice of minimal { id, slug, lastmod } entries for sitemap generation with resilient batching. */
export async function getCatalogProductSitemapRows(offset: number, limit: number): Promise<SitemapSlugEntry[]> {
    const start = Math.max(0, Math.floor(offset));
    const count = Math.max(0, Math.floor(limit));
    if (!count) return [];

    const fromFallback = () => {
        const slice = fallback().rows.slice(start, start + count);
        const entries = slice.map((r) => ({ id: r.s, slug: r.s, lastmod: normalizeLastmod(r.u) }));
        recordProductSlugs(entries.map((e) => ({ id: e.id, slug: e.slug, updatedAt: e.lastmod })));
        return entries;
    };

    if (!apiConfig()) return fromFallback();

    const firstPage = Math.floor(start / API_PAGE_SIZE) + 1;
    const skip = start % API_PAGE_SIZE;
    const pagesNeeded = Math.ceil((skip + count) / API_PAGE_SIZE);
    const pageNumbers = Array.from({ length: pagesNeeded }, (_, index) => firstPage + index);
    const settled = await Promise.allSettled(pageNumbers.map((pageNumber) =>
        getJson<ApiPage<Record<string, unknown>>>(`/products?page=${pageNumber}&limit=${API_PAGE_SIZE}`),
    ));

    let succeeded = 0;
    const rawItems: SitemapSlugEntry[] = [];
    for (const outcome of settled) {
        if (outcome.status !== "fulfilled" || !outcome.value || !Array.isArray(outcome.value.data)) continue;
        succeeded++;
        for (const raw of outcome.value.data) {
            const slug = String(raw.slug ?? "").trim();
            if (!slug) continue;
            const id = raw.id !== undefined && raw.id !== null && String(raw.id).trim() ? String(raw.id).trim() : slug;
            rawItems.push({ id, slug, lastmod: normalizeLastmod(typeof raw.updatedAt === "string" ? raw.updatedAt : undefined) });
        }
    }

    if (succeeded === 0) return fromFallback();

    const seen = new Set<string>();
    const deduped: SitemapSlugEntry[] = [];
    for (const entry of rawItems.slice(skip, skip + count)) {
        if (seen.has(entry.slug)) continue;
        seen.add(entry.slug);
        deduped.push(entry);
    }
    recordProductSlugs(deduped.map((e) => ({ id: e.id, slug: e.slug, updatedAt: e.lastmod })));
    return deduped;
}

/** Fetch a slice of slim product rows without materialising the whole external catalog. */
export async function getCatalogProductRows(offset: number, limit: number): Promise<Slim[]> {
    const start = Math.max(0, Math.floor(offset));
    const count = Math.max(0, Math.floor(limit));
    if (!count) return [];
    if (!apiConfig()) {
        const rows = fallback().rows.slice(start, start + count);
        recordProductSlugs(rows.map((r) => ({ id: r.s, slug: r.s, updatedAt: r.u })));
        return rows;
    }

    const firstPage = Math.floor(start / API_PAGE_SIZE) + 1;
    const skip = start % API_PAGE_SIZE;
    const pagesNeeded = Math.ceil((skip + count) / API_PAGE_SIZE);
    const pageNumbers = Array.from({ length: pagesNeeded }, (_, index) => firstPage + index);
    const pages = await Promise.all(pageNumbers.map((pageNumber) =>
        getJson<ApiPage<Record<string, unknown>>>(`/products?page=${pageNumber}&limit=${API_PAGE_SIZE}`),
    ));
    if (pages.some((page) => !page || !Array.isArray(page.data))) return fallback().rows.slice(start, start + count);

    const rows: Slim[] = [];
    const slugBatch: { id?: string; slug?: string; updatedAt?: string }[] = [];
    for (const page of pages) {
        for (const raw of page!.data) {
            slugBatch.push({
                id: typeof raw.id === "string" || typeof raw.id === "number" ? String(raw.id) : undefined,
                slug: typeof raw.slug === "string" ? raw.slug : undefined,
                updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : undefined,
            });
            rows.push(toSlim(raw));
        }
    }
    recordProductSlugs(slugBatch);
    return rows.slice(skip, skip + count);
}
