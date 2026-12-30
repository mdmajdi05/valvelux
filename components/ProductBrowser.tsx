"use client";
import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Search, Package } from "lucide-react";
import { ProductCardClient, type SlimRow } from "@/components/ProductCardClient";
import QuoteButton from "@/components/QuoteButton";


type Opt = { slug: string; name: string };
type State = { q: string; category: string; brand: string; page: number };
type Result = { items: SlimRow[]; hasMore: boolean; source?: "api" | "fallback" };

export default function ProductBrowser({ categories, brands, lockCategory, lockBrand, initial, initialState, syncUrl }: {
  categories: Opt[]; brands: Opt[]; lockCategory?: string; lockBrand?: string; initial: Result; initialState: State; syncUrl?: boolean;
}) {
  const [s, setS] = useState<State>({ ...initialState, category: lockCategory ?? initialState.category, brand: lockBrand ?? initialState.brand });
  const [typed, setTyped] = useState(s.q);

  useEffect(() => {
    const next = typed.trim();
    if (next === s.q) return;
    const t = setTimeout(() => setS((p) => (p.q === next ? p : { ...p, q: next, page: 1 })), 300);
    return () => clearTimeout(t);
  }, [typed, s.q]);
  useEffect(() => {
    if (!syncUrl) return;
    const sp = new URLSearchParams();
    if (s.q) sp.set("q", s.q); if (s.category) sp.set("category", s.category); if (s.brand) sp.set("brand", s.brand); if (s.page > 1) sp.set("page", String(s.page));
    window.history.replaceState(null, "", sp.size ? `?${sp}` : window.location.pathname);
  }, [s, syncUrl]);

  const isInitial = JSON.stringify(s) === JSON.stringify({ ...initialState, category: lockCategory ?? initialState.category, brand: lockBrand ?? initialState.brand });
  const { data, isFetching, isError, refetch } = useQuery<Result>({
    queryKey: ["products", s],
    queryFn: async () => { const sp = new URLSearchParams({ q: s.q, category: s.category, brand: s.brand, page: String(s.page) }); const r = await fetch(`/api/products?${sp}`); if (!r.ok) throw new Error("fail"); return r.json(); },
    initialData: isInitial ? initial : undefined,
    placeholderData: keepPreviousData,
  });
  const items = data?.items ?? [];
  const filtered = !!(s.q || (!lockCategory && s.category) || (!lockBrand && s.brand));

  return (
    <div>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="grid gap-3 border border-line bg-mist p-4 md:grid-cols-[2fr_1fr_1fr_auto]">
        <div><label htmlFor="pq" className="label">Search part number, name or brand</label>
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft" aria-hidden />
            <input id="pq" type="search" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="e.g. HOT-8473F or turbine blade" className="field pr-10" />
          </div></div>
        {!lockCategory && <div><label htmlFor="pc" className="label">Category</label><select id="pc" className="field" value={s.category} onChange={(e) => setS({ ...s, category: e.target.value, page: 1 })}><option value="">All categories</option>{categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></div>}
        {!lockBrand && <div><label htmlFor="pb" className="label">Brand</label><select id="pb" className="field" value={s.brand} onChange={(e) => setS({ ...s, brand: e.target.value, page: 1 })}><option value="">All brands</option>{brands.map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}</select></div>}
        {filtered && <div className="flex items-end"><button type="button" className="btn btn-ghost" onClick={() => { setTyped(""); setS({ q: "", category: lockCategory ?? "", brand: lockBrand ?? "", page: 1 }); }}>Clear</button></div>}
      </form>

      <div className="mt-6" aria-live="polite" aria-busy={isFetching}>
        {data?.source === "fallback" && <p className="mb-4 text-xs text-ink-soft">Showing the local backup catalog because the external catalog API is unavailable or not configured.</p>}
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
          <ul className={`grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${isFetching ? "opacity-60" : ""}`}>{items.map((p) => <li key={p.s} className="h-full"><ProductCardClient p={p} /></li>)}</ul>
        )}
      </div>

      {(s.page > 1 || data?.hasMore) && (
        <nav aria-label="Pagination" className="mt-8 flex items-center justify-between">
          <button className="btn btn-ghost" disabled={s.page <= 1} onClick={() => { setS({ ...s, page: s.page - 1 }); window.scrollTo({ top: 0 }); }}>Previous</button>
          <span className="text-sm text-ink-soft">Page {s.page}</span>
          <button className="btn btn-ghost" disabled={!data?.hasMore} onClick={() => { setS({ ...s, page: s.page + 1 }); window.scrollTo({ top: 0 }); }}>Next</button>
        </nav>
      )}
    </div>
  );
}
