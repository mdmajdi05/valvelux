import { notFound } from "next/navigation";
import Link from "next/link";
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
  return (
    <>
      <JsonLd data={[webPageLd(b.name, path, `${b.name} spare parts`, "CollectionPage"), itemListLd(`${b.name} listings`, initial.items.map((i) => ({ name: `${i.pn} ${i.t}`, path: `/products/${i.s}` })))]} />
      <PageHeader title={`${b.name} spare parts`} intro={`Part listings and categories related to ${b.name} equipment.`} crumbs={[{ name: "Brands", path: "/brands" }, { name: b.name, path }]}><QuoteButton ctx={{ manufacturer: b.name }} /></PageHeader>
      <div className="container-x prose-aero py-12">
        <h2 className="mt-0!">Sourcing {b.name} parts</h2>
        <p>Send the {b.name} part number exactly as printed, the model of the equipment and the quantity. If the number has been superseded, include both. The quotation confirms the condition, the documents that accompany the part and the lead time, and says where the part comes from.</p>
        <p>{b.name} is named here to identify the equipment a part relates to. {`This website does not claim an authorised distributor relationship with ${b.name}.`}</p>
        {cats.length > 0 && (<><h3>{b.name} categories</h3><ul>{cats.map((c) => <li key={c.slug}><Link className="text-blue underline" href={`/categories/${c.slug}`}>{c.name}</Link>: {c.description}</li>)}</ul></>)}
      </div>
      <section className="bg-mist py-12" aria-labelledby="bl"><div className="container-x"><h2 id="bl" className="mb-6 text-2xl font-bold">{b.name} part listings</h2>
        <ProductBrowser key={b.slug} lockBrand={b.slug} categories={cats.map((c) => ({ slug: c.slug, name: c.name }))} brands={[]} initial={initial} initialState={{ q: "", category: "", brand: b.slug, page: 1 }} /></div></section>
      <CtaBand />
      <Faqs faqs={brandFaqs(b.name)} />
    </>
  );
}
