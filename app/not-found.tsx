import Link from "next/link";
import type { Metadata } from "next";
export const metadata: Metadata = { title: { absolute: "Page not found | Valvelux" }, robots: { index: false, follow: false } };
export default function NotFound() {
  return (
    <div className="container-x py-24">
      <h1 className="text-4xl font-bold">Page not found</h1>
      <p className="mt-3 max-w-prose">That address does not exist or the part listing has moved. Search the catalogue by part number, or send us the number and we will find it.</p>
      <div className="mt-6 flex gap-3"><Link className="btn btn-dark" href="/products">Search products</Link><Link className="btn btn-primary" href="/request-a-quote">Request a quote</Link><Link className="btn btn-ghost" href="/sitemap-html">Sitemap</Link></div>
    </div>
  );
}
