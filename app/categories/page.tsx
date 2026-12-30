import { buildMetadata, itemListLd, webPageLd } from "@/lib/seo";
import { CATEGORIES_FAQS } from "@/lib/faqs";
import { getCatalogCategories } from "@/lib/catalog";
import { CtaBand, Faqs, JsonLd, PageHeader } from "@/components/ui";
import { CategoryDirectory } from "@/components/CatalogDirectory";
export const metadata = buildMetadata({ title: "Aircraft & Turbine Spare Part Categories | Valvelux", description: "Browse aircraft, aeroderivative and industrial gas turbine spare part categories by platform and component type, then request a quote for the part you need.", path: "/categories" });
export const dynamic = "force-dynamic";

export default async function Categories() {
  const cats = await getCatalogCategories();
  return (
    <>
      <JsonLd data={[webPageLd("Categories", "/categories", "Spare part categories", "CollectionPage"), itemListLd("Spare part categories", cats.map((c) => ({ name: c.name, path: `/categories/${c.slug}` })))]} />
      <PageHeader title="Spare part categories" intro={`${cats.length} categories, grouped by turbine platform, product line and component type.`} crumbs={[{ name: "Categories", path: "/categories" }]} />
      <CategoryDirectory categories={cats} />
      <CtaBand />
      <Faqs faqs={CATEGORIES_FAQS} />
    </>
  );
}
