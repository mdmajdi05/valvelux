import { SITE, abs, addressLine } from "@/lib/site";
import { getIndustries, getPosts } from "@/lib/data";
import { getCatalogBrands, getCatalogCategories } from "@/lib/catalog";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  const [categories, brands] = await Promise.all([getCatalogCategories(), getCatalogBrands()]);
  const L = (name: string, path: string, note?: string) => `- [${name}](${abs(path)})${note ? `: ${note}` : ""}`;
  const body = [
    `# ${SITE.name}`, "",
    `> ${SITE.name} is a Houston, Texas supplier of aircraft, gas turbine and engine spare parts. The website is a catalogue and quotation channel for B2B buyers (operators, MRO shops, power plants). It has no online checkout or published prices: availability, condition, documentation and pricing are confirmed in a written quotation.`, "",
    "Manufacturer and brand names identify the equipment a part relates to. They do not state an authorised distributor relationship.", "",
    "## Company", L("About", "/about"), L("Quality and compliance", "/quality-compliance"), L("Industries", "/industries"), L("FAQ", "/faq"), "",
    "## Catalogue", L("Product search", "/products", "search by part number, name, brand"), L("Categories", "/categories"), L("Brands", "/brands"),
    ...categories.slice(0, 12).map((c) => L(c.name, `/categories/${c.slug}`, c.description.slice(0, 110))), "",
    "## Industries", ...getIndustries().map((i) => L(i.name, `/industries/${i.slug}`)), "",
    "## Resources", L("Blog", "/blog"), ...getPosts().map((p) => L(p.title, `/blog/${p.slug}`)), "",
    "## Contact", `- Address: ${addressLine}`, `- Phone: ${SITE.phone}`, `- Email: ${SITE.email}`, L("Request a quote", "/request-a-quote"), "",
    "## Optional", L("XML sitemap", "/sitemap.xml"), L("HTML sitemap", "/sitemap-html"), `- Brands listed: ${brands.length}`, "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
