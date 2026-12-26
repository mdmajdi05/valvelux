import Link from "next/link";
import { buildMetadata, webPageLd } from "@/lib/seo";
import { getIndustries, getPosts } from "@/lib/data";
import { getCatalogBrands, getCatalogCategories } from "@/lib/catalog";
import { JsonLd, PageHeader } from "@/components/ui";
import { STATIC_PATHS, productPageCount } from "@/lib/sitemap";
export const metadata = buildMetadata({ title: "HTML Sitemap | Valvelux Aircraft & Turbine Parts", description: "Find every main page, category, brand, industry, article and part listing index on the Valvelux aircraft and turbine parts website from one sitemap.", path: "/sitemap-html" });
export const dynamic = "force-dynamic";

const labels: Record<string, string> = { "/": "Home", "/about": "About us", "/products": "Products", "/categories": "Categories", "/brands": "Brands", "/industries": "Industries", "/quality-compliance": "Quality & compliance", "/blog": "Blog", "/faq": "FAQ", "/request-a-quote": "Request a quote", "/contact": "Contact", "/sitemap-html": "HTML sitemap" };
const Group = ({ title, links }: { title: string; links: { href: string; name: string }[] }) => (
  <section><h2 className="text-xl font-bold">{title}</h2><ul className="mt-3 columns-1 gap-8 space-y-1.5 text-sm sm:columns-2 lg:columns-3">{links.map((l) => <li key={l.href}><Link className="text-blue hover:underline" href={l.href}>{l.name}</Link></li>)}</ul></section>
);

export default async function HtmlSitemap() {
  const pages = await productPageCount();
  const [categories, brands] = await Promise.all([getCatalogCategories(), getCatalogBrands()]);
  return (
    <>
      <JsonLd data={webPageLd("HTML sitemap", "/sitemap-html", "Sitemap")} />
      <PageHeader title="HTML sitemap" crumbs={[{ name: "Sitemap", path: "/sitemap-html" }]} />
      <div className="container-x space-y-10 py-12">
        <Group title="Main pages" links={STATIC_PATHS.map((p) => ({ href: p, name: labels[p] ?? p }))} />
        <Group title="Categories" links={categories.map((c) => ({ href: `/categories/${c.slug}`, name: c.name }))} />
        <Group title="Brands" links={brands.map((b) => ({ href: `/brands/${b.slug}`, name: b.name }))} />
        <Group title="Industries" links={getIndustries().map((i) => ({ href: `/industries/${i.slug}`, name: i.name }))} />
        <Group title="Articles" links={getPosts().map((p) => ({ href: `/blog/${p.slug}`, name: p.title }))} />
        <Group title="Part listing index" links={Array.from({ length: pages }, (_, i) => ({ href: `/sitemap-html/products/${i + 1}`, name: `Part listings, index page ${i + 1}` }))} />
      </div>
    </>
  );
}
