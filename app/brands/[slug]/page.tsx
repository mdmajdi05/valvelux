import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Layers, Package, Search } from "lucide-react";
import { buildMetadata, itemListLd, webPageLd } from "@/lib/seo";
import { brandFaqs } from "@/lib/faqs";
import { getCatalogBrand, getCatalogBrands, getCatalogCategories, getCatalogProducts } from "@/lib/catalog";
import { CtaBand, Faqs, JsonLd, PageHeader } from "@/components/ui";
import ProductBrowser from "@/components/ProductBrowser";
import QuoteButton from "@/components/QuoteButton";
import { metaDesc, metaTitle } from "@/lib/utils";

export const dynamic = "force-dynamic";
type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P) {
  const b = await getCatalogBrand((await params).slug);
  if (!b) return { title: "Brand not found", robots: { index: false } };
  return buildMetadata({ title: metaTitle(`${b.name} Spare Parts & Components`), description: metaDesc(`Browse ${b.name} spare parts and component listings, and request a written quotation with the part number, equipment model and quantity you need.`), path: `/brands/${b.slug}` });
}

export default async function BrandPage({ params }: P) {
  const b = await getCatalogBrand((await params).slug);
  if (!b) notFound();
  const path = `/brands/${b.slug}`;
  const [initial, categories, brands] = await Promise.all([
    getCatalogProducts({ brand: b.slug }), getCatalogCategories(), getCatalogBrands(),
  ]);
  const brandCats = categories.filter((c) => b.categories.includes(c.slug));
  const cats = brandCats.length ? brandCats : categories;
  const pageCategorySlugs = new Set(initial.items.flatMap((row) => [row.c, ...(row.tc ?? [])]).filter(Boolean));
  const relatedCategories = brandCats.length > 0
    ? brandCats
    : categories.filter((category) => pageCategorySlugs.has(category.slug));
  const featuredCategories = relatedCategories.slice(0, 4);
  const featuredCategoryNames = featuredCategories.slice(0, 3).map((category) => category.name);
  const categorySummary = featuredCategoryNames.length > 1
    ? `${featuredCategoryNames.slice(0, -1).join(", ")} and ${featuredCategoryNames[featuredCategoryNames.length - 1]}`
    : featuredCategoryNames[0];
  const featuredParts = initial.items.slice(0, 4);
  return (
    <>
      <JsonLd data={[webPageLd(b.name, path, `${b.name} spare parts`, "CollectionPage"), itemListLd(`${b.name} listings`, initial.items.map((i) => ({ name: `${i.pn} ${i.t}`, path: `/products/${i.s}` })))]} />
      <PageHeader title={`${b.name} spare parts`} intro={`Part listings and categories related to ${b.name} equipment.`} crumbs={[{ name: "Brands", path: "/brands" }, { name: b.name, path }]}><QuoteButton ctx={{ manufacturer: b.name }} /></PageHeader>
      <div className="container-x border-b border-line py-8">
        <div className="grid gap-4 md:grid-cols-3">
          <Link href="#bl" className="plate group block p-5 transition duration-200 hover:-translate-y-0.5 hover:border-blue/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue">
            <span className="flex items-center justify-between gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-amber/15 text-amber-600 transition group-hover:scale-105"><Search size={18} aria-hidden /></span>
              <ArrowRight size={16} className="text-ink-soft transition group-hover:translate-x-0.5 group-hover:text-blue" aria-hidden />
            </span>
            <span className="mt-4 block text-sm font-bold text-ink">{b.name} parts overview</span>
            <span className="mt-2 block text-sm leading-6 text-ink-soft">
              {relatedCategories.length > 0
                ? `${b.name} listings in this catalogue cover ${categorySummary}${relatedCategories.length > featuredCategories.length ? " and other related categories" : ""}. Browse below for ${b.name} part numbers, descriptions and equipment applications.`
                : `Browse the ${b.name} catalogue below for part numbers, descriptions and equipment applications. Use the search and filters to narrow the listings.`}
            </span>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-blue">View {b.name} listings <ArrowRight size={14} aria-hidden /></span>
          </Link>

          <div className="plate group flex h-full flex-col p-5 transition duration-200 hover:-translate-y-0.5 hover:border-blue/40 hover:shadow-md">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-amber/15 text-amber-600 transition group-hover:scale-105"><Layers size={18} aria-hidden /></span>
            <h2 className="mt-4 text-sm font-bold text-ink">{b.name} categories</h2>
            <p className="mt-2 text-sm leading-6 text-ink-soft">
              {relatedCategories.length > 0
                ? `The current ${b.name} listings include parts from ${relatedCategories.length} related ${relatedCategories.length === 1 ? "category" : "categories"}. Open one to see matching ${b.name} parts and equipment applications.`
                : `Browse all categories to find parts that relate to ${b.name} equipment.`}
            </p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {featuredCategories.length > 0
                ? featuredCategories.map((category) => (
                  <li key={category.slug}>
                    <Link href={`/categories/${category.slug}`} className="inline-flex rounded-full border border-line bg-mist px-3 py-1 text-xs font-semibold text-ink transition hover:border-blue hover:text-blue">
                      {category.name}
                    </Link>
                  </li>
                ))
                : (
                  <li>
                    <Link href="/categories" className="inline-flex rounded-full border border-line bg-mist px-3 py-1 text-xs font-semibold text-ink transition hover:border-blue hover:text-blue">
                      All categories
                    </Link>
                  </li>
                )}
            </ul>
          </div>

          <div className="plate group flex h-full flex-col p-5 transition duration-200 hover:-translate-y-0.5 hover:border-blue/40 hover:shadow-md">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-amber/15 text-amber-600 transition group-hover:scale-105"><Package size={18} aria-hidden /></span>
            <h2 className="mt-4 text-sm font-bold text-ink">Sample {b.name} part numbers</h2>
            <p className="mt-2 text-sm leading-6 text-ink-soft">
              {featuredParts.length > 0
                ? `A sample of ${b.name} references from the current catalogue. Select a part number to view its listing details and equipment information.`
                : `No sample ${b.name} part numbers are available on this page. Use the listings below to search the catalogue.`}
            </p>
            {featuredParts.length > 0 && (
              <ul className="mt-3 space-y-1.5">
                {featuredParts.map((part) => (
                  <li key={part.s}>
                    <Link href={`/products/${part.s}`} className="mono block truncate text-xs font-semibold text-blue hover:underline">{part.pn}</Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
      <section className="bg-mist py-12" aria-labelledby="bl"><div className="container-x"><h2 id="bl" className="mb-6 text-2xl font-bold">{b.name} part listings</h2>
        <ProductBrowser
          key={b.slug}
          categories={cats.map((c) => ({ slug: c.slug, name: c.name }))}
          brands={brands.map((brand) => ({ slug: brand.slug, name: brand.name }))}
          initial={initial}
          initialState={{ q: "", categories: [], brands: [b.slug], page: 1 }}
        /></div></section>
      <CtaBand />
      <Faqs faqs={brandFaqs(b.name)} />
    </>
  );
}
