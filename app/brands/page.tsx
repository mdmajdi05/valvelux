import { buildMetadata, itemListLd, webPageLd } from "@/lib/seo";
import { BRANDS_FAQS } from "@/lib/faqs";
import { getCatalogBrands } from "@/lib/catalog";
import { CtaBand, Faqs, JsonLd, PageHeader } from "@/components/ui";
import { BrandDirectory } from "@/components/CatalogDirectory";
export const metadata = buildMetadata({ title: "Brands & Manufacturers of Turbine Spare Parts | Valvelux", description: "Browse aircraft and gas turbine spare parts by manufacturer or equipment brand, then request a quote with the part number for availability and condition.", path: "/brands" });
export const dynamic = "force-dynamic";

export default async function Brands() {
  const brands = await getCatalogBrands();
  return (
    <>
      <JsonLd data={[webPageLd("Brands", "/brands", "Manufacturers and equipment brands", "CollectionPage"), itemListLd("Brands", brands.map((b) => ({ name: b.name, path: `/brands/${b.slug}` })))]} />
      <PageHeader title="Brands and manufacturers" intro={`${brands.length} equipment brands. Brand names identify the equipment a part relates to and do not imply authorised distribution.`} crumbs={[{ name: "Brands", path: "/brands" }]} />
      <BrandDirectory brands={brands.map((b) => ({ slug: b.slug, name: b.name }))} />
      <CtaBand />
      <Faqs faqs={BRANDS_FAQS} />
    </>
  );
}
