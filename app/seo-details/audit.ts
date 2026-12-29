import { getIndustries, getManifest, getPosts } from "@/lib/data";
import { getCatalogBrands, getCatalogCategories, getCatalogProductRows } from "@/lib/catalog";
import { KEYWORD_MAP } from "@/lib/keywords";
import { sitemapFiles, STATIC_PATHS, productPageCount } from "@/lib/sitemap";
import { SITE, abs } from "@/lib/site";

/* ---------- Types shared with the client component ---------- */
export type Level = "High" | "Medium" | "Low";
export type Issue = { level: Level; category: string; problem: string; fix: string; owner: string };
type Keyword = { term: string; intent: string; priority: "high" | "medium"; targetPath: string };
export type KeywordRow = Keyword & { inTitle: string; inDescription: string; inH1: string; inOpening: string; inSlug: string; uses: string };
export type Analysis = Awaited<ReturnType<typeof analyze>>;
export type PageData = Omit<Analysis, "text"> & { inbound: number; issues: Issue[]; keywords: KeywordRow[] };
export type Report = {
  siteName: string;
  siteUrl: string;
  generatedAt: string;
  pages: PageData[];
  issues: (Issue & { url: string })[];
  keywords: KeywordRow[];
  competitors: string[];
  overview: [string, string | number][];
  siteData: [string, string | number][];
  sitemapFiles: string[];
  missingFromSitemap: string[];
  unlisted: string[];
  aiBots: { bot: string; status: string }[];
  robotsTxt: string | null;
  llmsTxt: string | null;
};

/* ---------- Config ---------- */
const KEYWORDS: Keyword[] = KEYWORD_MAP.flatMap((k) => [
  { term: k.primary, intent: k.intent, priority: "high" as const, targetPath: k.page },
  ...k.secondary.map((s) => ({ term: s, intent: k.intent, priority: "medium" as const, targetPath: k.page })),
]);
const isRealPath = (p: string) => p.startsWith("/") && !/[\[\]:*]/.test(p); // skips patterns like /products/[slug]

const COMPETITORS: string[] = []; // add only verified competitors
const MAX_PAGES = 50;
const GENERIC_ANCHORS = new Set(["click here", "here", "read more", "learn more", "more", "view", "link", "details"]);
const AI_BOTS = ["GPTBot", "OAI-SearchBot", "ClaudeBot", "PerplexityBot", "Google-Extended", "CCBot"];

/* ---------- Helpers ---------- */
async function get(url: string) {
  const started = Date.now();
  try {
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(20_000) });
    const body = await res.text();
    const headerMap: Record<string, string> = Object.fromEntries(res.headers.entries());
    return { ok: res.ok, status: res.status, body, ms: Date.now() - started, headers: headerMap, finalUrl: res.url };
  } catch {
    return { ok: false, status: 0, body: "", ms: Date.now() - started, headers: {} as Record<string, string>, finalUrl: url };
  }
}

const decode = (s: string) =>
  s.replace(/&quot;/g, '"').replace(/&#x27;|&#0?39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
const strip = (s: string) => decode(s.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

function attrs(tag: string) {
  const out: Record<string, string> = {};
  for (const m of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) out[m[1].toLowerCase()] = decode(m[2] ?? m[3] ?? "");
  return out;
}

function count(text: string, term: string) {
  const safe = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text.match(new RegExp(`(?<![\\p{L}\\p{N}])${safe}(?![\\p{L}\\p{N}])`, "giu"))?.length ?? 0;
}

function normalizeUrl(raw: string, base: string) {
  try {
    const u = new URL(raw, base);
    u.hash = "";
    if (u.pathname.length > 1 && u.pathname.endsWith("/")) u.pathname = u.pathname.slice(0, -1);
    return u.toString();
  } catch {
    return raw;
  }
}

const sitemapLocs = (xml: string) => [...xml.matchAll(/<loc>\s*([\s\S]*?)\s*<\/loc>/gi)].map((m) => decode(m[1]));

/* ---------- Page analysis ---------- */
/** Fetches the page from the running server (origin) but reports it against its public URL (SITE.url). */
async function analyze(origin: string, path: string) {
  const url = abs(path);
  const res = await get(origin + path);
  const html = res.body.replace(/<!--[\s\S]*?-->/g, "");
  const markup = html.replace(/<(script|style|noscript)\b[\s\S]*?<\/\1>/gi, " ");
  const tags = (name: string) => (markup.match(new RegExp(`<${name}\\b[^>]*>`, "gi")) ?? []).map(attrs);
  const metas = tags("meta");
  const meta = (key: string) => metas.find((m) => (m.name ?? m.property)?.toLowerCase() === key)?.content?.trim() ?? "";

  const title = strip(markup.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
  const bodyHtml = markup.match(/<body\b[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? "";
  const mainHtml = markup.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? bodyHtml; // content only, no header/footer
  const text = strip(mainHtml);
  const wordList = text ? text.split(" ") : [];
  const faqs = (mainHtml.match(/<details\b/gi) ?? []).length;

  // Headings come from <main> only, so footer headings do not count as page content
  const outline = [...mainHtml.matchAll(/<h([1-4])\b[^>]*>([\s\S]*?)<\/h\1>/gi)]
    .map((m) => ({ level: Number(m[1]), text: strip(m[2]) }))
    .filter((h) => h.text);
  const headings = (n: number) => outline.filter((h) => h.level === n).map((h) => h.text);

  const images = tags("img");
  const missingAlt = images.filter((i) => i.alt === undefined).map((i) => i.src ?? "unknown");
  const missingDimensions = images.filter((i) => !i.width || !i.height).map((i) => i.src ?? "unknown");
  const legacyImages = images.filter((i) => /\.(bmp|tiff?)$/i.test((i.src ?? "").split("?")[0]));

  const internalLinks = new Set<string>();
  const externalLinks = new Set<string>();
  const nofollowLinks: string[] = [];
  const genericAnchorLinks: string[] = [];
  let emptyHrefCount = 0;

  for (const m of bodyHtml.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const a = attrs(`<a ${m[1]}>`);
    const anchor = strip(m[2]);
    const href = a.href?.trim() ?? "";
    if (!href || href === "#" || href.toLowerCase().startsWith("javascript:")) { emptyHrefCount++; continue; }
    if (GENERIC_ANCHORS.has(anchor.toLowerCase())) genericAnchorLinks.push(`"${anchor}" -> ${href}`);
    if (/\b(nofollow|sponsored|ugc)\b/i.test(a.rel ?? "")) nofollowLinks.push(`${href} (${a.rel})`);
    try {
      const u = new URL(href, url);
      if (!u.protocol.startsWith("http")) continue;
      if (u.host === new URL(url).host) internalLinks.add(normalizeUrl(u.href, url));
      else externalLinks.add(u.href);
    } catch { }
  }

  const linkTags = tags("link");
  const schemaTypes: string[] = [];
  let invalidJsonLdCount = 0;
  const collect = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach(collect);
    const obj = node as Record<string, unknown>;
    for (const t of [obj["@type"]].flat()) if (typeof t === "string") schemaTypes.push(t);
    collect(obj["@graph"]);
  };
  for (const block of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try { collect(JSON.parse(block[1].trim())); } catch { invalidJsonLdCount++; }
  }

  let finalPath = path;
  try { const f = new URL(res.finalUrl); finalPath = f.pathname + f.search; } catch { }

  const htmlBytes = Buffer.byteLength(res.body);
  return {
    url, path,
    normalizedUrl: normalizeUrl(url, url),
    status: res.status, ok: res.ok,
    finalUrl: abs(finalPath),
    responseMs: res.ms,
    htmlKB: Math.round(htmlBytes / 1024),
    textHtmlRatio: htmlBytes ? Math.round((Buffer.byteLength(text) / htmlBytes) * 100) : 0,
    contentType: res.headers["content-type"] ?? "",
    cacheControl: res.headers["cache-control"] ?? "",
    hsts: res.headers["strict-transport-security"] ?? "",
    csp: res.headers["content-security-policy"] ?? "",
    xFrameOptions: res.headers["x-frame-options"] ?? "",
    xContentType: res.headers["x-content-type-options"] ?? "",
    referrerPolicy: res.headers["referrer-policy"] ?? "",
    title,
    description: meta("description"),
    canonical: linkTags.find((l) => l.rel?.toLowerCase() === "canonical")?.href ?? "",
    robots: [meta("robots"), meta("googlebot"), res.headers["x-robots-tag"]].filter(Boolean).join("; "),
    language: attrs(html.match(/<html\b[^>]*>/i)?.[0] ?? "").lang ?? "",
    charset: metas.find((m) => m.charset)?.charset ?? res.headers["content-type"]?.match(/charset=([^\s;]+)/i)?.[1] ?? "",
    viewport: meta("viewport"),
    ogTitle: meta("og:title"), ogDescription: meta("og:description"), ogImage: meta("og:image"), ogUrl: meta("og:url"), ogType: meta("og:type"),
    twitterCard: meta("twitter:card"), twitterTitle: meta("twitter:title"), twitterDescription: meta("twitter:description"), twitterImage: meta("twitter:image"),
    hreflangs: linkTags.filter((l) => l.rel?.toLowerCase() === "alternate" && l.hreflang).map((l) => `${l.hreflang}: ${l.href}`),
    outline, h1: headings(1), h2: headings(2), h3: headings(3), h4: headings(4),
    words: wordList.length,
    first100Words: wordList.slice(0, 100).join(" "),
    text, faqs,
    images: images.length, missingAlt, emptyAltCount: images.filter((i) => i.alt === "").length, missingDimensions, legacyImageCount: legacyImages.length,
    schemaTypes: [...new Set(schemaTypes)], invalidJsonLdCount,
    internalLinks: [...internalLinks], externalLinks: [...externalLinks], nofollowLinks, genericAnchorLinks, emptyHrefCount,
  };
}

function findIssues(p: Analysis, all: Analysis[]): Issue[] {
  const out: Issue[] = [];
  const add = (level: Level, category: string, problem: string, fix: string, owner = "Developer") => out.push({ level, category, problem, fix, owner });

  if (!p.ok) {
    add("High", "Crawlability", `Page did not load (HTTP ${p.status})`, "Restore the page or 301 redirect it to the closest relevant URL.");
    return out;
  }
  if (/noindex/i.test(p.robots)) add("High", "Indexing", "Page is blocked from indexing (noindex)", "Remove noindex if this page should rank.");
  if (/nofollow/i.test(p.robots)) add("Medium", "Indexing", "Page sets robots nofollow", "Allow links to be followed unless the restriction is intended.");
  if (!p.canonical) add("Medium", "Canonical", "Missing canonical tag", "Add a self-referencing canonical link.");
  else if (normalizeUrl(p.canonical, p.url) !== p.normalizedUrl)
    add("Medium", "Canonical", `Canonical points to a different URL (${p.canonical})`, "Match the page's own public URL unless consolidating duplicates.");
  if (normalizeUrl(p.finalUrl, p.url) !== p.normalizedUrl)
    add("Low", "Redirects", `URL redirects to ${p.finalUrl}`, "Point internal links and sitemap entries at the final URL.");

  if (!p.title) add("High", "Metadata", "Missing title tag", "Write a unique, descriptive title.", "SEO");
  else {
    if (p.title.length < 30) add("Low", "Metadata", `Title is short (${p.title.length} chars)`, "Aim for 30–60 characters.", "SEO");
    if (p.title.length > 60) add("Low", "Metadata", `Title exceeds 60 chars (${p.title.length})`, "Put the main keyword first and trim.", "SEO");
    if (all.some((o) => o !== p && o.title === p.title)) add("Medium", "Metadata", "Duplicate title", "Write a distinct title for each page.", "SEO");
  }
  if (!p.description) add("Medium", "Metadata", "Missing meta description", "Write a 140–160 character summary.", "SEO");
  else {
    if (p.description.length < 140) add("Low", "Metadata", `Meta description is short (${p.description.length} chars)`, "Expand to 140–160 characters.", "SEO");
    if (p.description.length > 160) add("Low", "Metadata", `Meta description is long (${p.description.length} chars)`, "Trim to about 155 characters.", "SEO");
    if (all.some((o) => o !== p && o.description === p.description)) add("Medium", "Metadata", "Duplicate meta description", "Give each page its own description.", "SEO");
  }

  if (!p.h1.length) add("High", "Content", "Missing H1 heading", "Add one clear H1 for the main topic.", "SEO / Developer");
  else if (p.h1.length > 1) add("Medium", "Content", `Multiple H1 headings (${p.h1.length})`, "Keep one main H1.");
  if (p.words > 300 && !p.h2.length) add("Low", "Content", "No H2 subheadings", "Break the content into sections.", "SEO");
  if (p.words < 200) add("Medium", "Content", `Thin content (${p.words} words)`, "Add useful detail that answers buyer questions.", "SEO");
  if (p.faqs !== 5 && p.path !== "/faq") add("Low", "Content", `${p.faqs} FAQ item(s) found, target is 5`, "Add or trim the FAQ accordion to five questions.", "SEO");
  if (p.textHtmlRatio < 10) add("Low", "Performance", `Low text-to-HTML ratio (${p.textHtmlRatio}%)`, "Review inline markup and scripts.");

  if (!p.viewport) add("High", "Mobile", "Missing viewport meta tag", "Add a width=device-width viewport tag.");
  if (!p.language) add("Low", "Accessibility", "Missing lang attribute", 'Set lang="en" on the html element.');
  if (!p.charset) add("Low", "Technical", "Character encoding not declared", "Declare UTF-8.");
  if (p.responseMs > 1500) add("Medium", "Performance", `Slow server response (${p.responseMs} ms)`, "Improve caching and server rendering. Dev-mode first loads are slower, so recheck on a production build.");

  if (p.missingAlt.length) add("Medium", "Images", `${p.missingAlt.length} image(s) missing alt`, "Describe meaningful images; use empty alt for decorative ones.", "SEO / Developer");
  if (p.missingDimensions.length) add("Low", "Core Web Vitals", `${p.missingDimensions.length} image(s) missing width or height`, "Set dimensions to prevent layout shift.");
  if (p.legacyImageCount) add("Low", "Images", `${p.legacyImageCount} BMP or TIFF image(s)`, "Convert to WebP or AVIF.");

  if (p.internalLinks.length < 3) add("Medium", "Internal linking", `Few internal links (${p.internalLinks.length})`, "Link to related categories, compliance or quote pages.", "SEO");
  if (p.genericAnchorLinks.length) add("Low", "Internal linking", `${p.genericAnchorLinks.length} generic link text(s)`, "Use text that describes the destination.", "SEO");
  if (p.emptyHrefCount) add("Low", "Links", `${p.emptyHrefCount} link(s) with empty or "#" href`, "Use buttons for actions and links for real URLs.");

  if (p.invalidJsonLdCount) add("High", "Structured data", `${p.invalidJsonLdCount} invalid JSON-LD block(s)`, "Fix the JSON syntax.");
  if (!p.schemaTypes.length) add("Low", "Structured data", "No JSON-LD found", "Add schema that matches visible content.");
  if (!p.ogTitle || !p.ogDescription || !p.ogImage) add("Low", "Open Graph", "Incomplete Open Graph tags", "Add og:title, og:description and og:image.");
  if (!p.twitterCard) add("Low", "X card", "Missing twitter:card", "Add a twitter:card meta tag.");
  return out;
}

function parseAiBots(robotsTxt: string) {
  if (!robotsTxt) return AI_BOTS.map((bot) => ({ bot, status: "No robots.txt (allowed by default)" }));
  const lines = robotsTxt.split(/\r?\n/).map((l) => l.split("#")[0].trim()).filter(Boolean);
  return AI_BOTS.map((bot) => {
    let agents: string[] = [];
    let sawRule = false;
    const own: string[] = [];
    const wildcard: string[] = [];
    let named = false;
    for (const line of lines) {
      const [rawKey, ...rest] = line.split(":");
      if (!rest.length) continue;
      const key = rawKey.trim().toLowerCase();
      const value = rest.join(":").trim();
      if (key === "user-agent") {
        if (sawRule) { agents = []; sawRule = false; }
        agents.push(value.toLowerCase());
        if (value.toLowerCase() === bot.toLowerCase()) named = true;
      } else if (key === "allow" || key === "disallow") {
        sawRule = true;
        const rule = `${key}: ${value || "(empty)"}`;
        if (agents.includes(bot.toLowerCase())) own.push(rule);
        if (agents.includes("*")) wildcard.push(rule);
      }
    }
    const rules = named ? own : wildcard; // a group naming the bot replaces the wildcard group
    const blocked = rules.includes("disallow: /");
    return { bot, status: blocked ? "Blocked from the site root" : named ? `Custom rules (${own.join("; ")})` : "Allowed" };
  });
}

/* ---------- Build the serialisable report ---------- */
export async function buildReport(origin = `http://127.0.0.1:${process.env.PORT || 3000}`): Promise<Report> {
  const toLocal = (u: string) => { try { const x = new URL(u, SITE.url); return origin + x.pathname + x.search; } catch { return u; } };

  const [robots, sitemap, llms] = await Promise.all(["/robots.txt", "/sitemap.xml", "/llms.txt"].map((p) => get(origin + p)));
  let listed = sitemap.ok ? sitemapLocs(sitemap.body) : [];
  if (/<sitemapindex/i.test(sitemap.body)) {
    const children = await Promise.all(listed.slice(0, 10).map((u) => get(toLocal(u))));
    listed = children.flatMap((r) => (r.ok ? sitemapLocs(r.body) : []));
  }

  const [cats, brands, firstRows, m] = await Promise.all([
    getCatalogCategories(), getCatalogBrands(), getCatalogProductRows(0, 1), Promise.resolve(getManifest()),
  ]);
  const inds = getIndustries(), posts = getPosts();
  const keywordPaths = [...new Set(KEYWORDS.map((k) => k.targetPath).filter(isRealPath))];
  const firstProduct = firstRows[0];
  const paths = [...new Set([
    ...STATIC_PATHS,
    ...keywordPaths,
    ...cats.slice(0, 3).map((c) => `/categories/${c.slug}`),
    ...brands.slice(0, 2).map((b) => `/brands/${b.slug}`),
    ...inds.slice(0, 2).map((i) => `/industries/${i.slug}`),
    ...(firstProduct ? [`/products/${firstProduct.s}`] : []),
    ...posts.map((p) => `/blog/${p.slug}`),
  ])].slice(0, MAX_PAGES);

  const analyses: Analysis[] = [];
  for (let i = 0; i < paths.length; i += 5) analyses.push(...(await Promise.all(paths.slice(i, i + 5).map((p) => analyze(origin, p)))));

  const inbound = new Map<string, number>();
  for (const p of analyses) for (const link of p.internalLinks) if (link !== p.normalizedUrl) inbound.set(link, (inbound.get(link) ?? 0) + 1);

  const home = normalizeUrl(abs("/"), SITE.url);
  const rank: Record<Level, number> = { High: 0, Medium: 1, Low: 2 };
  const byRank = (a: Issue, b: Issue) => rank[a.level] - rank[b.level];
  const issueMap = new Map<string, Issue[]>();
  for (const p of analyses) {
    const found = findIssues(p, analyses);
    if (p.ok && p.normalizedUrl !== home && !inbound.get(p.normalizedUrl))
      found.push({ level: "Medium", category: "Internal linking", problem: "No internal links found from checked pages", fix: "Link to it from navigation or relevant content.", owner: "SEO / Developer" });
    issueMap.set(p.url, found.sort(byRank));
  }
  const issues = analyses.flatMap((p) => (issueMap.get(p.url) ?? []).map((i) => ({ ...i, url: p.url }))).sort(byRank);

  const keywords: KeywordRow[] = KEYWORDS.map((k) => {
    const p = isRealPath(k.targetPath) ? analyses.find((x) => x.path === k.targetPath) : undefined;
    const has = (s = "") => (!p ? "n/a" : count(s, k.term) > 0 ? "Yes" : "No");
    const uses = count(p?.text ?? "", k.term);
    const density = p?.words ? ((uses * k.term.split(/\s+/).length * 100) / p.words).toFixed(2) : "0.00";
    return {
      ...k,
      inTitle: has(p?.title), inDescription: has(p?.description), inH1: has(p?.h1.join(" ")), inOpening: has(p?.first100Words),
      inSlug: !p ? "n/a" : count(k.targetPath.replace(/[-_/]+/g, " "), k.term) > 0 ? "Yes" : "No",
      uses: p ? `${uses} (${density}%)` : "—",
    };
  });
  const checkable = keywords.filter((k) => k.inTitle !== "n/a");

  const pages: PageData[] = analyses.map((a) => {
    const { text, ...rest } = a; // full text is not sent to the browser
    void text;
    return { ...rest, inbound: inbound.get(a.normalizedUrl) ?? 0, issues: issueMap.get(a.url) ?? [], keywords: keywords.filter((k) => k.targetPath === a.path) };
  });

  const listedSet = new Set(listed.map((u) => normalizeUrl(u, SITE.url)));
  const [files, productPages] = await Promise.all([sitemapFiles(), productPageCount()]);
  const of = (n: number, total = pages.length) => `${n} of ${total}`;
  const avgMs = pages.length ? Math.round(pages.reduce((s, p) => s + p.responseMs, 0) / pages.length) : 0;

  return {
    siteName: SITE.name,
    siteUrl: SITE.url,
    generatedAt: new Date().toISOString(),
    pages, issues, keywords,
    competitors: COMPETITORS,
    overview: [
      ["Pages loading successfully", of(pages.filter((p) => p.ok).length)],
      ["Indexable pages (no noindex)", of(pages.filter((p) => p.ok && !/noindex/i.test(p.robots)).length)],
      ["Pages with JSON-LD", of(pages.filter((p) => p.schemaTypes.length).length)],
      ["Pages with five FAQs", of(pages.filter((p) => p.faqs === 5).length)],
      ["Average server response time", `${avgMs} ms`],
      ["Total words on checked pages", pages.reduce((s, p) => s + p.words, 0).toLocaleString("en-US")],
      ["Tracked keywords (checkable on a page)", `${checkable.length} of ${KEYWORDS.length}`],
      ["Keywords in target title", of(checkable.filter((k) => k.inTitle === "Yes").length, checkable.length)],
      ["Keywords in target H1", of(checkable.filter((k) => k.inH1 === "Yes").length, checkable.length)],
      ["Keywords in opening 100 words", of(checkable.filter((k) => k.inOpening === "Yes").length, checkable.length)],
      ["robots.txt", robots.ok ? "Found" : `Not found (HTTP ${robots.status})`],
      ["sitemap.xml", sitemap.ok ? `Found (${listed.length} URLs in the first 10 files)` : `Not found (HTTP ${sitemap.status})`],
      ["llms.txt (optional)", llms.ok ? "Found" : "Not found"],
    ],
    siteData: [
      ["Canonical host", SITE.url],
      ["Categories / brands / industries / posts", `${cats.length} / ${brands.length} / ${inds.length} / ${posts.length}`],
      ["Product URLs (internal only)", m.total],
      ["Product shards", `${m.shards} × full, ${m.slimChunks} × slim`],
      ["Sitemap chunk size", `${m.chunkSize} URLs per file (Google limit 50,000)`],
      ["Sitemap files / HTML product index pages", `${files.length} / ${productPages}`],
      ["Data built", m.generatedAt],
    ],
    sitemapFiles: files,
    missingFromSitemap: keywordPaths.filter((t) => !listedSet.has(normalizeUrl(abs(t), SITE.url))),
    unlisted: pages.filter((p) => p.ok && !p.path.startsWith("/products/") && !listedSet.has(p.normalizedUrl)).map((p) => p.url),
    aiBots: parseAiBots(robots.ok ? robots.body : ""),
    robotsTxt: robots.ok ? robots.body : null,
    llmsTxt: llms.ok ? llms.body : null,
  };
}