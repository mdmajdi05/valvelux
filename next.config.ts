import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  compress: true,
  reactStrictMode: true,
  trailingSlash: false,
  images: { formats: ["image/avif", "image/webp"], minimumCacheTTL: 60 * 60 * 24 * 30 },
  // Sharded JSON is read with fs at runtime, so it must be traced into serverless / standalone builds.
  // Use "/*" (documented global route glob) so Vercel bundles the fallback data for every server route.
  outputFileTracingIncludes: { "/*": ["./data/generated/**/*", "./data/raw/categories.js", "./data/raw/brands.js", "./public/images/categories/*"] },
  experimental: { optimizePackageImports: ["lucide-react"] },
  async redirects() {
    return [
      { source: "/category/:slug", destination: "/categories/:slug", permanent: true },
      { source: "/category", destination: "/categories", permanent: true },
      { source: "/html-sitemap", destination: "/sitemap-html", permanent: true },
      { source: "/rfq", destination: "/request-a-quote", permanent: true },
      { source: "/quote", destination: "/request-a-quote", permanent: true },
    ];
  },
  async headers() {
    const security = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ];
    return [
      { source: "/:path*", headers: security },
      { source: "/images/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }] },
      { source: "/seo-details", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
};

export default nextConfig;
