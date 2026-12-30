import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { EMAIL_URL, SITE, addressLine } from "@/lib/site";
import { getCatalogBrands, getCatalogCategories } from "@/lib/catalog";
import Image from "next/image";


export default async function Footer() {
  const [categories, allBrands] = await Promise.all([getCatalogCategories(), getCatalogBrands()]);
  const cats = categories.slice(0, 6), brands = allBrands.slice(0, 6);
  const col = "mt-3 space-y-2 text-sm";
  // "!" is needed because the global `a { color }` rule would otherwise override these utilities
  const link = "!text-white/80 hover:!text-white hover:underline";
  const accent = "font-semibold !text-white underline underline-offset-4 hover:!text-white/80";
  return (
    <footer className="bg-ink text-white">
      <div className="container-x grid gap-8 py-12 md:grid-cols-4">
        <div className="md:col-span-1">
          <Link href="/" className="inline-block" aria-label={`${SITE.name} home`}>
            <Image
              src="/logo.png"
              alt={`${SITE.name} logo`}
              width={300}
              height={220}
              className="h-15 w-auto rounded-lg bg-white/95 object-contain p-1.5 "
            />
          </Link>
          <p className="mt-3 text-sm leading-6 text-white/80">Aircraft, gas turbine and engine spare parts, quoted to the part number for operators, MRO teams and industrial buyers.</p>
          <address className="mt-4 space-y-2 text-sm not-italic leading-6 text-white/80">
            <p className="flex items-start gap-2"><MapPin size={16} className="mt-1 shrink-0 text-amber" aria-hidden />{addressLine}</p>
            <a className={`${link} flex items-center gap-2`} href={SITE.phoneHref}><Phone size={15} className="shrink-0 text-amber" aria-hidden />{SITE.phone}</a>
            <a className={`${link} flex items-center gap-2`} href={EMAIL_URL} target="_blank" rel="noopener noreferrer"><Mail size={15} className="shrink-0 text-amber" aria-hidden />{SITE.email}</a>
          </address>
        </div>
        <div><h2 className="text-sm font-bold !text-white">Categories</h2><ul className={col}>{cats.map((c) => <li key={c.slug}><Link className={link} href={`/categories/${c.slug}`}>{c.name}</Link></li>)}<li><Link className={accent} href="/categories">All categories</Link></li></ul></div>
        <div><h2 className="text-sm font-bold !text-white">Brands</h2><ul className={col}>{brands.map((b) => <li key={b.slug}><Link className={link} href={`/brands/${b.slug}`}>{b.name}</Link></li>)}<li><Link className={accent} href="/brands">All brands</Link></li></ul></div>
        <div><h2 className="text-sm font-bold !text-white">Company</h2><ul className={col}>
          {[["/about", "About us"], ["/industries", "Industries we serve"], ["/quality-compliance", "Quality & compliance"], ["/blog", "Blog & resources"], ["/faq", "FAQ"], ["/request-a-quote", "Request a quote"], ["/contact", "Contact"], ["/sitemap-html", "HTML sitemap"]].map(([h, l]) => <li key={h}><Link className={link} href={h}>{l}</Link></li>)}
        </ul></div>
      </div>
      <div className="border-t border-white/10"><p className="container-x py-4 text-xs text-white/60">© {new Date().getFullYear()} {SITE.name}. Quotation-based B2B supply. Manufacturer names are used to identify equipment and do not imply authorised distribution.</p></div>
    </footer>
  );
}