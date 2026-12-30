"use client";
import Link from "next/link";
import { Wrench } from "lucide-react";
import QuoteButton from "@/components/QuoteButton";
import { ProductIconClient } from "@/components/ProductIconClient";
import { SITE } from "@/lib/site";

export type SlimRow = { s: string; pn: string; t: string; c: string; b: string; bs: string; ty: string; cd: string; u: string };

/** Client twin of <ProductCard/> (used by the live search results). Keep markup in sync with components/ui.tsx. */
export function ProductCardClient({ p }: { p: SlimRow }) {
  return (
    <article className="plate flex h-full flex-col p-4">
      <div className="flex items-start gap-3">
        <div className="grid h-12 w-12 shrink-0 place-items-center bg-mist text-blue"><ProductIconClient text={`${p.t} ${p.ty}`} /></div>
        <div className="min-w-0 flex-1">
          <p className="mono truncate text-sm font-bold text-ink" title={p.pn}>{p.pn}</p>
          <h3 className="mt-1 min-h-10 text-sm leading-5"><Link href={`/products/${p.s}`} className="line-clamp-2 hover:text-blue hover:underline">{p.t}</Link></h3>
        </div>
      </div>
      <dl className="mt-3 grid min-h-9 grid-cols-2 gap-x-3 gap-y-1 text-xs">
        <dt className="text-ink-soft">Brand</dt><dd className="truncate font-medium">{p.b}</dd>
        {p.cd && <><dt className="text-ink-soft">Condition</dt><dd className="truncate font-medium">{p.cd}</dd></>}
      </dl>
      <div className="mt-auto flex gap-2 pt-4">
        <Link href={`/products/${p.s}`} className="btn btn-ghost flex-1 !px-3 !py-2 text-sm">Details</Link>
        <QuoteButton className="btn btn-primary flex-1 !px-3 !py-2 text-sm" label="Quote" ctx={{ product: p.t, partNumber: p.pn, manufacturer: p.b, url: `${SITE.url}/products/${p.s}` }} />
      </div>
    </article>
  );
}
export { Wrench };
