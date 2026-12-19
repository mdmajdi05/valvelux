import type { Metadata } from "next";
import { SITE, abs, addressLine } from "@/lib/site";

type Meta = { title: string; description: string; path: string; noindex?: boolean; type?: "website" | "article"; publishedTime?: string; modifiedTime?: string };

export function buildMetadata({ title, description, path, noindex, type = "website", publishedTime, modifiedTime }: Meta): Metadata {
  const url = abs(path);
  const image = { url: abs("/opengraph-image"), width: 1200, height: 630, alt: `${SITE.name} aviation and turbine spare parts` };
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    robots: noindex ? { index: false, follow: true } : { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
    openGraph: { type, url, title, description, siteName: SITE.name, locale: "en_US", images: [image], ...(type === "article" ? { publishedTime, modifiedTime } : {}) },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

/* ───────────── JSON-LD builders (only fields that are visible on the page) ───────────── */
export const orgId = abs("/#organization");
export const siteId = abs("/#website");

export const organizationLd = () => ({
  "@context": "https://schema.org", "@type": "Organization", "@id": orgId, name: SITE.name, url: SITE.url,
  logo: abs("/logo.png"), email: SITE.email, telephone: SITE.phone,
  address: { "@type": "PostalAddress", streetAddress: SITE.address.street, addressLocality: SITE.address.city, addressRegion: SITE.address.region, postalCode: SITE.address.postal, addressCountry: SITE.address.country },
  contactPoint: [{ "@type": "ContactPoint", contactType: "sales", email: SITE.email, telephone: SITE.phone, availableLanguage: ["English"] }],
});
export const websiteLd = () => ({
  "@context": "https://schema.org", "@type": "WebSite", "@id": siteId, url: SITE.url, name: SITE.name, publisher: { "@id": orgId },
  potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${SITE.url}/products?q={search_term_string}` }, "query-input": "required name=search_term_string" },
});
export const webPageLd = (name: string, path: string, description: string, type = "WebPage") => ({
  "@context": "https://schema.org", "@type": type, "@id": abs(`${path}#webpage`), url: abs(path), name, description, isPartOf: { "@id": siteId }, about: { "@id": orgId }, inLanguage: "en-US",
});
export const breadcrumbLd = (items: { name: string; path: string }[]) => ({
  "@context": "https://schema.org", "@type": "BreadcrumbList",
  itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: abs(it.path) })),
});
export const itemListLd = (name: string, items: { name: string; path: string }[]) => ({
  "@context": "https://schema.org", "@type": "ItemList", name,
  itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, url: abs(it.path) })),
});
export const faqLd = (faqs: { q: string; a: string }[]) => ({
  "@context": "https://schema.org", "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
});
export const productLd = (p: { name: string; mpn: string; sku: string; brand: string; description: string; path: string; category?: string }) => ({
  "@context": "https://schema.org", "@type": "Product", "@id": abs(`${p.path}#product`), name: p.name, mpn: p.mpn, sku: p.sku,
  ...(p.brand && p.brand !== "Various" ? { brand: { "@type": "Brand", name: p.brand } } : {}),
  description: p.description, url: abs(p.path), ...(p.category ? { category: p.category } : {}),
  // No offers/price/rating: this is a quotation-only catalogue and none of those are published.
});
export const articleLd = (a: { title: string; description: string; path: string; published: string; modified: string }) => ({
  "@context": "https://schema.org", "@type": "BlogPosting", headline: a.title, description: a.description, mainEntityOfPage: abs(a.path), url: abs(a.path),
  datePublished: a.published, dateModified: a.modified, author: { "@type": "Organization", "@id": orgId, name: SITE.name }, publisher: { "@id": orgId },
  image: abs("/opengraph-image"),
});
export const contactLd = () => ({ ...webPageLd(`Contact ${SITE.name}`, "/contact", `Contact the ${SITE.name} sales team at ${addressLine}.`, "ContactPage") });
