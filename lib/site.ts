export const SITE = {
  name: process.env.NEXT_PUBLIC_SITE_NAME || "Valvelux",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://valvelux.com").replace(/\/$/, ""),
  email: "sales@valvelux.com",
  phone: "+1 713-766-0381",
  phoneHref: "tel:+17137660381",
  address: { street: "12436 FM 1960 Rd W Unit #1480", city: "Houston", region: "TX", postal: "77065", country: "US", countryName: "USA" },
  tagline: "Aircraft, turbine and engine spare parts, quoted to the part number",
  sitemapChunk: Number(process.env.SITEMAP_CHUNK_SIZE || 5000),
} as const;

export const abs = (path = "/") => (path === "/" ? SITE.url : `${SITE.url}${path.startsWith("/") ? path : `/${path}`}`);
export const addressLine = `${SITE.address.street}, ${SITE.address.city}, ${SITE.address.region} ${SITE.address.postal}, ${SITE.address.countryName}`;
export const EMAIL_URL = `https://mail.google.com/mail/u/0/?view=cm&fs=1&to=${SITE.email}&su=RFQ:+Spare+part+enquiry&body=Hello+Valvelux+Sales+Team`;

export const NAV = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Products" },
  { href: "/categories", label: "Categories" },
  { href: "/about", label: "About us" },
  { href: "/brands", label: "Brands" },
  { href: "/blog", label: "Blog" },
  { href: "/contact", label: "Contact" },
] as const;
