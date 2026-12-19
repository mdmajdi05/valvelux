import { notFound } from "next/navigation";
import Link from "next/link";
import { buildMetadata, webPageLd } from "@/lib/seo";
import { industryFaqs } from "@/lib/faqs";
import { categoriesForIndustry, getIndustries, getIndustry } from "@/lib/data";
import { CategoryCard, CtaBand, Faqs, JsonLd, PageHeader } from "@/components/ui";
import QuoteButton from "@/components/QuoteButton";
import { metaDesc, metaTitle } from "@/lib/utils";

export const dynamicParams = false;
export async function generateStaticParams() { return getIndustries().map((i) => ({ slug: i.slug })); }
type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P) {
  const i = getIndustry((await params).slug);
  if (!i) return {};
  return buildMetadata({ title: metaTitle(`${i.name} Turbine Spare Parts`), description: metaDesc(i.description, " Request a quote by part number."), path: `/industries/${i.slug}` });
}

export default async function IndustryPage({ params }: P) {
  const i = getIndustry((await params).slug);
  if (!i) notFound();
  const path = `/industries/${i.slug}`;
  const cats = categoriesForIndustry(i.id).slice(0, 6);
  return (
    <>
      <JsonLd data={webPageLd(i.name, path, i.description)} />
      <PageHeader title={`${i.name}: turbine and engine spare parts`} intro={i.description} crumbs={[{ name: "Industries", path: "/industries" }, { name: i.name, path }]}><QuoteButton ctx={{ product: `${i.name} requirement` }} /></PageHeader>
      <div className="container-x grid gap-10 py-12 lg:grid-cols-[1fr_20rem]">
        <article className="prose-aero">
          <h2 className="!mt-0">Supporting {i.name.toLowerCase()} operators</h2>
          <p>{i.longDescription}</p>
          <p>Whatever the application, the request is handled the same way: part number, equipment model, quantity and condition go in, and a written quotation comes back stating availability, documentation and lead time. For planned outages, send the parts list early so lead times can be confirmed. For a breakdown, call and email the critical part number only.</p>
          <h2>How to request parts for a site</h2>
          <p>Name the machine (frame, series or engine model), the part position or drawing reference, and the delivery site. If several sites are involved, list each line item with its destination so the quotation can address freight and paperwork per location.</p>
        </article>
        <aside className="plate h-fit p-5"><h2 className="text-lg font-bold">Commonly requested</h2><ul className="mt-3 list-disc space-y-1 pl-5 text-sm">{i.keyParts.map((k) => <li key={k}>{k}</li>)}</ul><p className="mt-3 text-xs text-ink-soft">Examples of part types, not a statement of current stock.</p></aside>
      </div>
      {cats.length > 0 && <section className="bg-mist py-12"><div className="container-x"><h2 className="text-2xl font-bold">Related categories</h2><ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{cats.map((c) => <li key={c.slug}><CategoryCard c={c} /></li>)}</ul><p className="mt-5"><Link href="/categories" className="font-semibold text-blue underline">All categories</Link></p></div></section>}
      <CtaBand />
      <Faqs faqs={industryFaqs(i.name)} />
    </>
  );
}
