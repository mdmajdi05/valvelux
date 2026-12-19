import { buildMetadata, faqLd, webPageLd } from "@/lib/seo";
import { faqPageGroups } from "@/lib/faqs";
import { CtaBand, JsonLd, PageHeader } from "@/components/ui";
import { ChevronDown } from "lucide-react";
export const metadata = buildMetadata({ title: "FAQ: Quoting Aircraft & Turbine Spare Parts | Valvelux", description: "Answers to common questions on requesting quotes, part numbers, condition terms, release documents and searching the Valvelux spare parts catalogue.", path: "/faq" });

export default function FaqPage() {
  return (
    <>
      <JsonLd data={[webPageLd("FAQ", "/faq", "Frequently asked questions"), faqLd(faqPageGroups.flatMap((g) => g.faqs))]} />
      <PageHeader title="Frequently asked questions" intro="Four topics, five answers each." crumbs={[{ name: "FAQ", path: "/faq" }]} />
      <div className="container-x space-y-12 py-12">
        {faqPageGroups.map((g) => (
          <section key={g.title} aria-labelledby={g.title.replace(/\W+/g, "-")}>
            <h2 id={g.title.replace(/\W+/g, "-")} className="text-2xl font-bold">{g.title}</h2>
            <div className="mt-4 max-w-3xl divide-y divide-line border-y border-line">
              {g.faqs.map((f) => (
                <details key={f.q} className="py-4"><summary className="flex cursor-pointer items-start justify-between gap-4 font-semibold text-ink"><h3 className="text-base">{f.q}</h3><ChevronDown className="chev mt-1 shrink-0 text-blue transition-transform" size={18} aria-hidden /></summary><p className="mt-3 max-w-prose leading-7">{f.a}</p></details>
              ))}
            </div>
          </section>
        ))}
      </div>
      <CtaBand />
    </>
  );
}
