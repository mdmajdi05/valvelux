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

## Sitemaps

`/sitemap.xml` is an index → `/sitemaps/pages.xml` + `/sitemaps/products-N.xml` (SITEMAP_CHUNK_SIZE per file, max 50,000).

## SEO team page

`/seo-details` is behind `proxy.ts` (HTTP Basic, SEO_USER / SEO_PASSWORD) and audits live pages.

## Before launch

Set NEXT*PUBLIC_SITE_URL, SEO_USER/SEO_PASSWORD, SMTP*\*; add verified certifications to /about and /quality-compliance; add category photos to public/images/categories.
