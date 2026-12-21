"use client";
import { useState } from "react";
import { INQUIRY_TYPES } from "@/lib/schemas";
import { submitContact } from "./submitContact";

type Props = { mode: "quote" | "contact"; initial?: { part?: string; product?: string; brand?: string; type?: string } };
type Errs = Record<string, string[] | undefined>;

function Field({ id, label, errors, children, wide }: { id: string; label: string; errors?: string[]; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <label htmlFor={id} className="label">{label}</label>
      {children}
      {errors?.[0] && <p id={`${id}-err`} role="alert" className="mt-1 text-sm text-red-700">{errors[0]}</p>}
    </div>
  );
}

export default function InquiryForm({ mode, initial = {} }: Props) {
  const [errors, setErrors] = useState<Errs>({});
  const [status, setStatus] = useState("");

  const quote = mode === "quote";
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const result = submitContact(mode, Object.fromEntries(new FormData(e.currentTarget)));
        setErrors(result.ok ? {} : result.fields);
        setStatus(result.ok ? "" : "Please correct the fields marked above.");
      }}
      className="grid gap-4 sm:grid-cols-2" aria-describedby="form-status"
    >
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      {quote && (
        <Field id="inquiryType" label="Inquiry type" wide errors={errors.inquiryType}>
          <select id="inquiryType" name="inquiryType" className="field" defaultValue={initial.type ?? "Request a Quote"}>{INQUIRY_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
        </Field>
      )}
      <Field id="name" label="Full name" errors={errors.name}><input id="name" name="name" autoComplete="name" required className="field" aria-invalid={!!errors.name} /></Field>
      <Field id="company" label="Company name" errors={errors.company}><input id="company" name="company" autoComplete="organization" required className="field" /></Field>
      <Field id="email" label="Business email" errors={errors.email}><input id="email" name="email" type="email" autoComplete="email" required className="field" /></Field>
      <Field id="phone" label={quote ? "Phone number" : "Phone number (optional)"} errors={errors.phone}><input id="phone" name="phone" type="tel" autoComplete="tel" className="field" /></Field>
      <Field id="country" label={quote ? "Country" : "Country (optional)"} errors={errors.country}><input id="country" name="country" autoComplete="country-name" className="field" /></Field>
      {quote && (
        <>
          <Field id="quantity" label="Required quantity" errors={errors.quantity}><input id="quantity" name="quantity" inputMode="numeric" defaultValue="1" className="field" /></Field>
          <Field id="product" label="Product name" errors={errors.product}><input id="product" name="product" defaultValue={initial.product ?? ""} className="field" /></Field>
          <Field id="partNumber" label="Part number / MPN" errors={errors.partNumber}><input id="partNumber" name="partNumber" defaultValue={initial.part ?? ""} className="field mono" /></Field>
          <input type="hidden" name="brand" value={initial.brand ?? ""} />
        </>
      )}
      <Field id="message" label={quote ? "Equipment, condition and documentation needed" : "How can we help?"} wide errors={errors.message}>
        <textarea id="message" name="message" rows={5} className="field" placeholder={quote ? "Engine or aircraft model, stage or drawing reference, condition required, release documents, need-by date" : ""} />
      </Field>
      <div className="sm:col-span-2 flex flex-wrap items-center gap-4">
        <button className="btn btn-primary">Continue in Gmail</button>
        <p id="form-status" role="alert" className="text-sm text-red-700">{status}</p>
      </div>
    </form>
  );
}