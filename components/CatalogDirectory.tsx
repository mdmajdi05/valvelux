"use client";
import { useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { CategoryCard } from "@/components/ui";
import type { Category } from "@/lib/data";
import { BRAND_PAGE_SIZE } from "@/lib/utils";

function matchesQuery(value: string, query: string) {
  return value.toLowerCase().includes(query);
}

export function CategoryDirectory({ categories }: { categories: Category[] }) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("");
  const deferredQuery = useDeferredValue(query.trim().toLowerCase());

  const groups = useMemo(() => [...new Set(categories.map((category) => category.group))], [categories]);
  const filtered = useMemo(() => categories.filter((category) => {
    if (group && category.group !== group) return false;
    if (!deferredQuery) return true;
    return matchesQuery(`${category.name} ${category.slug} ${category.description} ${category.group}`, deferredQuery);
  }), [categories, group, deferredQuery]);
  const visibleGroups = useMemo(() => [...new Set(filtered.map((category) => category.group))], [filtered]);

  return (
    <div className="container-x py-12">
      <form role="search" onSubmit={(event) => event.preventDefault()} className="mb-10 grid gap-3 border border-line bg-mist p-4 md:grid-cols-[2fr_1fr_auto]">
        <div>
          <label htmlFor="category-filter" className="label">Filter categories</label>
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft" aria-hidden />
            <input id="category-filter" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search category name, type or platform" className="field pr-10" />
          </div>
        </div>
        <div>
          <label htmlFor="category-group" className="label">Category group</label>
          <select id="category-group" className="field" value={group} onChange={(event) => setGroup(event.target.value)}>
            <option value="">All groups</option>
            {groups.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </div>
        {(query || group) && (
          <div className="flex items-end">
            <button type="button" className="btn btn-ghost" onClick={() => { setQuery(""); setGroup(""); }}>
              <X size={15} aria-hidden /> Clear
            </button>
          </div>
        )}
      </form>

      <p className="mb-6 text-sm text-ink-soft" aria-live="polite">
        Showing {filtered.length} of {categories.length} categories
      </p>

      {visibleGroups.length === 0 ? (
        <div className="plate p-6">
          <h2 className="text-lg font-bold">No categories match this filter</h2>
          <p className="mt-2 text-sm leading-6">Try a different category name or clear the filters.</p>
        </div>
      ) : (
        <div className="space-y-12">
          {visibleGroups.map((name) => (
            <section key={name} aria-labelledby={`g-${name.replace(/\W+/g, "")}`}>
              <h2 id={`g-${name.replace(/\W+/g, "")}`} className="text-2xl font-bold">{name}</h2>
              <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.filter((category) => category.group === name).map((category) => (
                  <li key={category.slug}><CategoryCard c={category} /></li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

export function BrandDirectory({ brands, initialPage = 1 }: { brands: { slug: string; name: string }[]; initialPage?: number }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(Math.max(1, Math.floor(initialPage)));
  const deferredQuery = useDeferredValue(query.trim().toLowerCase());
  const filtered = useMemo(
    () => brands.filter((brand) => !deferredQuery || matchesQuery(`${brand.name} ${brand.slug}`, deferredQuery)),
    [brands, deferredQuery],
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / BRAND_PAGE_SIZE));
  const currentPage = Math.min(Math.max(page, 1), totalPages);
  const start = (currentPage - 1) * BRAND_PAGE_SIZE;
  const visible = filtered.slice(start, start + BRAND_PAGE_SIZE);
  const end = Math.min(start + BRAND_PAGE_SIZE, filtered.length);

  const syncPageUrl = (next: number) => {
    const url = new URL(window.location.href);
    if (next > 1) url.searchParams.set("page", String(next));
    else url.searchParams.delete("page");
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  };

  const goToPage = (next: number) => {
    const target = Math.min(Math.max(next, 1), totalPages);
    setPage(target);
    syncPageUrl(target);
    window.scrollTo({ top: 0 });
  };

  const updateQuery = (value: string) => {
    setQuery(value);
    if (page !== 1) {
      setPage(1);
      syncPageUrl(1);
    }
  };

  return (
    <div className="container-x py-12">
      <form role="search" onSubmit={(event) => event.preventDefault()} className="mb-6 border border-line bg-mist p-4">
        <label htmlFor="brand-filter" className="label">Filter brands</label>
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft" aria-hidden />
          <input id="brand-filter" type="search" value={query} onChange={(event) => updateQuery(event.target.value)} placeholder="Search brand or manufacturer" className="field pr-10" />
        </div>
        {query && (
          <button type="button" className="btn btn-ghost mt-3" onClick={() => updateQuery("")}>
            <X size={15} aria-hidden /> Clear
          </button>
        )}
      </form>

      <p className="mb-5 text-sm text-ink-soft" aria-live="polite">
        {filtered.length === 0
          ? `Showing 0 of 0 brands${deferredQuery ? ` matching your search (${brands.length} total)` : ""}`
          : `Showing ${start + 1}–${end} of ${filtered.length} brands${deferredQuery ? ` matching your search (${brands.length} total)` : ""}`}
      </p>

      {filtered.length === 0 ? (
        <div className="plate p-6">
          <h2 className="text-lg font-bold">No brands match this filter</h2>
          <p className="mt-2 text-sm leading-6">Try a different brand or manufacturer name.</p>
        </div>
      ) : (
        <>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <li className="sr-only">Brand list</li>
            {visible.map((brand) => (
              <li key={brand.slug}>
                <Link href={`/brands/${brand.slug}`} className="plate block h-full p-4 hover:bg-mist">
                  <span className="block text-base font-semibold">{brand.name}</span>
                </Link>
              </li>
            ))}
          </ul>

          {totalPages > 1 && (
            <nav aria-label="Brand pages" className="mt-8 flex items-center justify-between gap-3">
              <button type="button" className="btn btn-ghost" disabled={currentPage <= 1} onClick={() => goToPage(currentPage - 1)}>Previous</button>
              <span className="text-sm text-ink-soft">Page {currentPage} of {totalPages}</span>
              <button type="button" className="btn btn-ghost" disabled={currentPage >= totalPages} onClick={() => goToPage(currentPage + 1)}>Next</button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
