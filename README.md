# Valvelux – B2B aviation & turbine spare parts (quotation only)

Next.js 16 · TypeScript · Tailwind 4 · Redux Toolkit · TanStack Query

## Run

```bash
npm install
# put your files in data/raw/: products.json, categories.json, site-categories.json, blog.json
npm run dev          # shards data, then next dev
npm run build && node .next/standalone/server.js   # (copy public/ and .next/static as the Dockerfile does)
docker build -t Valvelux . && docker run -p 3000:3000 Valvelux
```

`npm run seed:demo` + `node scripts/shard-data.mjs --input data/raw/products.demo.json` creates 12k synthetic parts for load tests (never ship them).

## Data sharding (scripts/shard-data.mjs)

`data/raw/products.json` → `data/generated/products/shard-XX.json` (64 hash shards, one file read per product page),
`data/generated/slim/chunk-XXX.json` (list/search/sitemap rows) and `manifest.json`. Unit prices and stock quantities are dropped on purpose.
Product pages are ISR (rendered on first request, cached 24h) so 50k+ URLs do not slow the build.

## External catalog API

Set `CATALOG_API_URL` to the catalog origin (or directly to its `/api/v1` path) and set `CATALOG_API_TOKEN` in the server environment. The token is sent only in server-side `Authorization: Bearer` headers. Server Components query products on demand from the external API (search, category, brand and pagination, up to 100 records per request) instead of downloading the whole catalog, which may contain hundreds of thousands of products. The complete site-category and brand lists are cached for up to five minutes. If the API is unconfigured or a request fails, the app serves the bundled fallback; if a later list refresh fails, the last complete category/brand list remains available. The fallback keeps at most 20,000 products selected from the most-populated product categories and brands, and includes the site categories and brands represented by those products.

### Deploying on Vercel

1. Add `CATALOG_API_URL` and `CATALOG_API_TOKEN` in **Vercel → Project Settings → Environment Variables** for Production (and Preview if needed), then redeploy. A local `.env` is gitignored and is not uploaded to Vercel.
2. Do not prefix the token with `NEXT_PUBLIC_`; it must remain server-only.
3. The category/brand list loader fetches up to 100 records per page with bounded concurrency (default 10 requests, configurable with `CATALOG_API_CONCURRENCY`) and a 45s overall budget (`CATALOG_API_SNAPSHOT_TIMEOUT_MS`). Product listings and product pages are queried on demand, and sitemap slices are fetched page by page. Catalog routes have `maxDuration = 60`. Once a complete list is loaded, later refreshes run in the background while the last list keeps serving. If the API still cannot complete within that budget, the page renders with the bundled fallback instead of timing out.
4. `outputFileTracingIncludes` bundles `data/generated/**/*` into the serverless functions so the fallback is available on Vercel.
5. Check Vercel Function logs for `[catalog]` messages: they report missing env vars, HTTP/network failures, list timeouts and successful category/brand counts (without exposing the token).

## Sitemaps

`/sitemap.xml` is an index → `/sitemaps/pages.xml` + `/sitemaps/products-N.xml` (SITEMAP_CHUNK_SIZE per file, max 50,000).

## SEO team page

`/seo-details` is behind `proxy.ts` (HTTP Basic, SEO_USER / SEO_PASSWORD) and audits live pages.

## Before launch

Set NEXT*PUBLIC_SITE_URL, SEO_USER/SEO_PASSWORD, SMTP*\*; add verified certifications to /about and /quality-compliance; add category photos to public/images/categories.
