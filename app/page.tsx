import Link from "next/link";
import { Metadata } from "next";
import { redirect } from "next/navigation";
import Image from "next/image";
import { ArrowRight, ClipboardList, FileSearch, FileText, Globe2, PackageCheck, PhoneCall, Search, ShieldCheck, Truck } from "lucide-react";
import { buildMetadata, webPageLd } from "@/lib/seo";
import { HOME_FAQS } from "@/lib/faqs";
import { getIndustries } from "@/lib/data";
import { getCatalogBrands, getCatalogCategories, getCatalogProductByPartNumber, getCatalogProducts } from "@/lib/catalog";
import { CategoryCard, CtaBand, Faqs, Icon, JsonLd, ProductCard } from "@/components/ui";
import QuoteButton from "@/components/QuoteButton";
import { SITE } from "@/lib/site";

const DESC = "Houston-based supplier of aircraft, gas turbine and engine spare parts. Send a part number and receive a written quote with condition, documents and lead time.";
export const metadata: Metadata = buildMetadata({ title: "Aircraft & Turbine Spare Parts Supplier | Valvelux", description: DESC, path: "/" });
export const dynamic = "force-dynamic";

const STEPS = [
  ["Send the requirement", "Part number, equipment model, quantity, condition and delivery country. A drawing reference or stage helps for configuration-dependent parts."],
  ["Part identification", "The sales team checks the part number, supersessions and the equipment you named, and asks about anything that does not match."],
  ["Written quotation", "You receive availability, condition, documentation, lead time and commercial terms for that exact part in writing."],
  ["Order and dispatch", "After you accept, the part is packed with the agreed paperwork and shipped to your delivery address with export documents where needed."],
];

export default async function Home() {
  const [cats, brands, inds, featured] = await Promise.all([
    getCatalogCategories(), getCatalogBrands(), Promise.resolve(getIndustries()), getCatalogProducts({ pageSize: 8 }),
  ]);
  async function searchPartNumber(formData: FormData) {
    "use server";
    const partNumber = String(formData.get("partNumber") ?? "").trim().slice(0, 80);
    if (!partNumber) redirect("/products");
    const exactMatch = await getCatalogProductByPartNumber(partNumber);
    if (exactMatch) redirect(`/products/${exactMatch.s}`);
    redirect(`/products?q=${encodeURIComponent(partNumber)}`);
  }

  return (
    <>
      <JsonLd data={webPageLd(`${SITE.name} aircraft and turbine spare parts`, "/", DESC)} />
      <section className="home-hero relative isolate overflow-hidden text-ink">
        <Image src="/images/turbine-spare.jpg" alt="" fill priority sizes="100vw" className="-z-20 object-cover" />
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(22_33_46/0.9)_0%,rgb(22_33_46/0.7)_28%,rgb(22_33_46/0.35)_45%,rgb(22_33_46/0)_55%)]" aria-hidden="true" />
        <div className="container-x relative grid min-h-[30rem] items-center gap-8 py-12 lg:min-h-[34rem] lg:grid-cols-[1.1fr_0.9fr] lg:gap-12 lg:py-14">
          <div className="max-w-2xl [text-shadow:0_1px_4px_rgb(0_0_0/0.65)]">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/30 bg-ink/70 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-white backdrop-blur-sm">
              <span className="h-2 w-2 rounded-full bg-amber" aria-hidden="true" /> Aircraft · Turbine · Industrial
            </p>
            <h1 className="max-w-2xl text-3xl font-bold leading-[1.1] text-white! md:text-5xl">Aircraft &amp; turbine spares.<br /><span className="text-amber-400">Right part. Right paperwork.</span></h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-white/90">{SITE.name} supports operators, MRO teams and plant engineers with aircraft and turbine spares, carefully identified and quoted with the paperwork that matters.</p>
            <div className="mt-6 flex flex-wrap gap-3"><QuoteButton /><Link href="/categories" className="btn btn-ghost [text-shadow:none]">Browse categories</Link></div>
            <dl className="mt-8 grid max-w-md grid-cols-3 border-t border-white/35 pt-4">
              {[[cats.length, "categories"], [brands.length, "brands"], [inds.length, "industries"]].map(([n, l]) => (<div key={l as string}><dt className="text-xs text-white/85">{l}</dt><dd className="mono mt-1 text-2xl font-bold text-white">{n}</dd></div>))}
            </dl>
          </div>
          <div className="w-full max-w-lg justify-self-end rounded-xl border border-line bg-white/95 p-5 shadow-2xl shadow-ink/10 backdrop-blur-md sm:p-6">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-600">Fast part lookup</p>
            <h2 className="mt-2 text-xl font-bold text-ink! sm:text-2xl">Know the part number?</h2>
            <p className="mt-2 text-sm leading-6 text-ink-soft">Search our catalogue. An exact match opens the product details; a partial match shows related listings to help you find the right component.</p>
            <form action={searchPartNumber} className="mt-4">
              <label htmlFor="hero-part-number" className="mb-2 block text-sm font-semibold text-ink">Manufacturer part number</label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input id="hero-part-number" name="partNumber" required maxLength={80} autoComplete="off" placeholder="e.g. 1234-AB-567" className="field min-w-0 flex-1 bg-white text-ink placeholder:text-ink-soft" />
                <button type="submit" className="btn btn-primary shrink-0"><Search size={17} aria-hidden />Search parts</button>
              </div>
              <p className="mt-3 text-xs leading-5 text-ink-soft">Use the number shown on your equipment or documentation. No exact result? We’ll show the closest catalogue matches.</p>
            </form>
          </div>
        </div>
      </section>

      <section className="container-x grid gap-10 py-16 lg:grid-cols-2">
        <div className="prose-aero">
          <h2 className="text-3xl font-bold">A supplier built around the quotation</h2>
          <p>Hot-section hardware, accessories and controls are specified by engine model, stage, part number and often drawing revision. A part that is close is not good enough. That is why this site has no cart and no list prices: each request is identified, checked and quoted individually.</p>
          <p>{SITE.name} works from Houston, Texas, with buyers in power generation, oil and gas, marine, industrial plants and aviation maintenance. The catalogue helps you find part numbers and platforms. The quotation is where availability, condition and documentation are confirmed.</p>
          <p><Link className="font-semibold text-blue underline" href="/about">About {SITE.name}</Link> · <Link className="font-semibold text-blue underline" href="/quality-compliance">Quality and compliance</Link></p>
        </div>
        <div className="grid gap-px border border-line bg-line sm:grid-cols-2">
          {[[FileSearch, "Part identification", "Part numbers, supersessions and equipment checked before a quote goes out."], [FileText, "Documents named up front", "Certificates and release paperwork are agreed in the RFQ, not after delivery."], [Truck, "International delivery", "Freight and export paperwork addressed in the quotation."], [PhoneCall, "A direct line for urgent needs", `Call ${SITE.phone} for AOG or breakdown requirements.`]].map(([I, t, d]) => {
            const C = I as typeof FileText; return (<div key={t as string} className="bg-white p-5"><C className="text-blue" aria-hidden /><h3 className="mt-3 font-bold">{t as string}</h3><p className="mt-1 text-sm leading-6 text-ink-soft">{d as string}</p></div>);
          })}
        </div>
      </section>

      <section className="bg-mist py-16">
        <div className="container-x">
          <h2 className="text-3xl font-bold">How a quotation works</h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-4">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="border-t-4 border-navy bg-white p-5"><span className="mono text-sm font-bold text-amber-600">Step {i + 1}</span><h3 className="mt-1 text-lg font-bold">{t}</h3><p className="mt-2 text-sm leading-6">{d}</p></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-x py-16">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-3xl font-bold">Browse by category</h2><p className="mt-2 max-w-xl text-ink-soft">Start from the platform you operate or the kind of component you need.</p></div><Link href="/categories" className="btn btn-ghost">View all {cats.length} categories</Link></div>
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{cats.slice(0, 6).map((c) => <li key={c.slug}><CategoryCard c={c} /></li>)}</ul>
      </section>

      <section className="bg-mist py-16">
        <div className="container-x">
          <div className="flex flex-wrap items-end justify-between gap-3"><h2 className="text-3xl font-bold">Manufacturers and platforms</h2><Link href="/brands" className="btn btn-ghost">View all {brands.length} brands</Link></div>
          <ul className="mt-8 grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-3 lg:grid-cols-4">
            {brands.slice(0, 8).map((b) => <li key={b.slug}><Link href={`/brands/${b.slug}`} className="block bg-white p-5 hover:bg-mist"><span className="font-bold text-ink">{b.name}</span><span className="mt-1 block text-sm font-medium text-blue">Browse parts</span></Link></li>)}
          </ul>
        </div>
      </section>

      <section className="container-x py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><h2 className="text-3xl font-bold">Featured part listings</h2><p className="mt-2 max-w-xl text-ink-soft">Reference listings only. Availability, condition and pricing are confirmed by quote.</p></div>
          <form action="/products" role="search" className="flex"><label htmlFor="hq" className="sr-only">Search parts</label><input id="hq" name="q" className="field w-56 rounded-r-none!" placeholder="Search part number" /><button className="btn btn-dark rounded-l-none!">Search</button></form>
        </div>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{featured.items.map((p) => <li key={p.s}><ProductCard p={p} /></li>)}</ul>
        <p className="mt-6"><Link href="/products" className="inline-flex items-center gap-1 font-semibold text-blue">Search the full catalogue <ArrowRight size={16} aria-hidden /></Link></p>
      </section>

      <section className="blueprint bg-navy py-16 text-ink">
        <div className="container-x">
          <h2 className="text-3xl font-bold text-ink!">What you can expect in every reply</h2>
          <div className="mt-8 grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            {[[ClipboardList, "Exact part quoted", "The reply states the part number quoted. If it differs from your request, the reason is given."], [ShieldCheck, "Condition in writing", "New, overhauled, serviceable or as removed, with the definition used."], [PackageCheck, "Documents listed", "Which certificates or records will accompany the part."], [Globe2, "Delivery terms", "Lead time, incoterm and export paperwork for your country."]].map(([I, t, d]) => {
              const C = I as typeof FileText; return (<div key={t as string}><C className="text-amber" aria-hidden /><h3 className="mt-3 font-bold text-ink!">{t as string}</h3><p className="mt-2 text-sm leading-6 text-slate">{d as string}</p></div>);
            })}
          </div>
        </div>
      </section>

      <section className="container-x py-16">
        <h2 className="text-3xl font-bold">Industries we support</h2>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {inds.map((i) => (
            <li key={i.slug}><Link href={`/industries/${i.slug}`} className="plate block h-full p-5 hover:bg-mist"><Icon name={i.icon} className="text-blue" /><h3 className="mt-3 text-lg font-bold">{i.name}</h3><p className="mt-1 text-sm leading-6 text-ink-soft">{i.description}</p></Link></li>
          ))}
        </ul>
      </section>

      <CtaBand />
      <Faqs faqs={HOME_FAQS} />
    </>
  );
}
