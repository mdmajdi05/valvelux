import Link from "next/link";
import type { Metadata } from "next";
import { SITE } from "@/lib/site";
import { getCatalogBrands, getCatalogCategories, getCatalogProducts } from "@/lib/catalog";
import ProductBrowser from "@/components/ProductBrowser";

export const metadata: Metadata = { title: { absolute: `Page not found | ${SITE.name}` }, robots: { index: false, follow: false } };

export default async function NotFound() {
  const [initial, categories, brands] = await Promise.all([
    getCatalogProducts({ pageSize: 24 }), getCatalogCategories(), getCatalogBrands(),
  ]);
  return (
    <>
      <section className="border-b border-line bg-mist">
        <div className="container-x flex flex-col gap-4 py-8 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="mono text-sm font-bold text-teal">404</p>
            <h1 className="text-2xl font-bold md:text-3xl">Page not found</h1>
            <p className="mt-1 max-w-xl text-sm leading-6 text-ink-soft">That address does not exist or the listing has moved. Search the catalogue below, or send us the part number and we will find it.</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Link className="btn btn-primary" href="/request-a-quote">Request a quote</Link>
            <Link className="btn btn-ghost" href="/">Home</Link>
            <Link className="btn btn-ghost" href="/sitemap-html">Sitemap</Link>
          </div>
        </div>
      </section>
      <section aria-labelledby="nf-browse" className="container-x py-10">
        <h2 id="nf-browse" className="mb-5 text-xl font-bold">Browse products</h2>
        <ProductBrowser
          categories={categories.map((c) => ({ slug: c.slug, name: c.name }))}
          brands={brands.map((b) => ({ slug: b.slug, name: b.name }))}
          initial={initial}
          initialState={{ q: "", categories: [], brands: [], page: 1 }}
        />
      </section>
    </>
  );
}