import Link from "next/link";
import { notFound } from "next/navigation";
import { buildMetadata } from "@/lib/seo";
import { getCatalogSnapshot } from "@/lib/catalog";
import { PageHeader } from "@/components/ui";
import { HTML_SITEMAP_PAGE_SIZE, productPageCount } from "@/lib/sitemap";

export const dynamic = "force-dynamic";
type P = { params: Promise<{ page: string }> };

export async function generateMetadata({ params }: P) {
  const n = Number((await params).page);
  return buildMetadata({ title: `Part Listing Index ${n} | Valvelux Sitemap`, description: `Index page ${n} of part listings on the Valvelux website, with direct links to each part number page for quotation requests and part information.`, path: `/sitemap-html/products/${n}` });
}

export default async function ProductIndex({ params }: P) {
  const n = Number((await params).page);
  const total = await productPageCount();
  if (!Number.isInteger(n) || n < 1 || n > total) notFound();
  const rows = (await getCatalogSnapshot()).rows;
  const start = (n - 1) * HTML_SITEMAP_PAGE_SIZE, end = Math.min(start + HTML_SITEMAP_PAGE_SIZE, rows.length);
  const list = rows.slice(start, end);
  return (
    <>
      <PageHeader title={`Part listing index, page ${n}`} crumbs={[{ name: "Sitemap", path: "/sitemap-html" }, { name: `Part listings ${n}`, path: `/sitemap-html/products/${n}` }]} />
      <div className="container-x py-10">
        <ul className="columns-1 gap-8 space-y-1 text-sm sm:columns-2 lg:columns-3">{list.map((r) => <li key={r.s}><Link className="text-blue hover:underline" href={`/products/${r.s}`}>{r.pn} · {r.t}</Link></li>)}</ul>
        <nav aria-label="Index pages" className="mt-8 flex justify-between text-sm font-semibold">{n > 1 ? <Link href={`/sitemap-html/products/${n - 1}`}>Previous index page</Link> : <span />}{n < total && <Link href={`/sitemap-html/products/${n + 1}`}>Next index page</Link>}</nav>
      </div>
    </>
  );
}
