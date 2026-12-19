import Link from "next/link";
import { buildMetadata, itemListLd, webPageLd } from "@/lib/seo";
import { INDUSTRIES_FAQS } from "@/lib/faqs";
import { getIndustries } from "@/lib/data";
import { CtaBand, Faqs, Icon, JsonLd, PageHeader } from "@/components/ui";
export const metadata = buildMetadata({ title: "Industries We Serve for Turbine Spare Parts | Valvelux", description: "Turbine and engine spare parts for power generation, oil and gas, marine, industrial plants, utilities and defense power. Request a quote by part number.", path: "/industries" });

export default function Industries() {
  const inds = getIndustries();
  return (
    <>
      <JsonLd data={[webPageLd("Industries", "/industries", "Industries we serve", "CollectionPage"), itemListLd("Industries", inds.map((i) => ({ name: i.name, path: `/industries/${i.slug}` })))]} />
      <PageHeader title="Industries we serve" intro="Operators of aircraft, aeroderivative and industrial gas turbines share the same need: the right part, documented, on time." crumbs={[{ name: "Industries", path: "/industries" }]} />
      <ul className="container-x grid gap-5 py-12 md:grid-cols-2">
        {inds.map((i) => (<li key={i.slug}><Link href={`/industries/${i.slug}`} className="plate block h-full p-6 hover:bg-mist"><Icon name={i.icon} className="text-blue" size={28} /><h2 className="mt-3 text-xl font-bold">{i.name}</h2><p className="mt-2 leading-7 text-ink-soft">{i.description}</p></Link></li>))}
      </ul>
      <CtaBand />
      <Faqs faqs={INDUSTRIES_FAQS} />
    </>
  );
}
