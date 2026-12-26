#!/usr/bin/env node
/**
 * Keep the 20,000 catalog records belonging to the highest-volume categories and brands,
 * trim related taxonomy files, then rebuild data/generated from the reduced raw catalog.
 * Run with --apply to write changes; without it, the script only reports the selection.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = process.cwd();
const rawDir = path.join(root, "data", "raw");
const limit = Number(process.env.CATALOG_PRODUCT_LIMIT ?? 20_000);
const apply = process.argv.includes("--apply");

if (!Number.isInteger(limit) || limit < 1) throw new Error("CATALOG_PRODUCT_LIMIT must be a positive integer");

const read = (name) => JSON.parse(fs.readFileSync(path.join(rawDir, name), "utf8"));
const slugify = (value) => String(value ?? "").toLowerCase().normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const products = read("products.json");
const rawCategories = read("categories.json");
const siteCategories = read("site-categories.json");
const rawBrands = read("brands.json");

const categoryCounts = new Map();
const brandCounts = new Map();
const uniqueProducts = [];
const seenSlugs = new Set();
for (const product of products) {
    const slug = product.slug || slugify(`${product.manufacturer}-${product.partNumber}`);
    if (!slug || seenSlugs.has(slug)) continue;
    seenSlugs.add(slug);
    const category = String(product.categorySlug ?? product.category ?? "");
    const brand = slugify(product.manufacturer || "Various");
    uniqueProducts.push({ product, slug, category, brand });
    if (category) categoryCounts.set(category, (categoryCounts.get(category) ?? 0) + 1);
    brandCounts.set(brand, (brandCounts.get(brand) ?? 0) + 1);
}

const topCategories = new Set([...categoryCounts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5).map(([slug]) => slug));
const topBrands = new Set([...brandCounts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 25).map(([slug]) => slug));
const preferredByCategory = new Map();
for (const row of uniqueProducts) {
    if (!topCategories.has(row.category) || !topBrands.has(row.brand)) continue;
    const group = preferredByCategory.get(row.category) ?? [];
    group.push(row);
    preferredByCategory.set(row.category, group);
}

const preferredCount = [...preferredByCategory.values()].reduce((total, rows) => total + rows.length, 0);
const initialBudget = Math.min(limit, preferredCount);
const categoryGroups = [...preferredByCategory].map(([slug, rows]) => ({ slug, rows, quota: 0, remainder: 0 }));
if (preferredCount > 0) {
    let assigned = 0;
    for (const group of categoryGroups) {
        const exactQuota = initialBudget * group.rows.length / preferredCount;
        group.quota = Math.floor(exactQuota);
        group.remainder = exactQuota - group.quota;
        assigned += group.quota;
    }
    categoryGroups.sort((a, b) => b.remainder - a.remainder || a.slug.localeCompare(b.slug));
    for (let i = 0; assigned < initialBudget; i++, assigned++) categoryGroups[i % categoryGroups.length].quota++;
}

const selected = [];
const selectedSlugs = new Set();
for (const group of categoryGroups) {
    group.rows.sort((a, b) => (brandCounts.get(b.brand) ?? 0) - (brandCounts.get(a.brand) ?? 0) || a.slug.localeCompare(b.slug));
    for (const row of group.rows.slice(0, group.quota)) {
        selected.push(row);
        selectedSlugs.add(row.slug);
    }
}
if (selected.length < limit) {
    const additional = uniqueProducts
        .filter(({ category, brand, slug }) => !selectedSlugs.has(slug) && (topCategories.has(category) || topBrands.has(brand)))
        .sort((a, b) => {
            const scoreA = Number(topCategories.has(a.category)) + Number(topBrands.has(a.brand));
            const scoreB = Number(topCategories.has(b.category)) + Number(topBrands.has(b.brand));
            return scoreB - scoreA
                || (categoryCounts.get(b.category) ?? 0) - (categoryCounts.get(a.category) ?? 0)
                || (brandCounts.get(b.brand) ?? 0) - (brandCounts.get(a.brand) ?? 0)
                || a.slug.localeCompare(b.slug);
        });
    selected.push(...additional.slice(0, limit - selected.length));
}
const retained = selected.slice(0, limit);

if (retained.length !== Math.min(limit, uniqueProducts.filter(({ category, brand }) => topCategories.has(category) || topBrands.has(brand)).length)) {
    throw new Error("Unexpected retained product count; refusing to write catalog files");
}

const retainedCategorySlugs = new Set(retained.map(({ category }) => category).filter(Boolean));
const retainedBrandCounts = new Map();
const retainedAppCounts = new Map();
const retainedFscCounts = new Map();
const retainedFsgCounts = new Map();
const retainedCategoryCounts = new Map();
for (const { product, brand, category } of retained) {
    const brandInfo = retainedBrandCounts.get(brand) ?? { count: 0, name: product.manufacturer || "Various" };
    brandInfo.count++;
    retainedBrandCounts.set(brand, brandInfo);
    for (const app of Array.isArray(product.apps) ? product.apps : []) {
        const counts = retainedAppCounts.get(brand) ?? new Map();
        counts.set(app, (counts.get(app) ?? 0) + 1);
        retainedAppCounts.set(brand, counts);
    }
    const fsc = String(product.fsc ?? "");
    const fsg = String(product.fsg ?? "");
    if (fsc) retainedFscCounts.set(fsc, (retainedFscCounts.get(fsc) ?? 0) + 1);
    if (fsg) retainedFsgCounts.set(fsg, (retainedFsgCounts.get(fsg) ?? 0) + 1);
    if (category) retainedCategoryCounts.set(category, (retainedCategoryCounts.get(category) ?? 0) + 1);
}
const retainedBrandSlugs = new Set(retainedBrandCounts.keys());
const retainedBrandNames = new Set();
for (const brand of rawBrands) {
    const aliases = [brand.name, brand.slug, ...(Array.isArray(brand.aliases) ? brand.aliases : [])].map(slugify);
    if (aliases.some((alias) => retainedBrandSlugs.has(alias))) {
        for (const alias of aliases) retainedBrandNames.add(alias);
    }
}
const retainedSiteCategorySlugs = new Set();
const siteCategoryCounts = new Map();
for (const category of siteCategories) {
    const relevantSlugs = (category.categorySlugs ?? []).filter((slug) => retainedCategorySlugs.has(slug));
    const productCount = retained.reduce((count, row) => count + Number(relevantSlugs.includes(row.category)), 0);
    if (productCount) {
        retainedSiteCategorySlugs.add(category.slug);
        siteCategoryCounts.set(category.slug, productCount);
    }
}

const categories = {
    ...rawCategories,
    fsgCategories: (rawCategories.fsgCategories ?? [])
        .map((item) => ({ ...item, partCount: retainedFscCounts.get(String(item.fsc ?? "")) ?? retainedFsgCounts.get(String(item.fsg ?? "")) ?? 0 }))
        .filter((item) => item.partCount > 0),
    productCategories: [...new Map((rawCategories.productCategories ?? [])
        .filter((item) => retainedCategorySlugs.has(item.slug))
        .map((item) => [item.slug, { ...item, partCount: retainedCategoryCounts.get(item.slug) ?? 0 }])).values()],
    partCategories: (rawCategories.partCategories ?? []).filter((item) => retainedBrandNames.has(slugify(item.manufacturer))),
    industries: (rawCategories.industries ?? [])
        .map((item) => ({
            ...item,
            categorySlugs: (item.categorySlugs ?? []).filter((slug) => retainedCategorySlugs.has(slug)),
            platformSlugs: (item.platformSlugs ?? []).filter((slug) => retainedSiteCategorySlugs.has(slug)),
        }))
        .filter((item) => item.categorySlugs.length || item.platformSlugs.length),
};

const trimmedSiteCategories = siteCategories
    .filter((category) => retainedSiteCategorySlugs.has(category.slug))
    .map((category) => ({
        ...category,
        categorySlugs: (category.categorySlugs ?? []).filter((slug) => retainedCategorySlugs.has(slug)),
        partCount: siteCategoryCounts.get(category.slug) ?? 0,
    }));

const trimmedBrands = rawBrands
    .filter((brand) => retainedBrandSlugs.has(slugify(brand.name)) || retainedBrandSlugs.has(slugify(brand.slug)))
    .map((brand) => {
        const brandSlug = retainedBrandSlugs.has(slugify(brand.name)) ? slugify(brand.name) : slugify(brand.slug);
        const counts = retainedBrandCounts.get(brandSlug);
        const appCounts = Object.fromEntries(retainedAppCounts.get(brandSlug) ?? []);
        return {
            ...brand,
            count: counts?.count ?? 0,
            appCounts,
            apps: Object.keys(appCounts),
        };
    })
    .filter((brand) => brand.count > 0)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

const summary = {
    originalProducts: products.length,
    uniqueProducts: uniqueProducts.length,
    retainedProducts: retained.length,
    retainedCategories: retainedCategorySlugs.size,
    retainedBrands: retainedBrandSlugs.size,
    categoryCounts: [...retainedCategoryCounts].sort((a, b) => b[1] - a[1]),
    brandCounts: [...retainedBrandCounts].sort((a, b) => b[1].count - a[1].count).slice(0, 25)
        .map(([slug, value]) => ({ slug, ...value })),
    apply,
};
console.log(JSON.stringify(summary, null, 2));
if (!apply) {
    console.log("Dry run only. Re-run with --apply to trim raw data and regenerate shards.");
    process.exit(0);
}

const outputs = new Map([
    ["products.json", retained.map(({ product }) => product)],
    ["categories.json", categories],
    ["site-categories.json", trimmedSiteCategories],
    ["brands.json", trimmedBrands],
]);
const stagedFiles = [];
try {
    for (const [name, value] of outputs) {
        const target = path.join(rawDir, name);
        const staged = `${target}.${process.pid}.tmp`;
        fs.writeFileSync(staged, `${JSON.stringify(value, null, 2)}\n`);
        stagedFiles.push([staged, target]);
    }
    for (const [staged, target] of stagedFiles) fs.renameSync(staged, target);
    execFileSync(process.execPath, [path.join(root, "scripts", "shard-data.mjs")], { cwd: root, stdio: "inherit" });
} catch (error) {
    for (const [staged] of stagedFiles) fs.rmSync(staged, { force: true });
    throw error;
}
