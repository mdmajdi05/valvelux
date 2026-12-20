import { notFound } from "next/navigation";
import { Fragment } from "react";
import Link from "next/link";
import { buildMetadata, productLd, webPageLd } from "@/lib/seo";
import { productFaqs } from "@/lib/faqs";
import { getCategory, getProduct, relatedProducts } from "@/lib/data";
import { Breadcrumbs, CtaBand, Faqs, JsonLd, ProductCard, ProductIcon } from "@/components/ui";
import QuoteButton from "@/components/QuoteButton";
import { abs } from "@/lib/site";
import { fit, metaDesc, metaTitle } from "@/lib/utils";

export const revalidate = 86400;
export const dynamicParams = true;
export async function generateStaticParams() { return []; } // 50k+ pages are rendered on first request, then cached (ISR).
type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P) {
  const p = getProduct((await params).slug);
  if (!p) return { title: "Part not found", robots: { index: false, follow: false } };
  const brand = p.manufacturer !== "Various" ? `${p.manufacturer} ` : "";
  return buildMetadata({
    title: metaTitle(`${brand}${p.partNumber} ${p.title}`),
    description: metaDesc(`${brand}${p.partNumber} ${p.title}${p.condition ? `, listed as ${p.condition.toLowerCase()}` : ""}. Request a quote for availability, fitment, documentation and lead time.`),
    path: `/products/${p.slug}`,
  });
}

const SPEC_LABELS: Record<string, string> = { material: "Material", weight: "Weight", dimensions: "Dimensions", operatingTemp: "Operating temperature", certifications: "Standards listed" };

export default async function ProductPage({ params }: P) {
  const p = getProduct((await params).slug);
  if (!p) notFound();
  const cat = getCategory(p.category);
  const path = `/products/${p.slug}`;
  const related = relatedProducts(p, 4);
  const specs = Object.entries(p.specifications).filter(([, v]) => v && (!Array.isArray(v) || v.length));
  const ctx = { product: p.title, partNumber: p.partNumber, manufacturer: p.manufacturer, url: abs(path) };
  const crumbs = [{ name: "Products", path: "/products" }, ...(cat ? [{ name: cat.name, path: `/categories/${cat.slug}` }] : []), { name: p.partNumber, path }];
  return (
    <>
      <JsonLd data={[webPageLd(`${p.partNumber} ${p.title}`, path, fit(p.description, 160)), productLd({ name: p.title, mpn: p.partNumber, sku: p.partNumber, brand: p.manufacturer, description: fit(p.description, 300), path, category: cat?.name })]} />
      <header className="bg-navy"><div className="container-x py-6"><Breadcrumbs items={crumbs} /></div></header>
      <div className="container-x grid gap-10 py-10 lg:grid-cols-[1fr_22rem]">
        <article>
          <div className="flex items-start gap-4">
            <div className="grid h-16 w-16 shrink-0 place-items-center bg-mist text-blue"><ProductIcon text={`${p.title} ${p.type}`} size={36} /></div>
            <div><p className="mono text-sm font-bold text-blue">{p.partNumber}</p><h1 className="text-3xl font-bold">{p.title}</h1>
              <p className="mt-1 text-sm text-ink-soft">{p.manufacturer !== "Various" ? <>Brand: <Link className="underline" href={`/brands/${p.brandSlug}`}>{p.manufacturer}</Link> · </> : null}{cat && <>Category: <Link className="underline" href={`/categories/${cat.slug}`}>{cat.name}</Link></>}</p></div>
          </div>

          <section className="prose-aero mt-8" aria-labelledby="ov"><h2 id="ov" className="!mt-0">Overview</h2>
            <p>{p.description}</p>
            <p>This listing is a reference record, not an offer of stock. Request a quote with your equipment model and quantity, and the sales team will confirm whether {p.partNumber} can be supplied, in what condition, with which documents and with what lead time.</p>
          </section>

          <section className="mt-8" aria-labelledby="sp"><h2 id="sp" className="text-xl font-bold">Listing details</h2>
            <dl className="plate mt-3 grid grid-cols-[10rem_1fr] text-sm [&>*]:border-b [&>*]:border-line [&>*]:px-4 [&>*]:py-2.5">
              <dt className="font-semibold">Part number</dt><dd className="mono">{p.partNumber}</dd>
              <dt className="font-semibold">Manufacturer</dt><dd>{p.manufacturer}</dd>
              {p.condition && <><dt className="font-semibold">Listed condition</dt><dd>{p.condition}</dd></>}
              {p.type && <><dt className="font-semibold">Part type</dt><dd>{p.type}</dd></>}
              {p.fsc && <><dt className="font-semibold">FSC / FSG</dt><dd className="mono">{p.fsc} / {p.fsg}</dd></>}
              {p.nsn && <><dt className="font-semibold">NSN</dt><dd className="mono">{p.nsn}</dd></>}
              {p.cage && <><dt className="font-semibold">CAGE</dt><dd className="mono">{p.cage}</dd></>}
              {specs.map(([k, v]) => (<Fragment key={k}><dt className="font-semibold">{SPEC_LABELS[k] ?? k}</dt><dd>{Array.isArray(v) ? v.join(", ") : String(v)}</dd></Fragment>))}
            </dl>
            <p className="mt-2 text-xs text-ink-soft">Values are taken from the listing record and are not a guarantee of fitment or specification. Confirm against manufacturer data and the written quotation.</p>
          </section>

          {p.crossReferences.length > 0 && (<section className="mt-8" aria-labelledby="xr"><h2 id="xr" className="text-xl font-bold">Cross-referenced numbers</h2><p className="mono mt-2 text-sm">{p.crossReferences.join("   ")}</p><p className="mt-1 text-xs text-ink-soft">Listed for search only. Interchangeability must be confirmed for your equipment.</p></section>)}

          <section className="prose-aero mt-8" aria-labelledby="rq"><h2 id="rq" className="!mt-0">What to include in your request</h2>
            <ul><li>The equipment or engine model and, where relevant, the stage, drawing reference or serial number</li><li>Quantity, and whether a matched set is needed</li><li>Required condition and the release documents your quality system needs</li><li>Delivery country and need-by date</li></ul></section>
        </article>

        <aside className="h-fit space-y-4 lg:sticky lg:top-28">
          <div className="plate p-5"><h2 className="text-lg font-bold">Request a quote</h2><p className="mt-1 text-sm text-ink-soft">Price and availability are confirmed by quotation.</p>
            <div className="mt-4 grid gap-2"><QuoteButton ctx={ctx} className="btn btn-primary w-full" />
            {/* <Link className="btn btn-ghost w-full" href={`/request-a-quote?part=${encodeURIComponent(p.partNumber)}&product=${encodeURIComponent(p.title)}&brand=${encodeURIComponent(p.manufacturer)}`}>Use the quote form</Link> */}
            </div></div>
        </aside>
      </div>

      {related.length > 0 && <section className="bg-mist py-12"><div className="container-x"><h2 className="text-2xl font-bold">Related parts</h2><ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{related.map((r) => <li key={r.s}><ProductCard p={r} /></li>)}</ul></div></section>}
      <CtaBand />
      <Faqs faqs={productFaqs(p)} />
    </>
  );
}
