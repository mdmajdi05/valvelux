import Link from "next/link";
import { ArrowRight, ClipboardCheck, FileCheck2, Mail, MapPin, PackageCheck, Phone, SearchCheck } from "lucide-react";
import { buildMetadata, webPageLd } from "@/lib/seo";
import { ABOUT_FAQS } from "@/lib/faqs";
import { CtaBand, Faqs, JsonLd, PageHeader } from "@/components/ui";
import { EMAIL_URL, SITE, addressLine } from "@/lib/site";
export const metadata = buildMetadata({ title: "About Valvelux | Aviation & Turbine Parts Supplier", description: "Valvelux is a Houston, Texas supplier of aircraft, gas turbine and engine spare parts, working by written quotation for operators, MRO teams and plants.", path: "/about" });

export default function About() {
  return (
    <>
      <JsonLd data={webPageLd("About", "/about", "About " + SITE.name, "AboutPage")} />
      <PageHeader title={`About ${SITE.name}`} intro="A parts supplier that treats every request as an engineering question first and a commercial one second." crumbs={[{ name: "About us", path: "/about" }]} />
      <div className="container-x py-12 md:py-16">
        <section className="grid gap-4 md:grid-cols-3" aria-label="How we support buyers">
          {[[SearchCheck, "Part-focused identification", "We review the part number against the equipment details you provide."], [FileCheck2, "Written quotation", "Condition, documentation, lead time and terms are stated for the quoted item."], [PackageCheck, "Buyer-led requirements", "Tell us quantity, destination and required paperwork so the quote can address them."]].map(([I, title, copy]) => {
            const Icon = I as typeof SearchCheck;
            return <article key={title as string} className="rounded-lg border border-line bg-white p-6 shadow-sm"><span className="grid h-11 w-11 place-items-center rounded-md bg-mist text-blue"><Icon size={22} aria-hidden /></span><h2 className="mt-4 text-lg font-bold">{title as string}</h2><p className="mt-2 text-sm leading-6 text-ink-soft">{copy as string}</p></article>;
          })}
        </section>

        <div className="mt-10 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-12">
          <article className="rounded-lg border border-line bg-white p-6 shadow-sm sm:p-9">
            <div className="mb-8 border-b border-line pb-6"><p className="text-xs font-bold uppercase tracking-[0.16em] text-blue">How we work</p><h2 className="mt-2 text-3xl font-bold">Clear details. Confident decisions.</h2><p className="mt-3 max-w-3xl leading-7 text-ink-soft">{SITE.name} sources and supplies aircraft, aeroderivative and industrial gas turbine parts, plus related accessories and controls. We support operators, MRO teams, power plant engineers and procurement teams with a quote-led process.</p></div>
            <div className="space-y-8">
              <section><h3 className="text-xl font-bold">A supplier, not a manufacturer</h3><p className="mt-2 leading-7 text-slate">Manufacturer and platform names on this website identify the equipment a part relates to; they do not imply authorised distribution. Each quotation identifies the quoted item and its stated condition.</p></section>
              <section><h3 className="text-xl font-bold">Why we quote each requirement</h3><p className="mt-2 leading-7 text-slate">Availability, condition and supporting paperwork can vary, even for the same part number. Rather than show a price that may not apply, we confirm the relevant details in a written quotation. Include the part number, equipment, quantity, required condition and delivery country to help us identify the request.</p></section>
              <section><h3 className="text-xl font-bold">A straightforward review process</h3><p className="mt-2 leading-7 text-slate">Send a requirement by form, email or phone. We check the part number and any supersessions against the equipment you name, ask about discrepancies, then reply with the quoted item, condition, documentation, lead time and commercial terms. Any alternate is identified clearly so your team can assess it against the applicable engineering data.</p><p className="mt-3 leading-7 text-slate">For repeat requirements, a spreadsheet with one row per item is useful. For AOG or breakdown needs, call first and follow up with the critical part number by email.</p></section>
              <section><h3 className="text-xl font-bold">Platforms and industries</h3><p className="mt-2 leading-7 text-slate">The catalogue includes LM2500 and LM6000 aeroderivative platforms, industrial frame turbines, vibration monitoring and control systems, and rotating-equipment components. Buyers include power generation, oil and gas, marine and offshore, industrial plants, and government or defense power operations.</p></section>
            </div>
            <div className="mt-8 flex flex-wrap gap-3 border-t border-line pt-6"><Link href="/categories" className="btn btn-ghost">Explore categories <ArrowRight size={16} aria-hidden /></Link><Link href="/request-a-quote" className="btn btn-primary">Request a quote</Link></div>
          </article>

          <aside className="space-y-5 lg:sticky lg:top-28">
            <section className="overflow-hidden rounded-lg border border-line bg-white shadow-sm">
              <div className="bg-navy-900 p-5 text-white"><MapPin size={22} className="text-amber" aria-hidden /><h2 className="mt-3 text-xl font-bold text-white!">Houston sales office</h2><p className="mt-1 text-sm text-white/75">Contact our team about a part or quotation.</p></div>
              <div className="space-y-4 p-5 text-sm leading-6"><address className="flex items-start gap-2 not-italic text-slate"><MapPin size={16} className="mt-0.5 shrink-0 text-blue" aria-hidden />{addressLine}</address><a className="flex items-center gap-2 font-semibold text-blue underline" href={SITE.phoneHref}><Phone size={16} aria-hidden />{SITE.phone}</a><a className="flex items-center gap-2 break-all font-semibold text-blue underline" href={EMAIL_URL} target="_blank" rel="noopener noreferrer"><Mail size={16} className="shrink-0" aria-hidden />{SITE.email}</a><Link href="/contact" className="btn btn-primary mt-2 w-full">Contact sales <ArrowRight size={16} aria-hidden /></Link></div>
            </section>
            <p className="rounded-lg border-l-4 border-amber bg-mist p-4 text-sm leading-6 text-slate"><span className="font-bold text-ink">International requirements:</span> Include the destination country and preferred incoterm so freight and export paperwork can be addressed.</p>
            <p className="text-xs leading-5 text-ink-soft">Company certifications, founding date and distribution relationships are not stated until verified.</p>
          </aside>
        </div>
      </div>
      <CtaBand />
      <Faqs faqs={ABOUT_FAQS} />
    </>
  );
}
