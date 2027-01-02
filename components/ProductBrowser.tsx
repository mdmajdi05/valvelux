"use client";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Search, Package, SlidersHorizontal, X } from "lucide-react";
import { ProductCardClient, type SlimRow } from "@/components/ProductCardClient";
import QuoteButton from "@/components/QuoteButton";


type Opt = { slug: string; name: string };
type State = { q: string; categories: string[]; brands: string[]; page: number };
type Result = { items: SlimRow[]; hasMore: boolean; source?: "api" | "fallback" };

function FilterChecklist({ legend, options, selected, onToggle, onClear, searchPlaceholder }: {
  legend: string; options: Opt[]; selected: string[]; onToggle: (slug: string) => void; onClear: () => void; searchPlaceholder: string;
}) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query.trim().toLowerCase());
  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const maxVisible = 120;

  const matched = useMemo(() => {
    if (!deferredQuery) return options;
    return options.filter((option) => `${option.name} ${option.slug}`.toLowerCase().includes(deferredQuery));
  }, [options, deferredQuery]);

  const visible = useMemo(() => {
    const limit = deferredQuery ? 200 : maxVisible;
    if (deferredQuery) return matched.slice(0, limit);
    const pinned = options.filter((option) => selectedSet.has(option.slug));
    const rest = options.filter((option) => !selectedSet.has(option.slug));
    return [...pinned, ...rest].slice(0, limit);
  }, [options, matched, deferredQuery, selectedSet]);

  const hidden = Math.max(0, matched.length - visible.length);

  return (
    <fieldset className="min-w-0 rounded-md border border-line bg-mist/40 p-3">
      <legend className="sr-only">{legend}</legend>
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-bold text-ink">
          {legend}
          <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-ink-soft ring-1 ring-inset ring-line">
            {selected.length > 0 ? `${selected.length} selected` : `All ${options.length.toLocaleString()}`}
          </span>
        </p>
        {selected.length > 0 && (
          <button type="button" onClick={onClear} className="text-xs font-semibold text-blue underline underline-offset-2 hover:text-blue-700">Clear</button>
        )}
      </div>
      <div className="relative mt-2">
        <Search size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-soft" aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
          className="field py-1.5! pl-3! pr-8! text-xs!"
        />
      </div>
      <ul className="mt-2 max-h-48 space-y-0.5 overflow-y-auto pr-1" aria-label={`${legend} options`}>
        {visible.length === 0 ? (
          <li className="px-2 py-3 text-xs text-ink-soft">No {legend.toLowerCase()} match that search.</li>
        ) : (
          visible.map((option) => {
            const checked = selectedSet.has(option.slug);
            return (
              <li key={option.slug}>
                <label className={`flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs transition-colors hover:bg-white ${checked ? "bg-white shadow-sm ring-1 ring-inset ring-line" : ""}`}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggle(option.slug)}
                    className="h-4 w-4 shrink-0 cursor-pointer accent-blue"
                  />
                  <span className="truncate font-medium text-ink" title={option.name}>{option.name}</span>
                </label>
              </li>
            );
          })
        )}
      </ul>
      {hidden > 0 && (
        <p className="mt-1.5 text-[11px] leading-4 text-ink-soft">
          {deferredQuery
            ? `Showing first ${visible.length} of ${matched.length} matches — refine your search.`
            : `Showing ${visible.length} of ${options.length.toLocaleString()} — type above to search all ${legend.toLowerCase()}.`}
        </p>
      )}
    </fieldset>
  );
}

export default function ProductBrowser({ categories, brands, lockCategory, lockBrand, initial, initialState, syncUrl }: {
  categories: Opt[]; brands: Opt[]; lockCategory?: string; lockBrand?: string; initial: Result; initialState: State; syncUrl?: boolean;
}) {
  const normalize = (state: State): State => ({
    ...state,
    categories: lockCategory ? [lockCategory] : [...new Set(state.categories.filter(Boolean))].sort(),
    brands: lockBrand ? [lockBrand] : [...new Set(state.brands.filter(Boolean))].sort(),
  });
  const baseState = normalize(initialState);
  const [s, setS] = useState<State>(() => baseState);
  const [typed, setTyped] = useState(s.q);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    const next = typed.trim();
    if (next === s.q) return;
    const t = setTimeout(() => setS((p) => (p.q === next ? p : { ...p, q: next, page: 1 })), 300);
    return () => clearTimeout(t);
  }, [typed, s.q]);
  useEffect(() => {
    if (!syncUrl) return;
    const sp = new URLSearchParams();
    if (s.q) sp.set("q", s.q);
    if (s.categories.length) sp.set("category", s.categories.join(","));
    if (s.brands.length) sp.set("brand", s.brands.join(","));
    if (s.page > 1) sp.set("page", String(s.page));
    window.history.replaceState(null, "", sp.size ? `?${sp}` : window.location.pathname);
  }, [s, syncUrl]);

  const isInitial = JSON.stringify(s) === JSON.stringify(baseState);
  const { data, isFetching, isError, refetch } = useQuery<Result>({
    queryKey: ["products", s],
    queryFn: async () => {
      const sp = new URLSearchParams({ q: s.q, page: String(s.page) });
      if (s.categories.length) sp.set("category", s.categories.join(","));
      if (s.brands.length) sp.set("brand", s.brands.join(","));
      const r = await fetch(`/api/products?${sp}`);
      if (!r.ok) throw new Error("fail");
      return r.json();
    },
    initialData: isInitial ? initial : undefined,
    placeholderData: keepPreviousData,
  });
  const items = data?.items ?? [];
  const filtered = !!(s.q || (!lockCategory && s.categories.length) || (!lockBrand && s.brands.length));

  const categoryNames = useMemo(() => new Map(categories.map((c) => [c.slug, c.name])), [categories]);
  const brandNames = useMemo(() => new Map(brands.map((b) => [b.slug, b.name])), [brands]);

  const toggle = (key: "categories" | "brands", value: string) => {
    setS((prev) => {
      const current = prev[key];
      const next = current.includes(value) ? current.filter((item) => item !== value) : [...current, value].sort();
      return { ...prev, [key]: next, page: 1 };
    });
  };

  const clearAll = () => {
    setTyped("");
    setS({ q: "", categories: lockCategory ? [lockCategory] : [], brands: lockBrand ? [lockBrand] : [], page: 1 });
  };

  const activeChips = [
    ...(s.q ? [{ key: "q", label: `“${s.q}”`, remove: () => { setTyped(""); setS((prev) => ({ ...prev, q: "", page: 1 })); } }] : []),
    ...(!lockCategory ? s.categories.map((slug) => ({ key: `c-${slug}`, label: categoryNames.get(slug) ?? slug, remove: () => toggle("categories", slug) })) : []),
    ...(!lockBrand ? s.brands.map((slug) => ({ key: `b-${slug}`, label: brandNames.get(slug) ?? slug, remove: () => toggle("brands", slug) })) : []),
  ];
  const activeFilterCount = s.categories.length + s.brands.length + (s.q ? 1 : 0);

  return (
    <div className="grid gap-6 lg:grid-cols-[19rem_minmax(0,1fr)] lg:items-start">
      <div className="lg:sticky lg:top-28">
        <button
          type="button"
          onClick={() => setFiltersOpen((open) => !open)}
          aria-expanded={filtersOpen}
          aria-controls="product-filters"
          className="btn btn-ghost flex w-full items-center justify-between lg:hidden"
        >
          <span className="flex items-center gap-2"><SlidersHorizontal size={16} aria-hidden />Filters</span>
          <span className="text-xs font-semibold text-ink-soft">
            {activeFilterCount > 0 ? `${activeFilterCount} active` : filtersOpen ? "Hide" : "Show"}
          </span>
        </button>

        <form
          id="product-filters"
          role="search"
          onSubmit={(e) => e.preventDefault()}
          className={`${filtersOpen ? "block" : "hidden"} mt-3 overflow-hidden rounded-lg border border-line bg-white shadow-sm lg:mt-0 lg:block lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto`}
        >
          <div className="flex items-center justify-between gap-2 border-b border-line bg-mist/70 px-4 py-3">
            <p className="flex items-center gap-2 text-sm font-bold text-ink"><SlidersHorizontal size={16} className="text-blue" aria-hidden />Filter products</p>
            {filtered && (
              <button type="button" onClick={clearAll} className="text-xs font-semibold text-blue underline underline-offset-2 hover:text-blue-700">Clear all</button>
            )}
          </div>
          <div className="space-y-4 p-4">
            <div>
              <label htmlFor="pq" className="label">Search</label>
              <div className="relative">
                <Search size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft" aria-hidden />
                <input id="pq" type="search" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Part number, name or brand" className="field pr-9 text-sm" />
              </div>
            </div>
            {!lockCategory && (
              <FilterChecklist
                legend="Categories"
                options={categories}
                selected={s.categories}
                onToggle={(slug) => toggle("categories", slug)}
                onClear={() => setS((prev) => ({ ...prev, categories: [], page: 1 }))}
                searchPlaceholder="Search categories"
              />
            )}
            {!lockBrand && (
              <FilterChecklist
                legend="Brands"
                options={brands}
                selected={s.brands}
                onToggle={(slug) => toggle("brands", slug)}
                onClear={() => setS((prev) => ({ ...prev, brands: [], page: 1 }))}
                searchPlaceholder="Search brands"
              />
            )}
          </div>
        </form>
      </div>

      <div className="min-w-0">
        <div aria-live="polite" aria-busy={isFetching}>
          {data?.source === "fallback" && <p className="mb-4 text-xs text-ink-soft">Showing the local backup catalog because the external catalog API is unavailable or not configured.</p>}

          {activeChips.length > 0 && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.remove}
                  className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-ink shadow-sm transition hover:border-blue/40 hover:text-blue"
                  aria-label={`Remove filter ${chip.label}`}
                >
                  <span className="truncate">{chip.label}</span>
                  <X size={13} aria-hidden />
                </button>
              ))}
            </div>
          )}

          {isError ? (
            <p className="border border-red-200 bg-red-50 p-4 text-sm">Search failed. <button className="font-semibold underline" onClick={() => refetch()}>Try again</button></p>
          ) : items.length === 0 && !isFetching ? (
            s.q ? (
              <div className="mx-auto max-w-sm">

                <article className="plate flex flex-col items-center p-6 text-center">
                  <span className="flex h-16 w-16 items-center justify-center rounded-xl bg-mist text-blue" aria-hidden>
                    <Package size={32} />
                  </span>
                  <h3 className="mono mt-4 max-w-full wrap-break-word text-lg font-bold text-ink">{s.q}</h3>
                  <span className="mt-3 inline-flex items-center rounded-full border border-amber/30 bg-amber/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-amber-600">
                    Available on request
                  </span>
                  <QuoteButton label="Request for Quote" ctx={{ partNumber: s.q }} className="btn btn-primary mt-5 w-full" />
                </article>
              </div>
            ) : (
              <div className="plate p-6">
                <h3 className="text-lg font-bold">No listing matches those filters</h3>
                <p className="mt-2 max-w-prose text-sm leading-6">
                  The catalogue is a reference list, and parts that are not listed can still be sourced. Send the part number and equipment and sales will confirm.
                </p>
                <div className="mt-4"><QuoteButton /></div>
              </div>
            )
          ) : (
            <>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-ink">{isFetching ? "Updating listings…" : "Part listings"}</p>
                <p className="text-sm text-ink-soft">Page {s.page}</p>
              </div>
              <ul className={`grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-3 ${isFetching ? "opacity-60" : ""}`}>
                {items.map((p) => <li key={p.s} className="h-full"><ProductCardClient p={p} /></li>)}
              </ul>
            </>
          )}
        </div>

        {(s.page > 1 || data?.hasMore) && (
          <nav aria-label="Pagination" className="mt-8 flex items-center justify-between gap-3 rounded-lg border border-line bg-white px-4 py-3 shadow-sm">
            <button className="btn btn-ghost" disabled={s.page <= 1} onClick={() => { setS({ ...s, page: s.page - 1 }); window.scrollTo({ top: 0 }); }}>Previous</button>
            <span className="text-sm text-ink-soft">Page {s.page}</span>
            <button className="btn btn-ghost" disabled={!data?.hasMore} onClick={() => { setS({ ...s, page: s.page + 1 }); window.scrollTo({ top: 0 }); }}>Next</button>
          </nav>
        )}
      </div>
    </div>
  );
}
