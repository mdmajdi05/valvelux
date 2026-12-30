"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDown, ChevronRight, Clock3, Cpu, Droplets, Fan, FileText, Flame, Globe2, Layers,
  Mail, Menu, Package, Phone, Plane, SearchCheck, Settings, ShieldCheck, Wrench, X, Zap,
} from "lucide-react";
import { EMAIL_URL, NAV, SITE } from "@/lib/site";
import { MEGA_TABS, type MegaIconKey } from "@/lib/navigation";
import QuoteButton from "@/components/QuoteButton";
import Image from 'next/image';

const ICONS = {
  flame: Flame, fan: Fan, plane: Plane, cpu: Cpu, wrench: Wrench, droplets: Droplets,
  zap: Zap, package: Package, settings: Settings, shield: ShieldCheck, file: FileText, layers: Layers,
} satisfies Record<MegaIconKey, typeof Flame>;

const SERVICE_LINKS = [
  { label: "Part-number search", icon: SearchCheck, href: "/products" },
  { label: "Browse by platform", icon: Layers, href: "/categories" },
  { label: "Request-based sourcing", icon: Clock3, href: "/request-a-quote" },
  { label: "Documentation requests", icon: Globe2, href: "/quality-compliance" },
] as const;

export default function Header() {
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const navRef = useRef<HTMLElement | null>(null);
  const previousPath = useRef<string | null>(null);
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const tab = MEGA_TABS[activeTab];

  useEffect(() => {
    if (previousPath.current === path) return;
    previousPath.current = path;
    setOpen(false);
    setMenuOpen(false);
  }, [path]);

  useEffect(() => {
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) setMenuOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  return (
    <header ref={navRef} onMouseLeave={() => setMenuOpen(false)} className="sticky top-0 z-30 bg-white/95 shadow-[0_2px_14px_rgba(17,21,27,.08)] backdrop-blur-md">
      {/* Top bar */}
      <div className="hidden bg-ink text-xs text-white/85 md:block">
        <div className="container-x flex items-center justify-between py-1.5">
          <p>Aircraft, turbine and engine spare parts · quotation only</p>
          <p className="flex gap-5">
            <a href={SITE.phoneHref} className="flex items-center gap-1.5 text-white! hover:underline"><Phone size={13} aria-hidden />{SITE.phone}</a>
            <a href={EMAIL_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-white! hover:underline"><Mail size={13} aria-hidden />{SITE.email}</a>
          </p>
        </div>
      </div>

      {/* Main bar */}
      <div className="container-x flex items-center justify-between py-2.5">
        <Link href="/" className="inline-block" aria-label={`${SITE.name} home`}>
          <Image
            src="/logo.png"
            alt={`${SITE.name} logo`}
            width={320}
            height={220}
            className="h-12 w-auto rounded-lg bg-white/95 object-contain"
          />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {NAV.map((n) =>
            n.href === "/products" ? (
              <div
                key={n.href}
                className="relative"
                onMouseEnter={() => setMenuOpen(true)}
                onFocusCapture={() => setMenuOpen(true)}
                onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setMenuOpen(false); }}
                onKeyDown={(e) => { if (e.key === "Escape") setMenuOpen(false); }}
              >
                <div className={`inline-flex items-center border-b-2 px-3.5 py-2 text-[15px] font-semibold ${active(n.href) ? "border-amber text-ink" : "border-transparent text-blue hover:text-slate"}`}>
                  <button type="button" aria-haspopup="true" aria-expanded={menuOpen} aria-controls="products-mega-menu" onClick={() => setMenuOpen(true)}>{n.label}</button>
                  <button
                    type="button"
                    aria-label="Open products menu"
                    aria-haspopup="true"
                    aria-expanded={menuOpen}
                    aria-controls="products-mega-menu"
                    onClick={() => setMenuOpen(true)}
                    className="ml-1 rounded p-0.5 hover:bg-mist"
                  >
                    <ChevronDown size={14} className={`transition-transform ${menuOpen ? "rotate-180" : ""}`} aria-hidden />
                  </button>
                </div>

                {menuOpen && (
                  <div className="absolute left-1/2 top-full z-50 w-[min(80vw,68rem)] -translate-x-1/2">
                    <div id="products-mega-menu" className="overflow-hidden rounded-lg border border-line bg-white shadow-[0_18px_50px_rgba(17,21,27,.18)]">
                      <div className="grid min-h-80 grid-cols-[278px_minmax(0,1fr)]">
                        {/* Left: tabs */}
                        <div role="tablist" aria-orientation="vertical" className="space-y-1 border-r border-line bg-mist p-3">
                          {MEGA_TABS.map((t, i) => {
                            const on = activeTab === i;
                            return (
                              <button
                                key={t.id}
                                type="button"
                                role="tab"
                                id={`products-tab-${t.id}`}
                                aria-controls={`products-panel-${t.id}`}
                                aria-selected={on}
                                onMouseEnter={() => setActiveTab(i)}
                                onFocus={() => setActiveTab(i)}
                                onClick={() => setActiveTab(i)}
                                className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-colors ${on ? "border-line bg-white text-amber-600 shadow-sm" : "border-transparent text-slate hover:bg-white/70 hover:text-ink"}`}
                              >
                                <span>{t.label}</span>
                                <ChevronRight size={16} className={on ? "text-amber-600" : "text-ink-soft"} aria-hidden />
                              </button>
                            );
                          })}
                        </div>

                        {/* Right: items */}
                        <div role="tabpanel" id={`products-panel-${tab.id}`} aria-labelledby={`products-tab-${tab.id}`} tabIndex={0} className="p-6">
                          <p className="text-xs font-bold uppercase tracking-[0.16em] text-amber-600">{tab.heading}</p>
                          <ul className="mt-5 grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2">
                            {tab.items.map((item) => {
                              const Icon = ICONS[item.icon];
                              return (
                                <li key={`${tab.id}-${item.title}`}>
                                  <Link href={item.href} onClick={() => setMenuOpen(false)} className="group grid grid-cols-[44px_minmax(0,1fr)] items-start gap-3">
                                    <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-amber/15 text-amber-600" aria-hidden><Icon size={20} /></span>
                                    <span className="min-w-0">
                                      <span className="block text-sm font-bold leading-5 text-ink group-hover:text-blue">{item.title}</span>
                                      <span className="mt-1 block line-clamp-2 text-xs leading-5 text-ink-soft">{item.desc}</span>
                                    </span>
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      </div>

                      {/* Bottom service strip */}
                      <div className="grid grid-cols-2 gap-y-2 border-t border-line bg-white px-6 py-3 lg:grid-cols-4">
                        {SERVICE_LINKS.map(({ label, icon: Icon, href }) => (
                          <Link key={label} href={href} onClick={() => setMenuOpen(false)} className="flex items-center gap-2 text-xs font-medium text-slate hover:text-blue">
                            <Icon size={16} className="text-amber-600" aria-hidden />{label}
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined} className={`border-b-2 px-3.5 py-2 text-[15px] font-semibold ${active(n.href) ? "border-amber text-ink" : "border-transparent text-slate hover:text-blue"}`}>{n.label}</Link>
            )
          )}
          <QuoteButton className="btn btn-primary ml-3 py-2!" />
        </nav>

        <button className="p-2.5 lg:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
      </div>

      {/* Mobile */}
      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="max-h-[75vh] overflow-y-auto border-t border-line bg-white lg:hidden">
          <ul className="container-x py-2">
            {NAV.map((n) => <li key={n.href}><Link onClick={() => setOpen(false)} href={n.href} className="block border-b border-line py-3 font-semibold">{n.label}</Link></li>)}
            <li className="py-3"><QuoteButton className="btn btn-primary w-full" /></li>
          </ul>
        </nav>
      )}
    </header>
  );
}