import fs from "node:fs";
import path from "node:path";
import nodemailer from "nodemailer";
import { SITE } from "@/lib/site";

/** Sends via SMTP when configured; otherwise persists to data/submissions/*.jsonl so no enquiry is ever lost. */
export async function deliver(kind: "quote" | "contact", subject: string, fields: Record<string, string>) {
  const text = Object.entries(fields).map(([k, v]) => `${k}: ${v}`).join("\n");
  const to = process.env.SALES_EMAIL || SITE.email;
  if (process.env.SMTP_HOST) {
    const t = nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || 587), secure: Number(process.env.SMTP_PORT) === 465, auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined });
    await t.sendMail({ from: process.env.MAIL_FROM || to, to, replyTo: fields.email, subject, text });
    return "email";
  }
  const dir = path.join(process.cwd(), "data", "submissions");
  fs.mkdirSync(dir, { recursive: true });
  fs.appendFileSync(path.join(dir, `${kind}.jsonl`), JSON.stringify({ at: new Date().toISOString(), subject, ...fields }) + "\n");
  console.log(`[${kind}] stored locally (SMTP not configured): ${subject}`);
  return "file";
}

const hits = new Map<string, number[]>();
export function rateLimited(ip: string, max = 8, windowMs = 10 * 60_000) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  recent.push(now); hits.set(ip, recent);
  return recent.length > max;
}
