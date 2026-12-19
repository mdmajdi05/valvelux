import type { MetadataRoute } from "next";
import { abs } from "@/lib/site";

const AI = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "PerplexityBot", "Google-Extended", "Applebot-Extended"];
const disallow = ["/api/", "/seo-details"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow }, // CSS/JS under /_next/ are intentionally NOT blocked
      ...AI.map((userAgent) => ({ userAgent, allow: "/", disallow })),
    ],
    sitemap: abs("/sitemap.xml"),
    host: abs("/"),
  };
}
