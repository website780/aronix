"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useReveal } from "@/lib/useReveal";
import { CATALOGUES, CONTACT, PROJECT_TYPES, ROLES } from "@/content/homepage";

type CatId = (typeof CATALOGUES)[number]["id"];

/**
 * Catalogues and enquiry, the page's close. There is no form backend yet, so
 * sending opens the visitor's email app with the enquiry written out to
 * Aronix; swap `send` for a server action once one exists.
 */
export function Contact() {
  const root = useRef<HTMLElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [cats, setCats] = useState<Record<CatId, boolean>>({ indoor: false, outdoor: false });
  const [sent, setSent] = useState(false);
  useReveal(root);

  // the configurator in Made to measure hands over its choices for the message
  useEffect(() => {
    const onEnquire = (e: Event) => {
      const message = (e as CustomEvent<{ message?: string }>).detail?.message;
      const f = form.current;
      if (!f || !message) return;
      const box = f.querySelector<HTMLTextAreaElement>("textarea[name=message]");
      if (box) box.value = message;
      // once the scroll has arrived, start them on their name
      window.setTimeout(() => f.querySelector<HTMLInputElement>("input[name=name]")?.focus({ preventScroll: true }), 1600);
    };
    window.addEventListener("aronix:enquire", onEnquire);
    return () => window.removeEventListener("aronix:enquire", onEnquire);
  }, []);

  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const v = (k: string) => String(d.get(k) ?? "").trim();
    const wanted = CATALOGUES.filter((c) => cats[c.id]).map((c) => c.name);
    const head = [
      `Name: ${v("name")}`,
      v("company") && `Company: ${v("company")}`,
      `Role: ${v("role")}`,
      `Email: ${v("email")}`,
      v("phone") && `Phone: ${v("phone")}`,
      `Project: ${v("type")}${v("city") ? `, ${v("city")}` : ""}`,
      wanted.length > 0 && `Catalogues: ${wanted.join(", ")}`,
    ].filter(Boolean);
    const body = [head.join("\n"), v("message")].filter(Boolean).join("\n\n");
    const subject = `Project enquiry: ${v("type")}${v("company") ? `, ${v("company")}` : ""}`;
    window.location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  return (
    <section ref={root} id="contact" aria-labelledby="contact-title" className="contact surface-brand">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <div className="c-grid">
          <div className="c-side">
            <h2 id="contact-title" className="c-title">
              <span className="ln"><span>Start a project</span></span>
              <span className="ln"><span>with Aronix.</span></span>
            </h2>
            <p className="c-lede pre" data-reveal>
              Tell us about the space and what it needs. Ask for either catalogue while you’re here.
            </p>

            <dl className="c-details pre" data-reveal>
              <div>
                <dt>Customer care</dt>
                <dd>
                  <a href={CONTACT.phoneHref}>{CONTACT.phone}</a>
                </dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>
                  <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
                </dd>
              </div>
              <div>
                <dt>Studio</dt>
                <dd>
                  {CONTACT.address.map((l) => (
                    <span key={l} className="block">
                      {l}
                    </span>
                  ))}
                </dd>
              </div>
            </dl>
          </div>

          <form ref={form} className="c-form pre" data-reveal onSubmit={send} aria-labelledby="contact-title">
            <div className="c-row">
              <Field label="Name" name="name" required autoComplete="name" />
              <Field label="Company or practice" name="company" autoComplete="organization" />
            </div>
            <div className="c-row">
              <Field label="Email" name="email" type="email" required autoComplete="email" />
              <Field label="Phone" name="phone" type="tel" autoComplete="tel" />
            </div>
            <div className="c-row">
              <Select label="You are" name="role" options={ROLES} />
              <Select label="Project type" name="type" options={PROJECT_TYPES} />
            </div>
            <Field label="City" name="city" autoComplete="address-level2" />
            <label className="c-field">
              <span className="c-label">About the project</span>
              <textarea name="message" rows={4} className="c-input c-textarea" placeholder="Spaces, timeline, the luminaires you have in mind" />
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
        </div>
      </div>
    </section>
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

function Select({ label, name, options }: { label: string; name: string; options: readonly string[] }) {
  return (
    <label className="c-field">
      <span className="c-label">{label}</span>
      <select name={name} className="c-input c-select" defaultValue={options[0]}>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}
