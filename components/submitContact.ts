import { contactSchema, quoteSchema } from "@/lib/schemas";
import { SITE } from "@/lib/site";

export function submitContact(mode: "quote" | "contact", values: unknown) {
  const parsed = (mode === "quote" ? quoteSchema : contactSchema).safeParse(values);
  if (!parsed.success) return { ok: false as const, error: "Please check the highlighted fields.", fields: parsed.error.flatten().fieldErrors };

  const { website, ...data } = parsed.data as Record<string, string>;
  if (website) return { ok: true as const }; // honeypot: likely a bot

  const params = new URLSearchParams({
    view: "cm",
    fs: "1",
    to: SITE.email,
    su: `[${mode}] ${data.partNumber || data.company} - ${data.name}`,
    body: Object.entries(data).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("\n"),
  });
  window.location.assign(`https://mail.google.com/mail/?${params}`);
  return { ok: true as const };
}