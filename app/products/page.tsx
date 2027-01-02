import { Metadata } from "next";
import { buildMetadata, itemListLd, webPageLd } from "@/lib/seo";
import { PRODUCTS_FAQS } from "@/lib/faqs";
import { getCatalogBrands, getCatalogCategories, getCatalogProducts } from "@/lib/catalog";
import { Faqs, JsonLd, PageHeader } from "@/components/ui";
import ProductBrowser from "@/components/ProductBrowser";

type SP = Promise<Record<string, string | string[] | undefined>>;
const base = { title: "Aircraft & Turbine Spare Parts Catalogue | Valvelux", description: "Search aircraft, gas turbine and engine spare part numbers by name, brand or category, then request a written quotation for availability and condition.", path: "/products" };

function parseList(value: string | string[] | undefined): string[] {
  const values = Array.isArray(value) ? value : value ? [value] : [];
  return [...new Set(values.flatMap((item) => item.split(",")).map((item) => item.trim()).filter(Boolean))].sort();
}

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const sp = await searchParams;
  // Filtered / searched / paginated views are thin variants of the same list: noindex them, canonical stays /products.
  const page = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  const variant = !!(sp.q || sp.category || sp.brand || (page && page !== "1"));
  return buildMetadata({ ...base, noindex: variant });
}

export default async function Products({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const pageParam = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  const qParam = Array.isArray(sp.q) ? sp.q[0] : sp.q;
  const state = {
    q: (qParam ?? "").slice(0, 80),
    categories: parseList(sp.category),
    brands: parseList(sp.brand),
    page: Math.max(Number(pageParam) || 1, 1),
  };
  const [initial, catalogCategories, catalogBrands] = await Promise.all([
    getCatalogProducts({ q: state.q, categories: state.categories, brands: state.brands, page: state.page }),
    getCatalogCategories(),
    getCatalogBrands(),
  ]);
  const cats = catalogCategories.map((c) => ({ slug: c.slug, name: c.name })), brands = catalogBrands.map((b) => ({ slug: b.slug, name: b.name }));
  return (
    <>
      <JsonLd data={[webPageLd("Products", "/products", base.description, "CollectionPage"), itemListLd("Part listings", initial.items.map((i) => ({ name: `${i.pn} ${i.t}`, path: `/products/${i.s}` })))]} />
      <PageHeader title="Spare parts catalogue" intro="Search by part number, name or brand. Every listing links to a quote request. Prices and stock are confirmed by quotation." crumbs={[{ name: "Products", path: "/products" }]} />
      <div className="container-x py-10"><ProductBrowser syncUrl categories={cats} brands={brands} initial={initial} initialState={state} /></div>
      <Faqs faqs={PRODUCTS_FAQS} />
    </>
  );
}
