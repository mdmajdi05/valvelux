import { notFound } from "next/navigation";
import Link from "next/link";
import { buildMetadata, itemListLd, webPageLd } from "@/lib/seo";
import { categoryFaqs } from "@/lib/faqs";
import { getIndustries } from "@/lib/data";
import { getCatalogBrands, getCatalogCategories, getCatalogCategory, getCatalogProducts } from "@/lib/catalog";
import { CategoryArt, CtaBand, Faqs, Icon, JsonLd, PageHeader, ProductCard } from "@/components/ui";
import ProductBrowser from "@/components/ProductBrowser";
import QuoteButton from "@/components/QuoteButton";
import { metaDesc, metaTitle } from "@/lib/utils";

export const dynamic = "force-dynamic";
type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P) {
  const c = await getCatalogCategory((await params).slug);
  if (!c) return { title: "Category not found", robots: { index: false } };
  return buildMetadata({ title: metaTitle(`${c.name} Spare Parts`), description: metaDesc(`${c.name}: ${c.description}`, " Request a quote with the part number for availability and lead time."), path: `/categories/${c.slug}` });
}

export default async function CategoryPage({ params }: P) {
  const c = await getCatalogCategory((await params).slug);
  if (!c) notFound();
  const path = `/categories/${c.slug}`;
  const [initial, brands, categories] = await Promise.all([
    getCatalogProducts({ category: c.slug }), getCatalogBrands(), getCatalogCategories(),
  ]);
  const industries = getIndustries().filter((i) => c.industryIds.includes(i.id));
  const categoryBrands = brands.filter((b) => b.categories.includes(c.slug));
  const availableBrands = categoryBrands.length ? categoryBrands : brands;
  const brand = categoryBrands[0];
  const others = categories.filter((x) => x.slug !== c.slug && x.group === c.group).slice(0, 4);
  const relatedSources = (others.length ? others : categories.filter((x) => x.slug !== c.slug)).slice(0, 3);
  const relatedResults = await Promise.all(relatedSources.map((x) => getCatalogProducts({ category: x.slug, pageSize: 4 })));
  const seenRelated = new Set(initial.items.map((item) => item.s));
  const relatedParts: typeof initial.items = [];
  for (const result of relatedResults) {
    for (const part of result.items) {
      if (seenRelated.has(part.s)) continue;
      seenRelated.add(part.s);
      relatedParts.push(part);
      if (relatedParts.length >= 4) break;
    }
    if (relatedParts.length >= 4) break;
  }
  return (
    <>
      <JsonLd data={[webPageLd(c.name, path, c.description, "CollectionPage"), itemListLd(`${c.name} listings`, initial.items.map((i) => ({ name: `${i.pn} ${i.t}`, path: `/products/${i.s}` })))]} />
      <PageHeader title={`${c.name} spare parts`} intro={c.description} crumbs={[{ name: "Categories", path: "/categories" }, { name: c.name, path }]}><QuoteButton ctx={{ product: c.name, category: c.name }} /></PageHeader>

      <section className="bg-mist py-12" aria-labelledby="lst">
        <div className="container-x">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="lst" className="text-2xl font-bold">Part listings in {c.name}</h2>
              <p className="mt-1 text-sm text-ink-soft">Search by part number or filter by brand. Availability, condition and lead time are confirmed by quotation.</p>
            </div>
            <Link href="/categories" className="btn btn-ghost">All categories</Link>
          </div>
          <ProductBrowser
            key={c.slug}
            categories={categories.map((cat) => ({ slug: cat.slug, name: cat.name }))}
            brands={availableBrands.map((b) => ({ slug: b.slug, name: b.name }))}
            initial={initial}
            initialState={{ q: "", categories: [c.slug], brands: [], page: 1 }}
          />
        </div>
      </section>

      <section className="container-x py-12" aria-labelledby="about-cat">
        <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
          <div className="prose-aero">
            <h2 id="about-cat" className="mt-0!">About {c.name}</h2>
            <p>{c.description}</p>
            <p>Parts in this group are normally identified by part number and the equipment they fit. Before a quote can be issued we need the part number as printed, the model or platform, the quantity and the condition you will accept. Where the part depends on configuration, a stage, drawing reference or serial number avoids a round of clarifying emails.</p>
            {c.features.length > 0 && (<><h3>Typical items</h3><ul>{c.features.map((f) => <li key={f}>{f}</li>)}</ul></>)}
            {industries.length > 0 && (<><h3>Where these parts are used</h3><p>{industries.map((i, k) => (<span key={i.slug}>{k > 0 && ", "}<Link className="text-blue underline" href={`/industries/${i.slug}`}>{i.name}</Link></span>))} operators and maintenance teams request parts from this group.</p></>)}
            {brand && <p>Manufacturer: <Link className="text-blue underline" href={`/brands/${brand.slug}`}>{brand.name}</Link>. Listed as the equipment brand, not as a statement of authorised distribution.</p>}
          </div>
          <div className="space-y-4">
            <div className="aspect-16/10 overflow-hidden"><CategoryArt slug={c.slug} name={c.name} icon={c.icon} /></div>
            <div className="plate p-4 text-sm">
              <p className="flex items-center gap-2 font-semibold"><Icon name={c.icon} className="text-blue" size={18} />{c.group}</p>
              <p className="mt-2 leading-6 text-ink-soft">Not seeing the exact number? Send it anyway. Unlisted parts can still be sourced.</p>
            </div>
          </div>
        </div>
      </section>

      {relatedParts.length > 0 && (
        <section className="bg-mist py-12" aria-labelledby="rel-parts">
          <div className="container-x">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="rel-parts" className="text-2xl font-bold">Related parts</h2>
                <p className="mt-1 text-sm text-ink-soft">Listings from categories related to {c.name}.</p>
              </div>
              <Link href="/products" className="btn btn-ghost">Search all parts</Link>
            </div>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{relatedParts.map((p) => <li key={p.s} className="h-full"><ProductCard p={p} /></li>)}</ul>
          </div>
        </section>
      )}

      {others.length > 0 && <section className="container-x py-10"><h2 className="text-xl font-bold">Related categories</h2><ul className="mt-4 flex flex-wrap gap-3">{others.map((o) => <li key={o.slug}><Link className="btn btn-ghost" href={`/categories/${o.slug}`}>{o.name}</Link></li>)}</ul></section>}
      <CtaBand />
      <Faqs faqs={categoryFaqs(c.name)} />
    </>
  );
}
