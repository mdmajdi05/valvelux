import { buildMetadata, webPageLd } from "@/lib/seo";
import { QUOTE_FAQS } from "@/lib/faqs";
import { Faqs, JsonLd, PageHeader } from "@/components/ui";
import InquiryForm from "@/components/InquiryForm";
export const metadata = buildMetadata({ title: "Request a Quote for Aircraft & Turbine Parts | Valvelux", description: "Request a quotation for aircraft, gas turbine or engine spare parts. Provide the part number, equipment and quantity for availability, condition and lead time.", path: "/request-a-quote" });

export default async function QuotePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  return (
    <>
      <JsonLd data={webPageLd("Request a Quote", "/request-a-quote", "Quotation request form")} />
      <PageHeader title="Request a quote" intro="Tell us the part and the equipment. The reply confirms availability, condition, documentation, lead time and terms." crumbs={[{ name: "Request a quote", path: "/request-a-quote" }]} />
      <div className="container-x grid gap-10 py-12 lg:grid-cols-[1fr_20rem]">
        <section aria-label="Quote request form"><InquiryForm mode="quote" initial={{ part: sp.part, product: sp.product, brand: sp.brand, type: sp.type }} /></section>
        <aside className="plate h-fit p-5 text-sm leading-6"><h2 className="font-bold">Before you send</h2><ul className="mt-2 list-disc space-y-1 pl-5"><li>Use the part number as printed on the data plate.</li><li>Name the engine or aircraft model.</li><li>State required condition and release documents.</li><li>For AOG, also call +1 713-766-0381.</li></ul><p className="mt-3">Drawings or photographs can be sent by reply once sales confirms receipt.</p></aside>
      </div>
      <Faqs faqs={QUOTE_FAQS} />
    </>
  );
}
