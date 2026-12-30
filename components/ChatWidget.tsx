"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { useMutation } from "@tanstack/react-query";
import { Bot, Mail, MessageCircle, Phone, Send, X } from "lucide-react";
import { openQuote, toggleChat, type RootState } from "@/store";
import { EMAIL_URL, SITE } from "@/lib/site";

/* ---- Edit these ---- */
const CONTACT = {
  email: SITE.email,
  phone: SITE.phone,       // display format
  phoneRaw: SITE.phoneHref,       // digits only, with country code, for tel:
  whatsapp: SITE.phoneHref,       // digits only, with country code, no spaces
};
const WA_URL = `https://wa.me/${CONTACT.whatsapp.replace(/\D/g, "")}`;

type LinkItem = { label: string; href: string };
type Msg = { from: "bot" | "me"; text: string; links?: LinkItem[]; quote?: boolean };
type Faq = { q: string; a: string; links?: LinkItem[]; quote?: boolean };

const CONTACT_LINKS: LinkItem[] = [
  { label: `Email ${CONTACT.email}`, href: EMAIL_URL },
  { label: `Call ${CONTACT.phone}`, href: `tel:${CONTACT.phoneRaw}` },
  { label: "Chat on WhatsApp", href: WA_URL },
];

/* Default options: answered instantly, no API call */
const FAQS: Faq[] = [
  {
    q: "Request a quote",
    a: "Send us the part number, quantity, required condition and delivery location. We will reply with availability, pricing and lead time.",
    quote: true,
  },
  {
    q: "AOG request",
    a: "For urgent AOG requirements, call or message us on WhatsApp so the request is prioritised. Include the part number, aircraft or engine type and the delivery location.",
    links: [
      { label: "Call now", href: `tel:${CONTACT.phoneRaw}` },
      { label: "WhatsApp us", href: WA_URL },
    ],
    quote: true,
  },
  {
    q: "Documents available",
    a: "Documentation depends on the part. Typically this includes traceability records, certificates of conformance and release paperwork. Tell us your requirement with the quote request and we will confirm what is available.",
  },
  {
    q: "Shipping & lead time",
    a: "Lead time depends on stock location and the part. In-stock items usually ship quickly, and we confirm the delivery estimate in your quotation. Include your destination so we can give an accurate time.",
    quote: true,
  },
  {
    q: "Contact details",
    a: "You can reach our sales team through any of these:",
    links: CONTACT_LINKS,
  },
];

function SmartLink({ href, onClick, children }: { href: string; onClick?: () => void; children: React.ReactNode }) {
  const cls = "font-semibold text-blue underline hover:text-blue-700";
  if (href.startsWith("/")) return <Link className={cls} href={href} onClick={onClick}>{children}</Link>;
  const external = href.startsWith("http");
  return <a className={cls} href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{children}</a>;
}

export default function ChatWidget() {
  const open = useSelector((s: RootState) => s.chat.open);
  const dispatch = useDispatch();
  const [contactOpen, setContactOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([
    { from: "bot", text: "Hello. Send a part number or pick a topic below." },
  ]);
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);

  const ask = useMutation({
    mutationFn: async (message: string) =>
      (await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message }) })).json() as Promise<Msg>,
    onSuccess: (r) => setMsgs((m) => [...m, { ...r, from: "bot" }]),
    onError: () => setMsgs((m) => [...m, { from: "bot", text: `Something went wrong. Please email ${CONTACT.email}.` }]),
  });

  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs, open, ask.isPending]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setContactOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const send = (t: string) => {
    const v = t.trim();
    if (!v) return;
    setMsgs((m) => [...m, { from: "me", text: v }]);
    setText("");
    ask.mutate(v);
  };
  const pick = (f: Faq) => setMsgs((m) => [...m, { from: "me", text: f.q }, { from: "bot", text: f.a, links: f.links, quote: f.quote }]);

  const toggleContact = () => {
    if (!contactOpen) dispatch(toggleChat(false));
    setContactOpen((v) => !v);
  };
  const toggleAssistant = () => {
    if (!open) setContactOpen(false);
    dispatch(toggleChat());
  };

  const fab = "group relative flex h-14 w-14 items-center justify-center rounded-full shadow-lg transition-colors";
  const tip = "pointer-events-none absolute right-full mr-3 whitespace-nowrap rounded bg-ink px-2 py-1 text-xs font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100";

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3">
      {/* Chat panel */}
      {open && (
        <section aria-label="Sales assistant" className="flex h-[25rem] w-[min(92vw,22rem)] flex-col border border-line bg-white shadow-xl">
          <header className="flex items-center justify-between bg-navy px-3 py-2 text-ink">
            <div className="flex items-center gap-2">
              <Bot size={18} aria-hidden />
              <h2 className="text-sm font-semibold">Sales assistant</h2>
            </div>
            <button aria-label="Close chat" onClick={() => dispatch(toggleChat(false))}><X size={18} /></button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto p-3 text-sm text-slate" aria-live="polite">
            {msgs.map((m, i) => (
              <div key={i} className={m.from === "me" ? "ml-8 bg-navy p-2 text-ink" : "mr-8 bg-mist p-2"}>
                <p>{m.text}</p>
                {m.links && (
                  <ul className="mt-2 space-y-1">
                    {m.links.map((l) => (
                      <li key={l.href}><SmartLink href={l.href} onClick={() => dispatch(toggleChat(false))}>{l.label}</SmartLink></li>
                    ))}
                  </ul>
                )}
                {m.quote && <button className="mt-2 text-xs font-bold text-blue underline hover:text-blue-700" onClick={() => dispatch(openQuote())}>Request a quote</button>}
              </div>
            ))}
            {ask.isPending && <div className="mr-8 bg-mist p-2 text-ink-soft">Typing…</div>}
            <div ref={end} />
          </div>

          {/* Default options */}
          <div className="flex gap-2 overflow-x-auto border-t border-line px-3 py-2" role="group" aria-label="Quick options">
            {FAQS.map((f) => (
              <button key={f.q} onClick={() => pick(f)} className="shrink-0 border border-line px-2 py-1 text-xs text-ink hover:border-blue hover:text-blue">
                {f.q}
              </button>
            ))}
          </div>

          <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex border-t border-line">
            <label htmlFor="chat-input" className="sr-only">Message</label>
            <input id="chat-input" value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder="Part number or question" className="min-w-0 flex-1 px-3 py-2 text-sm text-ink outline-none" />
            <button aria-label="Send" className="px-3 text-blue hover:text-blue-700"><Send size={18} /></button>
          </form>
        </section>
      )}

      {/* Contact panel */}
      {contactOpen && (
        <section role="dialog" aria-label="Contact details" className="w-[min(92vw,20rem)] border border-line bg-white shadow-xl">
          <header className="flex items-center justify-between bg-navy px-3 py-2 text-ink">
            <h2 className="text-sm font-semibold">Contact us</h2>
            <button aria-label="Close contact" onClick={() => setContactOpen(false)}><X size={18} /></button>
          </header>
          <ul className="divide-y divide-line text-sm">
            <li>
              <a href={EMAIL_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 px-3 py-3 hover:bg-mist">
                <Mail size={18} className="text-blue" aria-hidden />
                <span><span className="block text-xs text-ink-soft">Email</span><span className="font-semibold text-ink">{CONTACT.email}</span></span>
              </a>
            </li>
            <li>
              <a href={`tel:${CONTACT.phoneRaw}`} className="flex items-center gap-3 px-3 py-3 hover:bg-mist">
                <Phone size={18} className="text-blue" aria-hidden />
                <span><span className="block text-xs text-ink-soft">Phone</span><span className="font-semibold text-ink">{CONTACT.phone}</span></span>
              </a>
            </li>
            <li>
              <a href={WA_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 px-3 py-3 hover:bg-mist">
                <MessageCircle size={18} className="text-blue" aria-hidden />
                <span><span className="block text-xs text-ink-soft">WhatsApp</span><span className="font-semibold text-ink">{CONTACT.phone}</span></span>
              </a>
            </li>
          </ul>
        </section>
      )}

      {/* Floating buttons: same size, same right edge, stacked vertically */}
      <button onClick={toggleContact} aria-expanded={contactOpen} aria-label="Contact details" className={`${fab} border border-line bg-white text-ink hover:border-blue hover:text-blue`}>
        <Phone size={22} aria-hidden />
        <span className={tip}>Contact</span>
      </button>
      <button onClick={toggleAssistant} aria-expanded={open} aria-label="Chat with sales assistant" className={`${fab} bg-amber text-[#1a1205] hover:bg-amber-600`}>
        <Bot size={24} aria-hidden />
        <span className={tip}>Chat with sales</span>
      </button>
    </div>
  );
}