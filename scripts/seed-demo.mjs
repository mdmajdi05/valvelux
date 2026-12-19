#!/usr/bin/env node
/** DEV ONLY: writes N clearly synthetic products to data/raw/products.demo.json to load-test sharding & sitemaps.
 *  Run: node scripts/seed-demo.mjs 12000 && node scripts/shard-data.mjs --input data/raw/products.demo.json */
import fs from "node:fs";
const n = Number(process.argv[2] ?? 12000);
const cats = ["hot-stock", "turbine-parts", "gas-turbines-parts", "ge-modules", "lm2500", "bently-nevada"];
const brands = ["Various", "General Electric", "Siemens", "Rolls-Royce", "Woodward", "AMETEK", "Pratt & Whitney"];
const types = [["Turbine blade assembly", "Turbines & Turbine Components"], ["Control module", "Controls"], ["Fuel nozzle", "Fuel System"], ["Bearing assembly", "Bearings"]];
const slugify = (s) => s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const out = Array.from({ length: n }, (_, i) => {
  const b = brands[i % brands.length], c = cats[i % cats.length], [d, ty] = types[i % types.length], pn = `DEMO-${String(i + 1).padStart(6, "0")}`;
  return { id: `demo-${i}`, partNumber: pn, shortDescription: d, description: `${d}. Demo record.`, category: c, categorySlug: c, manufacturer: b,
    condition: "Overhauled", slug: `${slugify(b)}-${pn.toLowerCase()}`, type: ty, displayTitle: d, updatedAt: "2026-04-18T10:13:13.828Z", crossReferences: [], specifications: {}, tags: [] };
});
fs.writeFileSync("data/raw/products.demo.json", JSON.stringify(out));
console.log(`wrote ${n} synthetic products`);
