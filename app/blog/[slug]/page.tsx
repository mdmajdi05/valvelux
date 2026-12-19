import { notFound } from "next/navigation";
import Link from "next/link";
import { articleLd, buildMetadata } from "@/lib/seo";
import { getCategory, getPost, getPosts } from "@/lib/data";
import { CtaBand, Faqs, JsonLd, PageHeader } from "@/components/ui";
import QuoteButton from "@/components/QuoteButton";
import { fmtDate, metaDesc, metaTitle } from "@/lib/utils";
import type { Faq } from "@/lib/faqs";

export const dynamicParams = false;
export async function generateStaticParams() { return getPosts().map((p) => ({ slug: p.slug })); }
type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P) {
  const p = getPost((await params).slug);
  if (!p) return {};
  return buildMetadata({ title: metaTitle(p.title), description: metaDesc(p.description), path: `/blog/${p.slug}`, type: "article", publishedTime: p.publishedAt, modifiedTime: p.updatedAt });
}

/** Five FAQs derived from the article's own question-style headings (falls back to generic RFQ questions). */
function postFaqs(sections: { h2: string; paragraphs: string[] }[]): Faq[] {
  const qs = sections.filter((s) => s.h2.trim().endsWith("?")).map((s) => ({ q: s.h2, a: s.paragraphs[0] }));
  const filler: Faq[] = [
    { q: "Where can I request a quote after reading this article?", a: "Use the Request a Quote button on any page, or the quote form, and include the part number, equipment, quantity, condition and delivery country." },
    { q: "Is this article technical or regulatory advice?", a: "No. It is general buying guidance. Follow the manufacturer's manuals and your own regulator and quality system for fitment and release decisions." },
    { q: "Can I send a list of part numbers instead of one?", a: "Yes. Use a spreadsheet with one row per line item and mark urgent lines." },
  ];
  return [...qs, ...filler].slice(0, 5);
}

export default async function Post({ params }: P) {
  const p = getPost((await params).slug);
  if (!p) notFound();
  const path = `/blog/${p.slug}`;
  const cats = p.relatedCategorySlugs.map(getCategory).filter(Boolean);

  // Related articles: same category or shared related categories first, then newest. Max 4.
  const others = getPosts().filter((o) => o.slug !== p.slug);
  const score = (o: (typeof others)[number]) =>
    (o.category === p.category ? 2 : 0) + o.relatedCategorySlugs.filter((s) => p.relatedCategorySlugs.includes(s)).length;
  const related = [...others]
    .sort((a, b) => score(b) - score(a) || +new Date(b.publishedAt) - +new Date(a.publishedAt))
    .slice(0, 4);

  return (
    <>
      <JsonLd data={articleLd({ title: p.title, description: p.description, path, published: p.publishedAt, modified: p.updatedAt })} />
      <PageHeader title={p.title} intro={p.excerpt} crumbs={[{ name: "Blog", path: "/blog" }, { name: p.title, path }]} />

      <div className="container-x grid gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_21rem]">
        {/* Left: article */}
        <div className="min-w-0">
          <p className="text-sm text-ink-soft">
            {p.category} · Published <time dateTime={p.publishedAt}>{fmtDate(p.publishedAt)}</time>
            {p.updatedAt !== p.publishedAt && <> · Updated <time dateTime={p.updatedAt}>{fmtDate(p.updatedAt)}</time></>} · {p.readingMinutes} min read
          </p>
          <article className="prose-aero">
            {p.sections.map((s) => (
              <section key={s.h2}>
                <h2>{s.h2}</h2>
                {s.paragraphs.map((t, i) => <p key={i}>{t}</p>)}
                {s.list && <ul>{s.list.map((l) => <li key={l}>{l}</li>)}</ul>}
              </section>
            ))}
          </article>
        </div>

        {/* Right: sidebar */}
        <aside aria-label="Article sidebar" className="space-y-6 self-start lg:sticky lg:top-28">
          <section className="plate p-5">
            <h2 className="text-lg font-bold">Need this part quoted?</h2>
            <p className="mt-2 text-sm leading-6 text-ink-soft">
              Send the part number, equipment, quantity, condition and delivery country. Our sales team replies with availability, documentation and lead time.
            </p>
            <ul className="mt-3 space-y-1.5 text-sm text-slate">
              <li>· Quotation only, no obligation</li>
              <li>· Traceability documents on request</li>
              <li>· AOG and urgent lines can be flagged</li>
            </ul>
            <QuoteButton className="btn btn-primary mt-5 w-full" />
          </section>

          {related.length > 0 && (
            <section className="border border-line bg-white p-5">
              <h2 className="text-lg font-bold">Related articles</h2>
              <ul className="mt-4 flex flex-col gap-4">
                {related.map((r) => (
                  <li key={r.slug}>
                    <Link
                      href={`/blog/${r.slug}`}
                      className="group block border border-line p-4 transition-colors hover:border-blue hover:bg-mist"
                    >
                      <span className="block text-xs font-semibold uppercase tracking-wide text-ink-soft">
                        {r.category} · {r.readingMinutes} min read
                      </span>
                      <span className="mt-1.5 block text-sm font-bold leading-5 text-ink group-hover:text-blue">
                        {r.title}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href="/blog" className="mt-5 inline-block text-sm font-semibold text-blue hover:underline">
                View all articles
              </Link>
            </section>
          )}

          {cats.length > 0 && (
            <section className="border border-line bg-mist p-5">
              <h2 className="text-lg font-bold">Related categories</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {cats.map((c) => (
                  <li key={c!.slug}><Link className="btn btn-ghost !px-3 !py-1.5 !text-sm" href={`/categories/${c!.slug}`}>{c!.name}</Link></li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>

      <CtaBand />
      <Faqs faqs={postFaqs(p.sections)} />
    </>
  );
}