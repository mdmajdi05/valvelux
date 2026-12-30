import { ArrowRight, Check, Mail, MapPin, Phone } from "lucide-react";
import { buildMetadata, contactLd } from "@/lib/seo";
import { CONTACT_FAQS } from "@/lib/faqs";
import { Faqs, JsonLd, PageHeader } from "@/components/ui";
import InquiryForm from "@/components/InquiryForm";
import { EMAIL_URL, SITE, addressLine } from "@/lib/site";
export const metadata = buildMetadata({ title: "Contact the Valvelux Sales Team | Houston, Texas, USA", description: "Contact the Valvelux sales team in Houston, Texas by phone, email or form for aircraft and turbine spare part quotations, bulk lists and urgent requirements.", path: "/contact" });

export default function Contact() {
  return (
    <>
      <JsonLd data={contactLd()} />
      <PageHeader title="Contact the sales team" intro="Send a part number, a bulk list or a technical question. For urgent requirements, call first and then email the part number." crumbs={[{ name: "Contact", path: "/contact" }]} />
      <div className="container-x grid items-start gap-8 py-12 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-10 lg:py-16">
        <section aria-labelledby="cf" className="overflow-hidden rounded-lg border border-line bg-white shadow-lg shadow-navy-900/5">
          <div className="border-b border-line bg-mist/70 px-6 py-6 sm:px-8">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue">Let’s talk requirements</p>
            <h2 id="cf" className="mt-2 text-2xl font-bold sm:text-3xl">Send a message to sales</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-soft">Share a part number, bulk list or technical question. Add equipment and delivery details where available so the team can review your request.</p>
          </div>
          <div className="p-6 sm:p-8"><InquiryForm mode="contact" /></div>
        </section>
        <aside className="space-y-5">
          <section className="overflow-hidden rounded-lg border border-navy-900/20 bg-white shadow-md">
            <div className="bg-navy-900 p-5 text-white"><p className="text-xs font-bold uppercase tracking-[0.16em] text-amber">Get in touch</p><h2 className="mt-2 text-xl font-bold text-white!">Sales office</h2><p className="mt-1 text-sm leading-6 text-white/75">Houston, Texas</p></div>
            <div className="space-y-4 p-5 text-sm leading-6">
              <p className="flex gap-3 text-slate"><MapPin size={18} className="mt-0.5 shrink-0 text-blue" aria-hidden />{addressLine}</p>
              <a href={SITE.phoneHref} className="flex items-center gap-3 font-semibold text-blue underline"><Phone size={18} className="shrink-0" aria-hidden />{SITE.phone}</a>
              <a href={EMAIL_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 break-all font-semibold text-blue underline"><Mail size={18} className="shrink-0" aria-hidden />{SITE.email}</a>
            </div>
          </section>
          <section className="rounded-lg border border-line bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold">Help us review your request</h2>
            <p className="mt-2 text-sm leading-6 text-ink-soft">Include whichever details you have:</p>
            <ul className="mt-4 space-y-3 text-sm leading-5 text-slate">
              {["Part number exactly as printed", "Engine, turbine or aircraft model", "Quantity and required condition", "Required documents and need-by date", "Delivery country"].map((item) => <li key={item} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-blue" aria-hidden />{item}</li>)}
            </ul>
            <p className="mt-4 border-t border-line pt-4 text-sm leading-6 text-ink-soft">For a bulk list, a spreadsheet with one row per part is helpful. For AOG requirements, send the critical part number and mark it clearly.</p>
            <a href={EMAIL_URL} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-blue hover:underline">Email the sales team <ArrowRight size={16} aria-hidden /></a>
          </section>
        </aside>
      </div>
      <Faqs faqs={CONTACT_FAQS} />
    </>
  );
}
