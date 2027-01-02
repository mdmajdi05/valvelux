"use client";
import Link from "next/link";
import { Wrench } from "lucide-react";
import QuoteButton from "@/components/QuoteButton";
import { productAppearance } from "@/lib/productIcon";
import { SITE } from "@/lib/site";

export type SlimRow = { s: string; pn: string; t: string; c: string; tc?: string[]; b: string; bs: string; ty: string; cd: string; u: string };

/** Client twin of <ProductCard/> (used by the live search results). Keep markup in sync with components/ui.tsx. */
export function ProductCardClient({ p }: { p: SlimRow }) {
  const { icon: PartIcon, ink, soft } = productAppearance(`${p.t} ${p.ty} ${p.c} ${(p.tc ?? []).join(" ")}`);
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-lg border border-line bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-blue/40 hover:shadow-xl hover:shadow-navy-900/10">
      <span aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: ink }} />
      <div className="flex items-start gap-3 border-b border-line/80 px-4 pb-3.5 pt-4">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-md ring-1 ring-inset ring-black/5 transition-transform duration-200 group-hover:scale-105" style={{ color: ink, backgroundColor: soft }}>
          <PartIcon size={22} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="mono truncate text-[13px] font-bold leading-5 text-ink" title={p.pn}>{p.pn}</p>
          {p.ty && <p className="mt-0.5 truncate text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-soft" title={p.ty}>{p.ty}</p>}
        </div>
      </div>
      <div className="flex flex-1 flex-col px-4 pb-4 pt-3.5">
        <h3 className="min-h-10 text-sm font-semibold leading-5">
          <Link href={`/products/${p.s}`} className="line-clamp-2 decoration-2 underline-offset-2 group-hover:text-blue group-hover:underline">{p.t}</Link>
        </h3>
        <dl className="mt-3 grid grid-cols-2 gap-2">
          <div className="min-w-0 rounded-md bg-mist px-2.5 py-2">
            <dt className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-soft">Brand</dt>
            <dd className="mt-0.5 truncate text-xs font-semibold text-ink" title={p.b}>{p.b}</dd>
          </div>
          {p.cd && (
            <div className="min-w-0 rounded-md bg-mist px-2.5 py-2">
              <dt className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-soft">Condition</dt>
              <dd className="mt-0.5 truncate text-xs font-semibold text-ink" title={p.cd}>{p.cd}</dd>
            </div>
          )}
        </dl>
        <div className="mt-auto flex gap-2 pt-4">
          <Link href={`/products/${p.s}`} className="btn btn-ghost flex-1 px-3! py-2! text-sm">Details</Link>
          <QuoteButton className="btn btn-primary flex-1 px-3! py-2! text-sm" label="Quote" ctx={{ product: p.t, partNumber: p.pn, manufacturer: p.b, url: `${SITE.url}/products/${p.s}` }} />
        </div>
      </div>
    </article>
  );
}
export { Wrench };
