import Link from "next/link";
import { buildMetadata, itemListLd, webPageLd } from "@/lib/seo";
import { BLOG_FAQS } from "@/lib/faqs";
import { getPosts } from "@/lib/data";
import { Faqs, JsonLd, PageHeader } from "@/components/ui";
import { fmtDate } from "@/lib/utils";
export const metadata = buildMetadata({ title: "Aviation Parts Blog: RFQ & Procurement Guides | Valvelux", description: "Practical buying guides for aircraft and turbine spare parts: writing an RFQ, part identification, condition terms and release documentation explained.", path: "/blog" });

export default function Blog() {
  const posts = getPosts();
  return (
    <>
      <JsonLd data={[webPageLd("Blog", "/blog", "Resources", "CollectionPage"), itemListLd("Articles", posts.map((p) => ({ name: p.title, path: `/blog/${p.slug}` })))]} />
      <PageHeader title="Blog and resources" intro="Buying guidance for aircraft and turbine spare parts." crumbs={[{ name: "Blog", path: "/blog" }]} />
      <ul className="container-x grid gap-5 py-12 md:grid-cols-2">
        {posts.map((p) => (<li key={p.slug}><article className="plate h-full p-6"><p className="text-sm text-ink-soft">{p.category} · {fmtDate(p.publishedAt)} · {p.readingMinutes} min read</p><h2 className="mt-2 text-xl font-bold"><Link className="hover:text-blue" href={`/blog/${p.slug}`}>{p.title}</Link></h2><p className="mt-2 leading-7">{p.excerpt}</p></article></li>))}
      </ul>
      <Faqs faqs={BLOG_FAQS} />
    </>
  );
}
