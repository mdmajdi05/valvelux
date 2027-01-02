import Link from "next/link";
import { Anchor, ArrowRight, ChevronDown, ChevronRight, Activity, Cog, Cpu, Droplets, Factory, Flame, Gauge, Package, Plane, RadioTower, Send, Settings, Ship, Shield, SlidersHorizontal, Wrench, Zap, CircleDot, type LucideIcon } from "lucide-react";
import QuoteButton from "@/components/QuoteButton";
import { productAppearance } from "@/lib/productIcon";
import { abs } from "@/lib/site";
import { breadcrumbLd, faqLd } from "@/lib/seo";
import type { Faq } from "@/lib/faqs";
import type { Category, Industry, Slim } from "@/lib/data";

export const JsonLd = ({ data }: { data: object | object[] }) => (
  <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
);

export function Breadcrumbs({ items }: { items: { name: string; path: string }[] }) {
  const all = [{ name: "Home", path: "/" }, ...items];
  return (
    <>
      <JsonLd data={breadcrumbLd(all)} />
      <nav aria-label="Breadcrumb" className="text-sm text-ink-soft">
        <ol className="flex flex-wrap items-center gap-1">
          {all.map((it, i) => (
            <li key={it.path} className="flex items-center gap-1">
              {i > 0 && <ChevronRight size={14} aria-hidden />}
              {i === all.length - 1 ? <span aria-current="page" className="font-semibold text-ink">{it.name}</span> : <Link href={it.path} className="hover:underline">{it.name}</Link>}
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
}

/** Dark page header with H1. Breadcrumbs live inside it so every inner page has the same entry point. */
export function PageHeader({ title, intro, crumbs, children }: { title: string; intro?: string; crumbs: { name: string; path: string }[]; children?: React.ReactNode }) {
  return (
    <header className="blueprint bg-navy text-ink">
      <div className="container-x py-10 md:py-14">
        <Breadcrumbs items={crumbs} />
        <h1 className="mt-4 max-w-3xl text-3xl font-bold md:text-4xl">{title}</h1>
        {intro && <p className="mt-3 max-w-2xl text-lg leading-7 text-slate">{intro}</p>}
        {children && <div className="mt-6 flex flex-wrap gap-3">{children}</div>}
      </div>
    </header>
  );
}

export function Faqs({ faqs, title = "Frequently asked questions" }: { faqs: Faq[]; title?: string }) {
  return (
    <section aria-labelledby="faq-h" className="container-x py-12">
      <JsonLd data={faqLd(faqs)} />
      <h2 id="faq-h" className="text-2xl font-bold">{title}</h2>
      <div className="mt-6 max-w-3xl divide-y divide-line border-y border-line">
        {faqs.map((f) => (
          <details key={f.q} className="group py-4">
            <summary className="flex cursor-pointer items-start justify-between gap-4 font-semibold text-ink">
              <h3 className="text-base">{f.q}</h3>
              <ChevronDown className="chev mt-1 shrink-0 text-blue transition-transform" size={18} aria-hidden />
            </summary>
            <p className="mt-3 max-w-prose leading-7">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export const ICONS: Record<string, LucideIcon> = { plane: Plane, settings: Settings, zap: Zap, tool: Wrench, wrench: Wrench, gauge: Gauge, cog: Cog, sliders: SlidersHorizontal, cpu: Cpu, package: Package, shield: Shield, flame: Flame, ship: Ship, factory: Factory, activity: Activity, anchor: Anchor, "tower-control": RadioTower, send: Send };
export const Icon = ({ name, ...p }: { name: string; size?: number; className?: string }) => { const C = ICONS[name] ?? Settings; return <C aria-hidden {...p} />; };

export const productText = (p: Pick<Slim, "t" | "ty" | "c" | "tc">) => `${p.t} ${p.ty} ${p.c} ${(p.tc ?? []).join(" ")}`;
export function ProductIcon({ text, size = 28, className }: { text: string; size?: number; className?: string }) {
  const { icon: Icon } = productAppearance(text);
  return <Icon size={size} aria-hidden className={className} />;
}

function hash(s: string) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; }
const TONES = [
  ["#102B49", "#245B91", "#F08A24"], ["#173B50", "#287A83", "#FFC36A"], ["#222D55", "#5368A6", "#78D0D0"],
  ["#283D50", "#547A91", "#E8A15B"], ["#132D3F", "#326A78", "#F1C56E"], ["#26344B", "#526E91", "#F08A24"],
];

const CATEGORY_ICON_RULES: [RegExp, LucideIcon][] = [
  [/bearing|bushing|seal|gasket|fastener|hardware/i, CircleDot],
  [/fuel|combust|burner|hot section|nozzle/i, Flame],
  [/electrical|electronic|avionics|instrument|sensor|control|starter/i, Cpu],
  [/hydraulic|valve|pump|fluid/i, Droplets],
  [/compressor|turbine|engine|gear|accessor/i, Cog],
  [/fan|blade|rotor|airfoil|airframe|aircraft|aerospace|aero|lm\d|ft\d|rb\d|frame/i, Plane],
  [/filter|consumable|supply/i, Package],
];

/** Category-specific Lucide artwork with a unique industrial palette; source photos are intentionally not used. */
export function CategoryArt({ slug, name, icon = "settings" }: { slug: string; name: string; icon?: string }) {
  const h = hash(slug); const [a, b, accent] = TONES[h % TONES.length];
  const CategoryIcon = CATEGORY_ICON_RULES.find(([re]) => re.test(`${name} ${slug}`))?.[1] ?? ICONS[icon] ?? Settings;
  return (
    <div role="img" aria-label={`${name} category illustration`} className="category-art relative grid h-full w-full place-items-center overflow-hidden" style={{ background: `radial-gradient(ellipse at 75% 20%, ${b} 0%, transparent 52%), linear-gradient(135deg, ${a}, #0B1D32)` }}>
      <span className="category-art__grid absolute inset-0" aria-hidden="true" />
      <span className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/10" aria-hidden="true" />
      <span className="absolute -right-10 -top-20 h-56 w-56 rounded-full border border-white/10" aria-hidden="true" />
      <span className="absolute -right-2 -top-12 h-40 w-40 rounded-full border border-white/10" aria-hidden="true" />
      <span className="absolute bottom-5 left-5 h-2 w-2 rounded-full" style={{ backgroundColor: accent, boxShadow: `0 0 18px ${accent}` }} aria-hidden="true" />
      <span className="relative grid h-24 w-24 place-items-center rounded-3xl border border-white/20 bg-white/10 text-white shadow-2xl backdrop-blur-sm transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-3 sm:h-28 sm:w-28">
        <CategoryIcon size={48} strokeWidth={1.35} aria-hidden />
        <span className="absolute -right-2 -top-2 h-4 w-4 rounded-full border-4" style={{ backgroundColor: accent, borderColor: a }} aria-hidden="true" />
      </span>
      <span className="absolute bottom-4 right-5 font-mono text-[10px] tracking-[0.2em] text-white/55" aria-hidden="true">CATEGORY / {String(h % 90 + 10)}</span>
    </div>
  );
}

export function CategoryCard({ c }: { c: Category }) {
  return (
    <Link href={`/categories/${c.slug}`} className="group relative flex h-full min-h-[22rem] flex-col overflow-hidden rounded-lg border border-line bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:border-blue/40 hover:shadow-xl hover:shadow-navy-900/10">
      <div className="relative aspect-video shrink-0 overflow-hidden bg-navy">
        <CategoryArt slug={c.slug} name={c.name} icon={c.icon} />
        <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/35 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white backdrop-blur-sm">
          <Icon name={c.icon} size={12} className="text-white" />{c.group}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 min-h-14 text-lg font-bold leading-7 group-hover:text-blue">{c.name}</h3>
        <p className="mt-2 line-clamp-3 text-sm leading-6 text-ink-soft">{c.description}</p>
        <span className="mt-auto pt-4">
          <span className="flex items-center justify-between border-t border-line pt-4 text-sm font-semibold text-blue">
            Explore category
            <span className="grid h-7 w-7 place-items-center rounded-full bg-mist transition duration-200 group-hover:bg-blue group-hover:text-white">
              <ChevronRight size={15} aria-hidden />
            </span>
          </span>
        </span>
      </div>
    </Link>
  );
}

const brandInitials = (name: string) =>
  name.replace(/[^A-Za-z0-9 ]/g, " ").split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]?.toUpperCase() ?? "").join("") || "V";

export function BrandMarquee({ brands }: { brands: { slug: string; name: string }[] }) {
  if (!brands.length) return null;
  const row = (duplicate: boolean) => (
    <ul className="flex shrink-0 items-stretch gap-4 pr-4" aria-hidden={duplicate || undefined}>
      {brands.map((b) => (
        <li key={`${duplicate ? "dup" : "main"}-${b.slug}`} className="w-56 shrink-0">
          <Link href={`/brands/${b.slug}`} className="group/brand flex h-full items-center gap-3 rounded-lg border border-line bg-white px-4 py-3.5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-blue/40 hover:shadow-md">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-mist font-mono text-xs font-bold text-blue ring-1 ring-inset ring-line" aria-hidden>{brandInitials(b.name)}</span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-ink group-hover/brand:text-blue">{b.name}</span>
              <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-soft">Browse parts</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="brand-marquee relative overflow-hidden py-3 [mask-image:linear-gradient(90deg,transparent,black_3rem,black_calc(100%-3rem),transparent)]">
      <div className="brand-track flex w-max">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}

export function IndustryCard({ i }: { i: Industry }) {
  return (
    <Link href={`/industries/${i.slug}`} className="group relative flex h-full flex-col overflow-hidden rounded-lg border border-line bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-blue/40 hover:shadow-xl hover:shadow-navy-900/10">
      <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-navy-900 transition-colors duration-200 group-hover:bg-amber" />
      <div className="flex items-start justify-between gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-mist text-blue ring-1 ring-inset ring-line transition-transform duration-200 group-hover:scale-105">
          <Icon name={i.icon} size={22} />
        </span>
        <ArrowRight size={16} className="mt-1 text-ink-soft transition group-hover:translate-x-0.5 group-hover:text-blue" aria-hidden />
      </div>
      <h3 className="mt-4 text-lg font-bold leading-6">{i.name}</h3>
      <p className="mt-2 text-sm leading-6 text-ink-soft">{i.description}</p>
      {i.keyParts.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-1.5">
          {i.keyParts.slice(0, 3).map((part) => (
            <li key={part} className="rounded-full border border-line bg-mist px-2.5 py-1 text-[11px] font-semibold text-slate">{part}</li>
          ))}
        </ul>
      )}
      <span className="mt-auto pt-4">
        <span className="flex items-center gap-1 border-t border-line pt-4 text-sm font-semibold text-blue">
          Explore industry <ArrowRight size={14} className="transition group-hover:translate-x-0.5" aria-hidden />
        </span>
      </span>
    </Link>
  );
}

export function ProductCard({ p }: { p: Slim }) {
  const { icon: PartIcon, ink, soft } = productAppearance(productText(p));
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
          <QuoteButton className="btn btn-primary flex-1 px-3! py-2! text-sm" label="Quote" ctx={{ product: p.t, partNumber: p.pn, manufacturer: p.b, url: abs(`/products/${p.s}`) }} />
        </div>
      </div>
    </article>
  );
}

export const CtaBand = ({ title = "Send the part number. We will confirm the rest.", text = "Availability, condition, documentation and lead time come back in a written quotation." }: { title?: string; text?: string }) => (
  <section className="bg-navy text-ink">
    <div className="container-x flex flex-col items-start justify-between gap-5 py-10 md:flex-row md:items-center">
      <div><h2 className="text-2xl font-bold">{title}</h2><p className="mt-2 max-w-xl text-slate">{text}</p></div>
      <div className="flex gap-3"><QuoteButton /><Link href="/contact" className="btn btn-light">Contact sales</Link></div>
    </div>
  </section>
);
