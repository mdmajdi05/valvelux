import { buildMetadata, webPageLd } from "@/lib/seo";
import { QUALITY_FAQS } from "@/lib/faqs";
import { CtaBand, Faqs, JsonLd, PageHeader } from "@/components/ui";
export const metadata = buildMetadata({ title: "Quality & Compliance for Aircraft Spare Parts | Valvelux", description: "How Valvelux handles part identification, condition terms, certificates of conformance and release paperwork for aircraft and turbine part quotations.", path: "/quality-compliance" });

export default function Quality() {
  return (
    <>
      <JsonLd data={webPageLd("Quality and compliance", "/quality-compliance", "Quality and documentation approach")} />
      <PageHeader title="Quality and compliance" intro="What we confirm before a quote is issued, and what you should ask for in every RFQ." crumbs={[{ name: "Quality & compliance", path: "/quality-compliance" }]} />
      <article className="container-x prose-aero py-12">
        <h2>Identify the part before pricing it</h2>
        <p>Every quotation starts with part identification. The part number, any dash number or modification suffix and the equipment model are checked against each other. If the number has been superseded, we ask for both numbers and check whether they are interchangeable and in which direction. Identification made from photographs alone is treated as provisional until it is confirmed against the manufacturer&apos;s catalogue.</p>
        <h2>What do condition terms mean?</h2>
        <p>Condition describes what the part is: new from the manufacturer, new surplus, overhauled, repaired, serviceable or as removed. These terms are used across the industry but are not defined identically by every supplier. We state the condition for each quoted part and you should ask for the definition in writing, along with the standard or manual an overhaul or repair was carried out to.</p>
        <h2>Which documents can accompany a part?</h2>
        <p>Documentation describes what proves the condition. Typical examples are a certificate of conformance, an FAA Form 8130-3 or EASA Form 1 authorised release certificate for aircraft parts, and overhaul or test records for repairable items. What is available depends on the part and its history, and some parts cannot be supplied with some paperwork. For that reason the documents should be named in the RFQ and are confirmed in the quotation before you decide.</p>
        <h2>Traceability and life-limited parts</h2>
        <p>If your quality system requires back-to-birth traceability for a life-limited component, say so at the start. It can change which parts are suitable and affects price and lead time. We do not offer a part as meeting a traceability requirement unless the records for that part support it.</p>
        <h2>Alternates and equivalents</h2>
        <p>An alternate part is only appropriate when the manufacturer&apos;s data or your own engineering approval supports it. If we quote a number different from the one you requested, the quotation says why, and the decision to accept it rests with your engineering and quality teams.</p>
        <h2>Inspection and packing</h2>
        <p>Parts are checked against the quoted part number and paperwork before dispatch and packed for transport to your site. Export documentation is prepared for international shipments according to the destination.</p>
        <p className="rounded border-l-4 border-amber bg-mist p-4 text-sm"><strong>Company certifications:</strong> quality-system registrations (for example ISO 9001 or AS9120) and authorised-supplier status are not stated on this website until verified. They will be listed here, with certificate details, once provided by the company.</p>
      </article>
      <CtaBand />
      <Faqs faqs={QUALITY_FAQS} />
    </>
  );
}
