"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ChevronDown, Download, Search, X } from "lucide-react";
import type { Issue, KeywordRow, Level, PageData, Report } from "./audit";

/* ---------- Reference content ---------- */
const GUIDE: string[][] = [
  ["Title tag", "Shown in browser tabs and usually as the search headline. Keep it unique, 30–60 characters, key words first."],
  ["Meta description", "Summary that may appear under the headline. Affects clicks, not ranking directly."],
  ["Canonical URL", "Hints which URL to index when duplicates exist."],
  ["Robots and X-Robots-Tag", "Control indexing and link following through the page or HTTP header."],
  ["H1–H4 headings", "The topical outline for readers, screen readers and search engines."],
  ["Keyword placement", "Exact matches in title, H1, URL and opening text. There is no ideal density."],
  ["Text-to-HTML ratio", "A rough page-weight diagnostic, not a ranking factor."],
  ["JSON-LD", "Structured data that can qualify pages for rich results."],
  ["AI crawlers and llms.txt", "robots.txt controls crawler access. llms.txt is an optional proposal with no guaranteed use."],
  ["Core Web Vitals", "Real-user loading, responsiveness and layout stability."],
];
const ROUTINE = [
  "Fix High issues first, then Medium and Low.",
  "Check each high-priority keyword appears naturally in the target page’s title, H1 and opening text.",
  "Keep sitemap pages returning 200, self-canonical and internally linked.",
  "Review Search Console weekly for indexing, canonical and Core Web Vitals problems.",
  "Reload this report after every deployment.",
];
const SECTIONS: { title: string; intro: string; head: string[]; rows: string[][] }[] = [
  {
    title: "Technical checklist", intro: "Verify these alongside the automated checks.", head: ["Area", "Target standard", "Owner"], rows: [
      ["HTTPS and HSTS", "HTTP redirects to HTTPS and Strict-Transport-Security is set.", "Developer"],
      ["One host", "www and non-www resolve to a single host.", "Developer"],
      ["Trailing slashes", "One consistent URL format.", "Developer"],
      ["Status codes", "Live pages 200, moved 301, removed 404 or 410.", "Developer"],
      ["Filters and pagination", "Controlled so they do not create crawl traps.", "SEO and Developer"],
      ["Link depth", "Key pages reachable within about 3 clicks.", "SEO"],
    ],
  },
  {
    title: "Trust and content quality", intro: "B2B buyers need clear, verifiable information.", head: ["Dimension", "Standard"], rows: [
      ["Search intent", "Quote pages are easy to complete; information pages answer fully."],
      ["Compliance", "State only certifications that are held and can be verified. Certification and authorised-distributor placeholders on /about and /quality-compliance stay neutral until verified."],
      ["Company details", "Legal name and contact details are easy to find."],
      ["Keyword overlap", "Each keyword has one primary page."],
    ],
  },
  {
    title: "Core Web Vitals targets", intro: "Measured at the 75th percentile of real visits. Check Search Console or PageSpeed Insights.", head: ["Metric", "Measures", "Good", "Needs improvement"], rows: [
      ["LCP", "Main content loading", "≤ 2.5 s", "2.5–4.0 s"],
      ["INP", "Responsiveness", "≤ 200 ms", "200–500 ms"],
      ["CLS", "Layout stability", "≤ 0.1", "0.1–0.25"],
    ],
  },
  {
    title: "KPI reporting", intro: "Compare each period with the previous one.", head: ["KPI", "Source", "Cadence"], rows: [
      ["Non-branded clicks, impressions, CTR and position", "Search Console", "Weekly"],
      ["Indexed and excluded URLs", "Search Console", "Weekly"],
      ["Organic landing page sessions", "GA4", "Monthly"],
      ["Organic quote requests", "GA4 or CRM", "Monthly"],
      ["Referring domains", "Search Console or a backlink tool", "Quarterly"],
    ],
  },
];
const SECTION_KEYS = ["overview", "sitedata", "sitefiles", "issues", "keywords", "structured", "ai", "pages", "sitemapcheck", "robots", "llms", "glossary", "routine", "scope", ...SECTIONS.map((s) => `ref:${s.title}`)];

/* ---------- Small UI pieces ---------- */
const badge: Record<string, string> = {
  High: "bg-red-100 text-red-800",
  Medium: "bg-amber-100 text-amber-800",
  Low: "bg-sky-100 text-sky-800",
  Yes: "bg-emerald-100 text-emerald-800",
  No: "bg-fog text-ink-soft",
};
const Badge = ({ value, children }: { value: string; children?: ReactNode }) => (
  <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge[value] ?? "bg-fog text-ink-soft"}`}>{children ?? value}</span>
);
const card = "border border-line bg-white p-5";
const btn = "border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:border-blue hover:text-blue";
const select = "field !w-auto !py-1.5 text-xs";

function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto border border-line bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-mist text-ink"><tr>{head.map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-line">
          {rows.map((r, i) => (
            <tr key={i} className="hover:bg-mist/60">
              {r.map((c, j) => <td key={j} className="whitespace-pre-line wrap-break-word px-4 py-3 align-top">{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Highlights the current search text inside a string. */
function Hl({ text, q }: { text: string; q: string }) {
  if (!q) return <>{text}</>;
  const safe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return <>{text.split(new RegExp(`(${safe})`, "gi")).map((part, i) => (i % 2 ? <mark key={i} className="bg-amber/30 px-0.5 text-inherit">{part}</mark> : part))}</>;
}

const Len = ({ n, min, max }: { n: number; min: number; max: number }) => (
  <span className={n >= min && n <= max ? "text-green-700" : "font-bold text-red-700"}>({n} chars)</span>
);

type Toggle = { isOpen: (k: string, d?: boolean) => boolean; toggle: (k: string, d?: boolean) => void };

/** Top-level section with a Show / Hide button. Children render only while open. */
function Collapse({ k, title, meta, def = false, isOpen, toggle, children }: { k: string; title: string; meta?: string; def?: boolean; children: ReactNode } & Toggle) {
  const open = isOpen(k, def);
  return (
    <section className="mt-8">
      <h2 className="border-b border-line text-xl font-bold">
        <button type="button" aria-expanded={open} aria-controls={`sec-${k}`} onClick={() => toggle(k, def)} className="flex w-full items-center justify-between gap-3 py-2 text-left">
          <span>{title}{meta && <span className="ml-2 text-sm font-normal text-ink-soft">{meta}</span>}</span>
          <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-blue">{open ? "Hide" : "Show"}<ChevronDown size={16} className={`transition-transform ${open ? "rotate-180" : ""}`} aria-hidden /></span>
        </button>
      </h2>
      {open && <div id={`sec-${k}`} className="mt-4">{children}</div>}
    </section>
  );
}

/** Smaller toggle used inside a page card. */
function Sub({ k, title, def = true, isOpen, toggle, children }: { k: string; title: string; def?: boolean; children: ReactNode } & Toggle) {
  const open = isOpen(k, def);
  return (
    <div>
      <h4>
        <button type="button" aria-expanded={open} aria-controls={`sub-${k}`} onClick={() => toggle(k, def)} className="flex w-full items-center justify-between border-b border-line py-1.5 text-left text-sm font-bold text-ink">
          {title}
          <span className="flex items-center gap-1 text-xs font-semibold text-blue">{open ? "Hide" : "Show"}<ChevronDown size={14} className={`transition-transform ${open ? "rotate-180" : ""}`} aria-hidden /></span>
        </button>
      </h4>
      {open && <div id={`sub-${k}`} className="mt-3">{children}</div>}
    </div>
  );
}

const groupOf = (p: PageData) => (p.path === "/" ? "home" : p.path.split("/")[1]);
const list = (items: string[]) => items.join("\n") || "None";

const CSV_HEADERS = [
  "Record Type", "Report Generated At (UTC)", "Website Name", "Website URL", "Record Name", "Page URL", "Page Path",
  "HTTP Status Code", "Page Loaded Successfully", "Audit Section", "Measure or Recommendation", "Detailed Result or Guidance", "Priority Level", "Issue Category", "Issue Description", "Recommended Action", "Responsible Owner",
  "Keyword or Search Phrase", "Search Intent", "Keyword Priority", "Target Page", "Keyword Present in SEO Title", "Keyword Present in Meta Description", "Keyword Present in H1 Heading", "Keyword Present in Opening 100 Words", "Keyword Present in URL", "Keyword Uses and Estimated Density",
  "SEO Title", "SEO Title Character Count", "Meta Description", "Meta Description Character Count", "Canonical URL", "Indexing and Robots Directives", "Final URL After Redirects", "Server Response Time (ms)", "Visible Word Count", "FAQ Count",
  "H1 Headings", "H2 Headings", "H3 Headings", "H4 Headings", "Complete Heading Outline", "Text-to-HTML Ratio (%)", "HTML Document Size (KB)", "Structured Data Types Found", "Inbound Internal Link Count",
  "Internal Links", "External Links", "Links Marked Nofollow or Sponsored", "Links with Generic Anchor Text", "Total Images", "Images Missing Alt Text", "Images Missing Width or Height", "Images with Empty Alt Text", "Legacy BMP or TIFF Image Count",
  "Page Language", "Character Encoding", "Mobile Viewport Setting", "HTTP Content Type", "Cache-Control Header", "HSTS Security Header", "Content Security Policy Header", "X-Frame-Options Header", "X-Content-Type-Options Header", "Referrer-Policy Header",
  "Open Graph Title", "Open Graph Description", "Open Graph Image URL", "Open Graph Page URL", "Open Graph Content Type",
  "X (Twitter) Card Type", "X (Twitter) Title", "X (Twitter) Description", "X (Twitter) Image URL", "Alternate Language URLs (hreflang)", "First 100 Words of Page Content", "Empty or Placeholder Links", "Invalid Structured Data Blocks", "Detailed Page Issues",
] as const;
type CsvRow = Partial<Record<(typeof CSV_HEADERS)[number], string | number | boolean | null>>;

function csvCell(value: CsvRow[keyof CsvRow]) {
  let text = value == null ? "" : String(value);
  if (typeof value === "string" && /^[\t\r ]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function csvList(values: string[]) {
  return values.join(" | ");
}

/* ---------- One page ---------- */
function PageCard({ p, q, isOpen, toggle }: { p: PageData; q: string } & Toggle) {
  const key = `page:${p.url}`;
  const open = isOpen(key);
  const counts = (["High", "Medium", "Low"] as Level[]).map((l) => [l, p.issues.filter((i) => i.level === l).length] as const).filter(([, n]) => n);
  const tl = p.title.length, dl = p.description.length;
  const sub = { isOpen, toggle };
  const levels = [1, 2, 3, 4].map((n) => [n, p.outline.filter((h) => h.level === n).length] as const).filter(([, n]) => n);

  return (
    <article className="border border-line bg-white">
      <button type="button" aria-expanded={open} aria-controls={`${key}-body`} onClick={() => toggle(key)} className="flex w-full items-start gap-3 p-4 text-left hover:bg-mist/60">
        <ChevronDown size={18} className={`mt-1 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="mono block break-all text-xs text-ink-soft"><Hl text={p.path} q={q} /> · HTTP {p.status}</span>
          <span className="mt-1 block font-semibold text-ink"><Hl text={p.title || "Missing title"} q={q} /></span>
          <span className="mt-2 flex flex-wrap gap-1.5">
            {counts.length ? counts.map(([l, n]) => <Badge key={l} value={l}>{n} {l}</Badge>) : <Badge value="Yes">No issues</Badge>}
            <Badge value="No">{p.words} words</Badge>
            <Badge value="No">H1 ×{p.h1.length}</Badge>
          </span>
        </span>
        <span className="shrink-0 text-sm font-semibold text-blue">{open ? "Hide details" : "Show details"}</span>
      </button>

      {open && (
        <div id={`${key}-body`} className="space-y-5 border-t border-line p-4">
          <Sub k={`${key}:glance`} title="Title, description and indexing" {...sub}>
            <Table head={["Field", "Value"]} rows={[
              ["Title", <><Hl text={p.title || "Missing"} q={q} /> <Len n={tl} min={30} max={60} /></>],
              ["Meta description", <><Hl text={p.description || "Missing"} q={q} /> <Len n={dl} min={140} max={160} /></>],
              ["Canonical", p.canonical || "Missing"],
              ["Robots", p.robots || "No restriction found"],
              ["Final URL", p.finalUrl],
              ["Words / FAQs / response", `${p.words} words / ${p.faqs} FAQs / ${p.responseMs} ms`],
              ["Structured data", p.schemaTypes.join(", ") || "None found"],
            ]} />
          </Sub>

          <Sub k={`${key}:headings`} title={`Heading outline (${p.outline.length})`} {...sub}>
            <p className="mb-2 text-xs text-ink-soft">
              {levels.map(([n, c]) => `H${n} ×${c}`).join(" · ") || "No headings"}
              {p.h1.length !== 1 && <span className="ml-2 font-bold text-red-700">Expected exactly one H1, found {p.h1.length}</span>}
            </p>
            {p.outline.length ? (
              <ul className="space-y-1 border border-line bg-mist p-3 text-sm">
                {p.outline.map((h, i) => (
                  <li key={i} className="flex gap-2" style={{ paddingLeft: (h.level - 1) * 18 }}>
                    <span className="mono shrink-0 rounded bg-white px-1.5 text-xs font-semibold text-ink-soft">H{h.level}</span>
                    <span className={h.level === 1 ? "font-bold text-ink" : ""}><Hl text={h.text} q={q} /></span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-ink-soft">No headings found in the page content.</p>}
          </Sub>

          <Sub k={`${key}:keywords`} title={`Keywords for this page (${p.keywords.length})`} {...sub}>
            {p.keywords.length ? (
              <Table head={["Keyword", "Priority", "Title", "Description", "H1", "Opening 100 words", "Uses (density)"]}
                rows={p.keywords.map((k) => [<Hl key="t" text={k.term} q={q} />, k.priority, ...[k.inTitle, k.inDescription, k.inH1, k.inOpening].map((v, i) => <Badge key={i} value={v} />), k.uses])} />
            ) : <p className="text-sm text-ink-soft">No tracked keyword targets this page.</p>}
          </Sub>

          <Sub k={`${key}:issues`} title={`Issues on this page (${p.issues.length})`} {...sub}>
            {p.issues.length ? (
              <Table head={["Level", "Problem", "How to fix", "Owner"]} rows={p.issues.map((i) => [<Badge key="l" value={i.level} />, i.problem, i.fix, i.owner])} />
            ) : <p className="text-sm text-ink-soft">No automated issues detected.</p>}
          </Sub>

          <Sub k={`${key}:tech`} title="Full technical details" def={false} {...sub}>
            <Table head={["Field", "Value"]} rows={[
              ["Language / charset", `${p.language || "Missing"} / ${p.charset || "Missing"}`],
              ["Viewport", p.viewport || "Missing"],
              ["Hreflang", list(p.hreflangs)],
              ["Text-to-HTML / HTML size", `${p.textHtmlRatio}% / ${p.htmlKB} KB`],
              ["Opening 100 words", p.first100Words],
              ["Open Graph", list([p.ogTitle, p.ogDescription, p.ogImage, p.ogUrl, p.ogType].filter(Boolean))],
              ["X card", list([p.twitterCard, p.twitterTitle, p.twitterDescription, p.twitterImage].filter(Boolean))],
              ["Images", `${p.images} total, ${p.missingAlt.length} without alt, ${p.emptyAltCount} with empty alt`],
              ["Images without alt", list(p.missingAlt)],
              ["Images without dimensions", list(p.missingDimensions)],
              ["Inbound links from checked pages", p.inbound],
              [`Internal links (${p.internalLinks.length})`, list(p.internalLinks)],
              [`External links (${p.externalLinks.length})`, list(p.externalLinks)],
              ["Nofollow, sponsored or UGC links", list(p.nofollowLinks)],
              ["Generic link text", list(p.genericAnchorLinks)],
              ["Content type", p.contentType], ["Cache-Control", p.cacheControl || "Not set"],
              ["HSTS", p.hsts || "Not set"], ["CSP", p.csp || "Not set"],
              ["X-Frame-Options", p.xFrameOptions || "Not set"], ["X-Content-Type-Options", p.xContentType || "Not set"],
              ["Referrer-Policy", p.referrerPolicy || "Not set"],
            ]} />
          </Sub>
        </div>
      )}
    </article>
  );
}

/* ---------- Report ---------- */
type Status = "all" | "issues" | "clean" | "failed";

export default function SeoReport({ report }: { report: Report }) {
  const [q, setQ] = useState("");
  const [level, setLevel] = useState<"All" | Level>("All");
  const [status, setStatus] = useState<Status>("all");
  const [group, setGroup] = useState("all");
  const [category, setCategory] = useState("all");
  const [prio, setPrio] = useState("all");
  const [gapsOnly, setGapsOnly] = useState(false);
  const [sec, setSec] = useState<Record<string, boolean>>({});
  const input = useRef<HTMLInputElement>(null);

  const isOpen = (k: string, d = false) => sec[k] ?? d;
  const toggle = (k: string, d = false) => setSec((s) => ({ ...s, [k]: !(s[k] ?? d) }));
  const setMany = (keys: string[], v: boolean) => setSec((s) => ({ ...s, ...Object.fromEntries(keys.map((k) => [k, v])) }));
  const t = { isOpen, toggle };

  // "/" focuses the search box from anywhere
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key === "/" && !["INPUT", "SELECT", "TEXTAREA"].includes(el.tagName)) { e.preventDefault(); input.current?.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const needle = q.trim().toLowerCase();
  const match = (...s: string[]) => !needle || s.some((x) => x.toLowerCase().includes(needle));
  const issuesOf = (p: PageData) => (level === "All" ? p.issues : p.issues.filter((i) => i.level === level));

  const groups = [...new Set(report.pages.map(groupOf))].sort();
  const categories = [...new Set(report.issues.map((i) => i.category))].sort();

  const pages = report.pages.filter((p) => {
    const statusOk =
      status === "clean" ? p.issues.length === 0
        : status === "failed" ? !p.ok
          : status === "issues" ? issuesOf(p).length > 0
            : level === "All" || issuesOf(p).length > 0;
    return statusOk && (group === "all" || groupOf(p) === group) &&
      match(p.path, p.title, p.description, p.h1.join(" "), p.h2.join(" "), p.h3.join(" "), p.schemaTypes.join(" "), p.keywords.map((k) => k.term).join(" "));
  });
  const issues = report.issues.filter((i: Issue & { url: string }) =>
    (level === "All" || i.level === level) && (category === "all" || i.category === category) && match(i.url, i.category, i.problem, i.fix, i.owner));
  const keywords = report.keywords.filter((k: KeywordRow) =>
    (prio === "all" || k.priority === prio) && (!gapsOnly || [k.inTitle, k.inH1, k.inOpening].includes("No")) && match(k.term, k.targetPath, k.intent));

  const filtered = needle || level !== "All" || status !== "all" || group !== "all" || category !== "all" || prio !== "all" || gapsOnly;
  const reset = () => { setQ(""); setLevel("All"); setStatus("all"); setGroup("all"); setCategory("all"); setPrio("all"); setGapsOnly(false); };
  const count = (l: Level) => report.issues.filter((i) => i.level === l).length;
  const pageKeys = pages.map((p) => `page:${p.url}`);

  const downloadCsv = () => {
    const rows: CsvRow[] = [];
    const add = (row: CsvRow) => rows.push({
      "Report Generated At (UTC)": report.generatedAt,
      "Website Name": report.siteName,
      "Website URL": report.siteUrl,
      ...row,
    });
    const addField = (recordType: string, recordName: string, section: string, measure: string, value: string | number | boolean | null) => {
      add({ "Record Type": recordType, "Record Name": recordName, "Audit Section": section, "Measure or Recommendation": measure, "Detailed Result or Guidance": String(value ?? "") });
    };

    add({ "Record Type": "Report Summary", "Record Name": "Complete SEO Audit", "Audit Section": "Report information", "Measure or Recommendation": "Audit scope", "Detailed Result or Guidance": `This complete report covers ${report.pages.length} checked pages, ${report.issues.length} detected issues and ${report.keywords.length} tracked keywords. It was generated at ${report.generatedAt} for ${report.siteUrl}.` });
    report.overview.forEach(([field, value]) => addField("Sitewide Measure", "Sitewide Overview", "Overall SEO performance", field, value));
    report.siteData.forEach(([field, value]) => addField("Website Configuration", "Site Data and Sitemaps", "Website and sitemap data", field, value));

    report.pages.forEach((p) => add({
      "Record Type": "Page Audit",
      "Record Name": p.path,
      "Page URL": p.url,
      "Page Path": p.path,
      "HTTP Status Code": p.status,
      "Page Loaded Successfully": p.ok ? "Yes" : "No",
      "SEO Title": p.title || "Missing",
      "SEO Title Character Count": p.title.length,
      "Meta Description": p.description || "Missing",
      "Meta Description Character Count": p.description.length,
      "Canonical URL": p.canonical || "Missing",
      "Indexing and Robots Directives": p.robots || "No restriction found",
      "Final URL After Redirects": p.finalUrl,
      "Server Response Time (ms)": p.responseMs,
      "Visible Word Count": p.words,
      "FAQ Count": p.faqs,
      "H1 Headings": csvList(p.h1) || "None found",
      "H2 Headings": csvList(p.h2) || "None found",
      "H3 Headings": csvList(p.h3) || "None found",
      "H4 Headings": csvList(p.h4) || "None found",
      "Complete Heading Outline": csvList(p.outline.map((h) => `H${h.level}: ${h.text}`)) || "No headings found",
      "Text-to-HTML Ratio (%)": p.textHtmlRatio,
      "HTML Document Size (KB)": p.htmlKB,
      "Structured Data Types Found": csvList(p.schemaTypes) || "None found",
      "Inbound Internal Link Count": p.inbound,
      "Internal Links": csvList(p.internalLinks) || "None found",
      "External Links": csvList(p.externalLinks) || "None found",
      "Links Marked Nofollow or Sponsored": csvList(p.nofollowLinks) || "None found",
      "Links with Generic Anchor Text": csvList(p.genericAnchorLinks) || "None found",
      "Total Images": p.images,
      "Images Missing Alt Text": csvList(p.missingAlt) || "None",
      "Images Missing Width or Height": csvList(p.missingDimensions) || "None",
      "Images with Empty Alt Text": p.emptyAltCount,
      "Legacy BMP or TIFF Image Count": p.legacyImageCount,
      "Page Language": p.language || "Not declared",
      "Character Encoding": p.charset || "Not declared",
      "Mobile Viewport Setting": p.viewport || "Not declared",
      "HTTP Content Type": p.contentType,
      "Cache-Control Header": p.cacheControl || "Not set",
      "HSTS Security Header": p.hsts || "Not set",
      "Content Security Policy Header": p.csp || "Not set",
      "X-Frame-Options Header": p.xFrameOptions || "Not set",
      "X-Content-Type-Options Header": p.xContentType || "Not set",
      "Referrer-Policy Header": p.referrerPolicy || "Not set",
      "Open Graph Title": p.ogTitle,
      "Open Graph Description": p.ogDescription,
      "Open Graph Image URL": p.ogImage,
      "Open Graph Page URL": p.ogUrl,
      "Open Graph Content Type": p.ogType,
      "X (Twitter) Card Type": p.twitterCard,
      "X (Twitter) Title": p.twitterTitle,
      "X (Twitter) Description": p.twitterDescription,
      "X (Twitter) Image URL": p.twitterImage,
      "Alternate Language URLs (hreflang)": csvList(p.hreflangs) || "None declared",
      "First 100 Words of Page Content": p.first100Words,
      "Empty or Placeholder Links": p.emptyHrefCount,
      "Invalid Structured Data Blocks": p.invalidJsonLdCount,
      "Detailed Page Issues": p.issues.map((issue) => `${issue.level} priority — ${issue.category}: ${issue.problem} Recommended action: ${issue.fix} Owner: ${issue.owner}`).join("\n") || "No automated issues detected",
    }));

    report.issues.forEach((issue) => add({
      "Record Type": "SEO Issue",
      "Record Name": issue.problem,
      "Page URL": issue.url,
      "Priority Level": `${issue.level} priority`,
      "Issue Category": issue.category,
      "Issue Description": issue.problem,
      "Recommended Action": issue.fix,
      "Responsible Owner": issue.owner,
    }));
    report.keywords.forEach((keyword) => add({
      "Record Type": "Keyword Analysis",
      "Record Name": keyword.term,
      "Keyword or Search Phrase": keyword.term,
      "Search Intent": keyword.intent,
      "Keyword Priority": `${keyword.priority[0].toUpperCase()}${keyword.priority.slice(1)} priority`,
      "Target Page": keyword.targetPath,
      "Keyword Present in SEO Title": keyword.inTitle,
      "Keyword Present in Meta Description": keyword.inDescription,
      "Keyword Present in H1 Heading": keyword.inH1,
      "Keyword Present in Opening 100 Words": keyword.inOpening,
      "Keyword Present in URL": keyword.inSlug,
      "Keyword Uses and Estimated Density": keyword.uses,
    }));

    report.sitemapFiles.forEach((file) => addField("Sitemap File", file, "Sitemaps", "Report link", `/sitemaps/${file}`));
    report.missingFromSitemap.forEach((url) => addField("Sitemap Coverage Gap", url, "URLs missing from sitemap", "Missing URL", url));
    report.unlisted.forEach((url) => addField("Unlisted Page", url, "Checked pages absent from sitemap", "Page URL", url));
    report.aiBots.forEach(({ bot, status: botStatus }) => addField("AI Crawler Access", bot, "robots.txt crawler access", "Access status", botStatus));
    report.competitors.forEach((competitor) => addField("Competitor", competitor, "Configured competitors", "Competitor website", competitor));
    addField("Crawler Directive File", "robots.txt", "Robots directives", "File contents", report.robotsTxt);
    addField("AI Guidance File", "llms.txt", "Optional AI guidance", "File contents", report.llmsTxt);

    SECTIONS.forEach((section) => section.rows.forEach((values, rowIndex) => {
      section.head.forEach((field, valueIndex) => addField(
        "SEO Reference",
        `${section.title} — ${rowIndex + 1}`,
        `${section.title}: ${section.intro}`,
        field,
        values[valueIndex] ?? "",
      ));
    }));
    GUIDE.forEach(([term, meaning]) => addField("SEO Glossary", term, "SEO terminology and interpretation", "Definition", meaning));
    ROUTINE.forEach((item, index) => addField("Recommended SEO Workflow", `Step ${index + 1}`, "Release and maintenance routine", "Recommended action", item));
    addField("Report Scope", "Scope and ownership", "Limitations and required follow-up", "Scope details", "This audit reads server-rendered HTML, response headers, sitemap entries and robots.txt. It does not include search volume, rankings, backlink analysis or browser-rendered performance data. Use Google Search Console, GA4 and PageSpeed Insights for those areas. Verify certifications and authorised-distributor status before making claims, and set NEXT_PUBLIC_SITE_URL to the final domain before building.");

    const csv = [CSV_HEADERS.join(","), ...rows.map((row) => CSV_HEADERS.map((header) => csvCell(row[header])).join(","))].join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
    const downloadUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = downloadUrl;
    anchor.download = `seo-report-${new Date(report.generatedAt).toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(downloadUrl);
  };

  return (
    <div className="bg-mist pb-12 text-slate">
      <header className="bg-ink text-white">
        <div className="container-x flex flex-wrap items-start justify-between gap-4 py-10">
          <div>
            <h1 className="text-3xl font-bold text-white!">{report.siteName} — Internal SEO audit</h1>
            <p className="mt-2 wrap-break-word text-white/80">
              Checked {report.pages.length} pages of <span className="mono">{report.siteUrl}</span> at {report.generatedAt}. Pages are fetched from the running server. Reload to run the checks again.
            </p>
          </div>
          <button type="button" onClick={downloadCsv} className="inline-flex items-center gap-2 border border-white/40 bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-mist cursor-pointer">
            <Download size={16} aria-hidden /> Download complete report CSV
          </button>
        </div>
      </header>

      {/* Filter bar */}
      <div className="sticky top-24 z-20 border-b border-line bg-white/95 backdrop-blur">
        <div className="container-x flex flex-wrap items-center gap-2 py-3">
          <div className="relative min-w-60 flex-1">
            <label htmlFor="seo-q" className="sr-only">Search pages, headings, keywords and issues</label>
            <input
              id="seo-q" ref={input} type="search" value={q} onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Escape") { setQ(""); input.current?.blur(); } }}
              placeholder="Search URL, title, heading, keyword or issue   ( / )" className="field pr-10"
            />
            {q ? (
              <button type="button" aria-label="Clear search" onClick={() => { setQ(""); input.current?.focus(); }} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft hover:text-ink"><X size={16} /></button>
            ) : <Search size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft" aria-hidden />}
          </div>
          <label className="sr-only" htmlFor="f-level">Issue level</label>
          <select id="f-level" className={select} value={level} onChange={(e) => setLevel(e.target.value as "All" | Level)}>
            <option value="All">All levels</option><option>High</option><option>Medium</option><option>Low</option>
          </select>
          <label className="sr-only" htmlFor="f-status">Page status</label>
          <select id="f-status" className={select} value={status} onChange={(e) => setStatus(e.target.value as Status)}>
            <option value="all">All pages</option><option value="issues">With issues</option><option value="clean">No issues</option><option value="failed">Failed to load</option>
          </select>
          <label className="sr-only" htmlFor="f-group">Page type</label>
          <select id="f-group" className={select} value={group} onChange={(e) => setGroup(e.target.value)}>
            <option value="all">All page types</option>{groups.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
          {filtered && <button type="button" className={btn} onClick={reset}>Reset filters</button>}
          <button type="button" className={btn} onClick={() => setMany(SECTION_KEYS, true)}>Expand sections</button>
          <button type="button" className={btn} onClick={() => setMany([...SECTION_KEYS, ...pageKeys], false)}>Collapse all</button>
        </div>
        <p className="container-x pb-2 text-xs text-ink-soft" aria-live="polite">
          Showing {pages.length} of {report.pages.length} pages · {issues.length} of {report.issues.length} issues · {keywords.length} of {report.keywords.length} keywords. Press / to search, Esc to clear.
        </p>
      </div>

      <div className="container-x py-6">
        <div className="grid gap-4 sm:grid-cols-4">
          {(["High", "Medium", "Low"] as const).map((l) => (
            <button key={l} type="button" aria-pressed={level === l} onClick={() => setLevel(level === l ? "All" : l)} className={`${card} text-left ${level === l ? "ring-2 ring-blue" : "hover:border-blue"}`}>
              <Badge value={l} />
              <p className="mt-2 text-3xl font-bold text-ink">{count(l)}</p>
              <p className="text-sm">{l} priority issues</p>
            </button>
          ))}
          <button type="button" aria-pressed={status === "clean"} onClick={() => setStatus(status === "clean" ? "all" : "clean")} className={`${card} text-left ${status === "clean" ? "ring-2 ring-blue" : "hover:border-blue"}`}>
            <p className="text-3xl font-bold text-ink">{report.pages.filter((p) => !p.issues.length).length} / {report.pages.length}</p>
            <p className="text-sm">Pages with no detected issues</p>
          </button>
        </div>

        <Collapse k="overview" title="Sitewide overview" def {...t}>
          <Table head={["Measure", "Result"]} rows={report.overview} />
        </Collapse>

        <Collapse k="sitedata" title="Site data and sitemaps" def {...t}>
          <Table head={["Measure", "Value"]} rows={report.siteData} />
          <div className="mt-4">
            <Sub k="sitefiles" title={`Sitemap files (${report.sitemapFiles.length})`} def={false} {...t}>
              <ul className="mono columns-1 text-xs md:columns-2">
                {report.sitemapFiles.map((f) => <li key={f}><Link className="text-blue underline" href={`/sitemaps/${f}`}>/sitemaps/{f}</Link></li>)}
              </ul>
            </Sub>
          </div>
        </Collapse>

        <Collapse k="issues" title="What to fix" meta={`(${issues.length})`} def {...t}>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <label htmlFor="f-cat" className="sr-only">Issue category</label>
            <select id="f-cat" className={select} value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="all">All categories</option>{categories.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          {issues.length ? (
            <Table head={["Level", "Category", "Page", "Problem", "How to fix", "Owner"]}
              rows={issues.map((i) => [<Badge key="b" value={i.level} />, i.category, <Hl key="u" text={i.url} q={q} />, <Hl key="p" text={i.problem} q={q} />, i.fix, i.owner])} />
          ) : <p className={card}>{report.issues.length ? "No issues match the current filters." : "No automated issues detected."}</p>}
        </Collapse>

        <Collapse k="keywords" title="Keywords" meta={`(${keywords.length})`} def {...t}>
          <p className="mb-3 text-sm">Built from the keyword map: primary terms are high priority, secondary terms medium. Exact phrase matches in the page content only. Terms whose target is a URL pattern show n/a. Search volumes are not validated, so check terms in Search Console or a keyword tool.</p>
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <label htmlFor="f-prio" className="sr-only">Keyword priority</label>
            <select id="f-prio" className={select} value={prio} onChange={(e) => setPrio(e.target.value)}>
              <option value="all">All priorities</option><option value="high">High</option><option value="medium">Medium</option>
            </select>
            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={gapsOnly} onChange={(e) => setGapsOnly(e.target.checked)} />Only keywords missing from title, H1 or opening</label>
          </div>
          {keywords.length ? (
            <Table head={["Keyword", "Intent", "Priority", "Target page", "In title", "In description", "In H1", "In opening 100 words", "In URL slug", "Uses (density)"]}
              rows={keywords.map((k) => [
                <Hl key="k" text={k.term} q={q} />, k.intent, k.priority, k.targetPath,
                ...[k.inTitle, k.inDescription, k.inH1, k.inOpening, k.inSlug].map((v, i) => <Badge key={i} value={v} />),
                k.uses,
              ])} />
          ) : <p className={card}>No keywords match the current filters.</p>}
          <p className="mt-2 text-sm">Competitors: {report.competitors.join(", ") || "none configured yet"}.</p>
        </Collapse>

        <Collapse k="structured" title="Structured data in use" {...t}>
          <p className={card}>Sitewide: Organization, WebSite (with SearchAction). Per page: WebPage / CollectionPage / ContactPage / AboutPage, BreadcrumbList, ItemList (listings), Product (no offers, price or rating: quotation-only), BlogPosting, FAQPage (mirrors the visible accordion; Google does not guarantee FAQ rich results for commercial sites).</p>
        </Collapse>

        <Collapse k="ai" title="AI crawler access" {...t}>
          <Table head={["Crawler", "Status in robots.txt"]} rows={report.aiBots.map((b) => [b.bot, b.status])} />
        </Collapse>

        <Collapse k="pages" title="Every page" meta={`(${pages.length})`} def {...t}>
          <div className="mb-3 flex gap-2">
            <button type="button" className={btn} onClick={() => setMany(pageKeys, true)}>Show all details</button>
            <button type="button" className={btn} onClick={() => setMany(pageKeys, false)}>Hide all details</button>
          </div>
          {pages.length ? <div className="space-y-3">{pages.map((p) => <PageCard key={p.url} p={p} q={needle} {...t} />)}</div> : <p className={card}>No pages match the current filters.</p>}
        </Collapse>

        <Collapse k="sitemapcheck" title="Sitemap and robots.txt" {...t}>
          <Table head={["Check", "Result"]} rows={[
            ["Keyword target pages missing from the first 10 sitemap files", list(report.missingFromSitemap)],
            ["Checked pages not listed in those sitemap files", list(report.unlisted)],
          ]} />
          <div className="mt-4 space-y-4">
            <Sub k="robots" title="robots.txt" def={false} {...t}>
              <pre className="mono max-h-96 overflow-auto bg-ink p-4 text-sm text-white">{report.robotsTxt ?? "robots.txt not found"}</pre>
            </Sub>
            {report.llmsTxt && (
              <Sub k="llms" title="llms.txt" def={false} {...t}>
                <pre className="mono max-h-96 overflow-auto bg-ink p-4 text-sm text-white">{report.llmsTxt}</pre>
              </Sub>
            )}
          </div>
        </Collapse>

        {SECTIONS.map((s) => (
          <Collapse key={s.title} k={`ref:${s.title}`} title={s.title} {...t}>
            <p className="mb-3 text-sm">{s.intro}</p>
            <Table head={s.head} rows={s.rows} />
          </Collapse>
        ))}

        <Collapse k="glossary" title="SEO glossary" {...t}><Table head={["Term", "Meaning"]} rows={GUIDE} /></Collapse>

        <Collapse k="routine" title="Release and maintenance routine" {...t}>
          <ol className={`${card} list-decimal space-y-2 pl-10`}>{ROUTINE.map((r, i) => <li key={i}>{r}</li>)}</ol>
        </Collapse>

        <Collapse k="scope" title="Scope and ownership" {...t}>
          <p className={card}>This audit reads server-rendered HTML, response headers, sitemap entries and robots.txt. It has no search volume, ranking, backlink or browser-rendered data, so use Search Console, GA4 and PageSpeed Insights too. Open items: verify certifications and authorised-distributor status before stating them, and set NEXT_PUBLIC_SITE_URL to the final domain before building.</p>
        </Collapse>
      </div>
    </div>
  );
}