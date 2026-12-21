"use client";

import { useState, type FormEvent } from "react";
import { CATALOGUES, CONTACT, PROJECT_TYPES, ROLES } from "@/legacy/home-2026-12-21/content/homepage";
import type { CatId, EnquiryPrefill } from "@/legacy/home-2026-12-21/lib/enquire";

/**
 * The enquiry form, shared by the Contact section and the enquiry popup. There
 * is no form backend yet, so sending opens the visitor's email app with the
 * enquiry written out to Aronix; swap `send` for a server action once one exists.
 */
export function EnquiryForm({
  prefill = {},
  className = "",
  labelledBy,
  compact = false,
  reveal = false,
}: {
  prefill?: EnquiryPrefill;
  className?: string;
  labelledBy?: string;
  compact?: boolean;
  /** fades in with the section (useReveal) */
  reveal?: boolean;
}) {
  const [cats, setCats] = useState<Record<CatId, boolean>>({
    indoor: prefill.catalogues?.includes("indoor") ?? false,
    outdoor: prefill.catalogues?.includes("outdoor") ?? false,
  });
  const [sent, setSent] = useState(false);

  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const v = (k: string) => String(d.get(k) ?? "").trim();
    const wanted = CATALOGUES.filter((c) => cats[c.id]).map((c) => c.name);
    const head = [
      prefill.topic && `About: ${prefill.topic}`,
      `Name: ${v("name")}`,
      v("company") && `Company: ${v("company")}`,
      `Role: ${v("role")}`,
      `Email: ${v("email")}`,
      v("phone") && `Phone: ${v("phone")}`,
      `Project: ${v("type")}${v("city") ? `, ${v("city")}` : ""}`,
      wanted.length > 0 && `Catalogues: ${wanted.join(", ")}`,
    ].filter(Boolean);
    const body = [head.join("\n"), v("message")].filter(Boolean).join("\n\n");
    const subject = prefill.topic
      ? `Project enquiry: ${prefill.topic}`
      : `Project enquiry: ${v("type")}${v("company") ? `, ${v("company")}` : ""}`;
    window.location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  return (
    <form className={`c-form ${className}`} onSubmit={send} aria-labelledby={labelledBy} data-reveal={reveal || undefined}>
      <div className="c-row">
        <Field label="Name" name="name" required autoComplete="name" />
        <Field label="Company or practice" name="company" autoComplete="organization" />
      </div>
      <div className="c-row">
        <Field label="Email" name="email" type="email" required autoComplete="email" />
        <Field label="Phone" name="phone" type="tel" autoComplete="tel" />
      </div>
      <div className={compact ? "c-row c-row--3" : "c-row"}>
        <Select label="You are" name="role" options={ROLES} />
        <Select label="Project type" name="type" options={PROJECT_TYPES} defaultValue={prefill.type} />
        {compact ? <Field label="City" name="city" autoComplete="address-level2" /> : null}
      </div>
      {compact ? null : <Field label="City" name="city" autoComplete="address-level2" />}
      <label className="c-field">
        <span className="c-label">About the project</span>
        <textarea
          name="message"
          rows={compact && !prefill.message ? 3 : 6}
          className="c-input c-textarea"
          placeholder="Spaces, timeline, the luminaires you have in mind"
          defaultValue={prefill.message}
        />
      </label>

      <fieldset className="c-fieldset">
        <legend className="c-label">Send me the catalogues</legend>
        <div className="c-checks">
          {CATALOGUES.map((c) => (
            <label key={c.id} className="c-check">
              <input type="checkbox" checked={cats[c.id]} onChange={(e) => setCats((s) => ({ ...s, [c.id]: e.target.checked }))} />
              <span>{c.name}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="c-send">
        <button type="submit" className="btn-lamp">
          Send enquiry
          <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
            <path d="M3 8h10M9 4l4 4-4 4" />
          </svg>
        </button>
        <p className="c-note" role="status">
          {sent ? (
            <>
              Your email app should open with the enquiry written out. If it doesn’t, write to{" "}
              <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>.
            </>
          ) : (
            "Sends from your own email app."
          )}
        </p>
      </div>
    </form>
  );
}

function Field({ label, name, type = "text", required, autoComplete }: { label: string; name: string; type?: string; required?: boolean; autoComplete?: string }) {
  return (
    <label className="c-field">
      <span className="c-label">
        {label}
        {required ? null : <span className="c-opt"> (optional)</span>}
      </span>
      <input name={name} type={type} required={required} autoComplete={autoComplete} className="c-input" />
    </label>
  );
}

function Select({ label, name, options, defaultValue }: { label: string; name: string; options: readonly string[]; defaultValue?: string }) {
  return (
    <label className="c-field">
      <span className="c-label">{label}</span>
      <select name={name} className="c-input c-select" defaultValue={defaultValue ?? options[0]}>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}
