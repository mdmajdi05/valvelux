import { NextResponse } from "next/server";
import { getCatalogCategories, getCatalogProducts } from "@/lib/catalog";
import { SITE } from "@/lib/site";

export const runtime = "nodejs";
export const maxDuration = 60;
type Reply = { text: string; links?: { label: string; href: string }[]; quote?: boolean };

/** Rule-based sales assistant. It never invents availability, prices or fitment. */
async function answer(msg: string): Promise<Reply> {
  const m = msg.toLowerCase();
  if (/\b(aog|urgent|emergency|grounded|breakdown)\b/.test(m))
    return { text: `For urgent or AOG needs, call ${SITE.phone} and email the part number to ${SITE.email} marked URGENT. Include the delivery location.`, links: [{ label: "Request a quote", href: "/request-a-quote" }] };
  if (/\b(price|cost|how much|cheap)\b/.test(m))
    return { text: "Prices are not published. Each part is quoted individually because price depends on condition, quantity and availability.", quote: true };
  if (/\b(ship|deliver|export|freight|international|incoterm)\b/.test(m))
    return { text: "Tell us the delivery country, preferred incoterm and need-by date in your request, and the quotation will address freight and export documentation.", quote: true };
  if (/\b(cert|8130|easa|conformance|trace|document|quality)\b/.test(m))
    return { text: "Name the documents you need (for example a certificate of conformance or an authorised release certificate) in the RFQ. They are confirmed before the quote is issued.", links: [{ label: "Quality & compliance", href: "/quality-compliance" }] };
  if (/\b(contact|phone|call|email|address|office|where)\b/.test(m))
    return { text: `${SITE.phone} · ${SITE.email} · ${SITE.address.street}, ${SITE.address.city}, ${SITE.address.region} ${SITE.address.postal}.`, links: [{ label: "Contact page", href: "/contact" }] };
  if (/\b(quote|rfq|quotation|order|buy|purchase)\b/.test(m) && !/[a-z0-9]+-?[0-9]{3,}/i.test(msg))
    return { text: "Happy to help. Send the part number, equipment model, quantity, condition and delivery country.", quote: true };
  if (/\b(category|categories|brand|brands|catalog)/.test(m))
    return { text: "Browse by category or brand, or search by part number.", links: [{ label: "Categories", href: "/categories" }, { label: "Brands", href: "/brands" }, { label: "Search products", href: "/products" }] };

  const cleaned = msg.replace(/[^\w\s.\-/]/g, " ").trim();
  const token = cleaned.split(/\s+/).filter((t) => /\d/.test(t))[0] || cleaned;
  if (token.length >= 3) {
    const { items } = await getCatalogProducts({ q: token, pageSize: 4 });
    if (items.length) return { text: "These listings match. Availability and fitment are confirmed by quote.", links: items.map((i) => ({ label: `${i.pn} · ${i.t}`, href: `/products/${i.s}` })), quote: true };
    const cat = (await getCatalogCategories()).find((c) => c.name.toLowerCase().includes(token.toLowerCase()));
    if (cat) return { text: `The ${cat.name} category may help.`, links: [{ label: cat.name, href: `/categories/${cat.slug}` }] };
  }
  return { text: "I could not find that in the catalogue, but it can still be sourced. Send the part number and equipment through the quote form.", quote: true };
}

export async function POST(req: Request) {
  const { message } = (await req.json().catch(() => ({}))) as { message?: string };
  if (!message || message.length > 300) return NextResponse.json({ text: "Please send a short question or a part number." }, { status: 400 });
  return NextResponse.json(await answer(message));
}
