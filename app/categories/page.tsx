import { buildMetadata, itemListLd, webPageLd } from "@/lib/seo";
import { CATEGORIES_FAQS } from "@/lib/faqs";
import { getCatalogCategories } from "@/lib/catalog";
import { CategoryCard, CtaBand, Faqs, JsonLd, PageHeader } from "@/components/ui";
export const metadata = buildMetadata({ title: "Aircraft & Turbine Spare Part Categories | Valvelux", description: "Browse aircraft, aeroderivative and industrial gas turbine spare part categories by platform and component type, then request a quote for the part you need.", path: "/categories" });
export const dynamic = "force-dynamic";

export default async function Categories() {
  const cats = await getCatalogCategories();
  const groups = [...new Set(cats.map((c) => c.group))];
  return (
    <>
      <JsonLd data={[webPageLd("Categories", "/categories", "Spare part categories", "CollectionPage"), itemListLd("Spare part categories", cats.map((c) => ({ name: c.name, path: `/categories/${c.slug}` })))]} />
      <PageHeader title="Spare part categories" intro={`${cats.length} categories, grouped by turbine platform, product line and component type.`} crumbs={[{ name: "Categories", path: "/categories" }]} />
      <div className="container-x space-y-12 py-12">
        {groups.map((g) => (
          <section key={g} aria-labelledby={`g-${g.replace(/\W+/g, "")}`}>
            <h2 id={`g-${g.replace(/\W+/g, "")}`} className="text-2xl font-bold">{g}</h2>
            <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{cats.filter((c) => c.group === g).map((c) => <li key={c.slug}><CategoryCard c={c} /></li>)}</ul>
          </section>
        ))}
      </div>
      <CtaBand />
      <Faqs faqs={CATEGORIES_FAQS} />
    </>
  );
}
