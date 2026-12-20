"use client";
import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Link from "next/link";
import { Check, Copy, Mail, X } from "lucide-react";
import { closeQuote, type RootState } from "@/store";
import { SITE } from "@/lib/site";

export default function QuoteModal() {
  const { open, ctx } = useSelector((s: RootState) => s.quote);
  const dispatch = useDispatch();
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const subject = `RFQ: ${[ctx.manufacturer, ctx.partNumber, ctx.product].filter(Boolean).join(" ") || "Spare part enquiry"}`;
  const body = [
    `Hello ${SITE.name} Sales Team,`, "", "Please quote the following:", "",
    `Part number: ${ctx.partNumber ?? ""}`, `Description: ${ctx.product ?? ""}`, `Manufacturer: ${ctx.manufacturer ?? ""}`,
    `Equipment / model: `, `Quantity: `, `Condition required: `, `Documentation required: `, `Delivery country: `, "", ctx.url ? `Listing: ${ctx.url}` : "",
    "", "Company:", "Name:", "Phone:",
  ].join("\n");
  const e = encodeURIComponent;
  const to = SITE.email;
  const links = [
    { label: "Gmail", web: `https://mail.google.com/mail/?view=cm&fs=1&to=${e(to)}&su=${e(subject)}&body=${e(body)}`, app: `googlegmail:///co?to=${e(to)}&subject=${e(subject)}&body=${e(body)}` },
    { label: "Outlook", web: `https://outlook.live.com/mail/0/deeplink/compose?to=${e(to)}&subject=${e(subject)}&body=${e(body)}`, app: `ms-outlook://compose?to=${e(to)}&subject=${e(subject)}&body=${e(body)}` },
    { label: "Yahoo", web: `https://compose.mail.yahoo.com/?to=${e(to)}&subject=${e(subject)}&body=${e(body)}`, app: `ymail://mail/compose?to=${e(to)}&subject=${e(subject)}&body=${e(body)}` },
  ];

  async function copy() {
    try { await navigator.clipboard.writeText(to); } catch {
      const t = document.createElement("textarea"); t.value = to; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove();
    }
    setCopied(true); setTimeout(() => setCopied(false), 1800);
  }

  return (
    <dialog ref={ref} onClose={() => dispatch(closeQuote())} onClick={(ev) => ev.target === ref.current && dispatch(closeQuote())}
      aria-labelledby="quote-title" className="m-auto w-[min(92vw,22rem)] rounded border border-line bg-white p-0 shadow-xl backdrop:bg-navy-900/60">
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="quote-title" className="text-base font-bold">Send your quote request</h2>
            {(ctx.partNumber || ctx.product) && <p className="mono mt-1 text-xs text-ink-soft">{ctx.partNumber ?? ctx.product}</p>}
          </div>
          <button type="button" aria-label="Close" onClick={() => dispatch(closeQuote())} className="rounded p-1 text-ink-soft hover:bg-mist"><X size={18} /></button>
        </div>

        <div className="mt-3 flex items-center gap-2 border border-line bg-mist px-2.5 py-2">
          <Mail size={16} className="shrink-0 text-blue" aria-hidden />
          <span className="mono min-w-0 flex-1 truncate text-sm" data-testid="sales-email">{to}</span>
          <button type="button" onClick={copy} className="flex items-center gap-1 text-xs font-semibold text-blue hover:underline">
            {copied ? <><Check size={14} /> Copied</> : <><Copy size={14} /> Copy</>}
          </button>
        </div>

        <ul className="mt-3 divide-y divide-line border border-line text-sm">
          {links.map((l) => (
            <li key={l.label} className="flex items-center justify-between px-2.5 py-1.5">
              <span className="font-medium">{l.label}</span>
              <span className="flex gap-3 text-xs font-semibold">
                <a className="text-blue hover:underline" href={l.web} target="_blank" rel="noopener noreferrer">Web</a>
                <a className="text-blue hover:underline" href={l.app}>App</a>
              </span>
            </li>
          ))}
          <li className="flex items-center justify-between px-2.5 py-1.5">
            <span className="font-medium">Default mail app</span>
            <a className="text-xs font-semibold text-blue hover:underline" href={`mailto:${to}?subject=${e(subject)}&body=${e(body)}`}>Open</a>
          </li>
        </ul>
        {/* <p className="mt-3 text-xs text-ink-soft">
          Prefer a form? <Link onClick={() => dispatch(closeQuote())} className="font-semibold text-blue underline" href={`/request-a-quote${ctx.partNumber ? `?part=${e(ctx.partNumber)}&product=${e(ctx.product ?? "")}&brand=${e(ctx.manufacturer ?? "")}` : ""}`}>Use the quote form</Link>
        </p> */}
      </div>
    </dialog>
  );
}
