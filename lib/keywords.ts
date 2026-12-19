/**
 * Keyword → page map. Search volumes are deliberately NOT included: they were not validated against a
 * live tool (Search Console, Ahrefs, Semrush, Google Keyword Planner). Validate before committing content.
 */
export type KwRow = { page: string; primary: string; secondary: string[]; longTail: string[]; intent: "Commercial" | "Transactional" | "Informational" | "Navigational" };
export const KEYWORD_MAP: KwRow[] = [
  { page: "/", primary: "aircraft spare parts supplier", secondary: ["aviation spare parts distributor", "turbine spare parts supplier"], longTail: ["gas turbine spare parts quotation", "aircraft engine components supplier Houston"], intent: "Commercial" },
  { page: "/products", primary: "turbine spare parts catalogue", secondary: ["aircraft engine components", "aerospace parts search"], longTail: ["search turbine part number", "aircraft part number lookup request quote"], intent: "Transactional" },
  { page: "/categories", primary: "gas turbine parts categories", secondary: ["aeroderivative turbine parts", "turbine engine components"], longTail: ["LM2500 spare parts", "LM6000 spare parts"], intent: "Commercial" },
  { page: "/categories/[slug]", primary: "{platform or component} spare parts", secondary: ["{platform} parts supplier"], longTail: ["{platform} replacement parts quote"], intent: "Commercial" },
  { page: "/brands", primary: "turbine parts by manufacturer", secondary: ["OEM equipment brands"], longTail: ["GE gas turbine parts", "Siemens turbine parts"], intent: "Navigational" },
  { page: "/brands/[slug]", primary: "{brand} spare parts", secondary: ["{brand} parts supplier"], longTail: ["{brand} part number quote"], intent: "Commercial" },
  { page: "/products/[slug]", primary: "{manufacturer} {part number}", secondary: ["{part number} supplier"], longTail: ["{part number} request quote"], intent: "Transactional" },
  { page: "/industries", primary: "turbine parts for power generation", secondary: ["oil and gas turbine spares", "marine gas turbine parts"], longTail: [], intent: "Commercial" },
  { page: "/industries/[slug]", primary: "{industry} turbine spare parts", secondary: ["{industry} gas turbine support"], longTail: [], intent: "Commercial" },
  { page: "/request-a-quote", primary: "aircraft parts RFQ", secondary: ["aerospace parts procurement", "request quote turbine parts"], longTail: ["how to request a quote for aircraft parts"], intent: "Transactional" },
  { page: "/quality-compliance", primary: "aircraft parts documentation", secondary: ["certificate of conformance aircraft parts", "8130-3 release certificate"], longTail: ["what is a certificate of conformance"], intent: "Informational" },
  { page: "/blog/how-to-write-an-rfq-for-aircraft-and-turbine-spare-parts", primary: "how to write an RFQ for aircraft parts", secondary: ["RFQ checklist aircraft spare parts"], longTail: ["information needed for turbine parts quote"], intent: "Informational" },
  { page: "/about", primary: "Valvelux Houston", secondary: ["aviation parts supplier Houston Texas"], longTail: [], intent: "Navigational" },
  { page: "/contact", primary: "contact aircraft parts supplier", secondary: ["Valvelux phone"], longTail: [], intent: "Navigational" },
  { page: "/faq", primary: "aircraft parts quote questions", secondary: ["turbine parts condition terms"], longTail: ["what does overhauled mean aircraft parts"], intent: "Informational" },
];
