import Link from "next/link";
import { ChevronDown, ChevronRight, Activity, Cog, Cpu, Droplets, Factory, Fan, Flame, Gauge, Package, Plane, Settings, Ship, Shield, SlidersHorizontal, Wrench, Zap, CircleDot, Plug, type LucideIcon } from "lucide-react";
import QuoteButton from "@/components/QuoteButton";
import { abs } from "@/lib/site";
import { breadcrumbLd, faqLd } from "@/lib/seo";
import type { Faq } from "@/lib/faqs";
import type { Category, Slim } from "@/lib/data";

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

export const ICONS: Record<string, LucideIcon> = { plane: Plane, settings: Settings, zap: Zap, tool: Wrench, wrench: Wrench, gauge: Gauge, cog: Cog, sliders: SlidersHorizontal, cpu: Cpu, package: Package, shield: Shield, flame: Flame, ship: Ship, factory: Factory, activity: Activity };
export const Icon = ({ name, ...p }: { name: string; size?: number; className?: string }) => { const C = ICONS[name] ?? Settings; return <C aria-hidden {...p} />; };

const PRODUCT_ICONS: [RegExp, LucideIcon][] = [
  [/blade|bucket|rotor|fan|impeller/i, Fan], [/valve|actuator|solenoid/i, SlidersHorizontal], [/sensor|probe|gauge|instrument|monitor|transmitter/i, Gauge],
  [/module|card|control|plc|board/i, Cpu], [/pump|compressor|bearing|gear/i, Cog], [/nozzle|fuel|burner|combust|liner/i, Flame], [/oil|lube|filter/i, Droplets],
  [/connector|harness|wire|cable|motor|electrical/i, Plug], [/seal|gasket|fastener|bolt|ring/i, CircleDot], [/turbine|engine|assembly/i, Zap],
];
export function ProductIcon({ text, size = 28 }: { text: string; size?: number }) {
  const I = PRODUCT_ICONS.find(([re]) => re.test(text))?.[1] ?? Wrench;
  return <I size={size} aria-hidden />;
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
    <Link href={`/categories/${c.slug}`} className="group flex h-full min-h-96 flex-col border border-line bg-white transition-shadow hover:shadow-lg hover:shadow-navy-900/10">
      <div className="aspect-video shrink-0 overflow-hidden bg-navy"><CategoryArt slug={c.slug} name={c.name} icon={c.icon} /></div>
      <div className="flex flex-1 flex-col p-5">
        <p className="flex items-center gap-2 text-xs font-medium text-ink-soft"><Icon name={c.icon} size={14} className="text-blue" />{c.group}</p>
        <h3 className="mt-2 line-clamp-2 min-h-14 text-lg font-bold group-hover:text-blue">{c.name}</h3>
        <p className="mt-2 line-clamp-3 text-sm leading-6 text-ink-soft">{c.description}</p>
        <span className="mt-auto flex items-center justify-between border-t border-line pt-4 text-sm font-semibold text-blue"><span>Explore category</span><ChevronRight size={16} aria-hidden /></span>
      </div>
    </Link>
  );
}

export function ProductCard({ p }: { p: Slim }) {
  return (
    <article className="plate flex h-full flex-col p-4">
      <div className="flex items-start gap-3">
        <div className="grid h-12 w-12 shrink-0 place-items-center bg-mist text-blue"><ProductIcon text={`${p.t} ${p.ty}`} /></div>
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
        <Link href={`/products/${p.s}`} className="btn btn-ghost flex-1 px-3! py-2! text-sm">Details</Link>
        <QuoteButton className="btn btn-primary flex-1 px-3! py-2! text-sm" label="Quote" ctx={{ product: p.t, partNumber: p.pn, manufacturer: p.b, url: abs(`/products/${p.s}`) }} />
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
