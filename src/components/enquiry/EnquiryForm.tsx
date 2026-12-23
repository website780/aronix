"use client";

import { useId } from "react";
import { CATALOGUES, PROJECT_TYPES } from "@/content/homepage";
import type { EnquiryPrefill } from "@/lib/enquire";

/*
 * The two short forms of the client's brief (2026-12-22, p. 6), shared by the
 * Contact section and the enquiry popup. Neither is connected yet: submitting
 * does nothing, keeps what was typed and shows no message, because nothing has
 * been sent. Connect both before the site goes live.
 */

/** A project: name, email or phone, project type and a brief. */
export function EnquiryForm({ prefill = {}, className = "", labelledBy }: { prefill?: EnquiryPrefill; className?: string; labelledBy?: string }) {
  // a specification written out in lines shows whole
  const lines = prefill.message?.split("\n").length ?? 0;

  return (
    <form className={`c-form ${className}`} onSubmit={(e) => e.preventDefault()} aria-labelledby={labelledBy}>
      {prefill.topic ? <input type="hidden" name="topic" value={prefill.topic} /> : null}
      <div className="c-row">
        <Field label="Name" name="name" autoComplete="name" />
        <Field label="Email or phone" name="contact" autoComplete="email" />
      </div>
      <label className="c-field">
        <span className="c-label">Project type</span>
        <select name="type" required className="c-input c-select" defaultValue={prefill.type ?? ""}>
          <option value="" disabled>
            Select project type
          </option>
          {PROJECT_TYPES.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </label>
      <label className="c-field">
        <span className="c-label">Brief about your project</span>
        <textarea
          name="message"
          rows={Math.max(3, lines)}
          className="c-input c-textarea"
          placeholder="Spaces, timeline, the luminaires you have in mind"
          defaultValue={prefill.message}
        />
      </label>
      <button type="submit" className="btn-lamp c-send">
        Send enquiry
        <Arrow />
      </button>
    </form>
  );
}

/** A catalogue: an email and which one. */
export function CatalogueForm({
  prefill = {},
  className = "",
  labelledBy,
  quiet = false,
}: {
  prefill?: EnquiryPrefill;
  className?: string;
  labelledBy?: string;
  /** under the project form, where "Send enquiry" is the main button */
  quiet?: boolean;
}) {
  const legend = useId();
  return (
    <form className={`c-form ${className}`} onSubmit={(e) => e.preventDefault()} aria-labelledby={labelledBy}>
      {prefill.topic ? <input type="hidden" name="topic" value={prefill.topic} /> : null}
      <div className="c-row">
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <div role="group" aria-labelledby={legend} className="c-field">
          <span id={legend} className="c-label">
            Catalogue
          </span>
          <div className="c-checks">
            {CATALOGUES.map((c) => (
              <label key={c.id} className="c-check">
                <input type="checkbox" name="catalogues" value={c.id} defaultChecked={prefill.catalogues?.includes(c.id)} />
                <span>{c.name}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
      <button type="submit" className={quiet ? "link-arrow c-send" : "btn-lamp c-send"}>
        Request catalogue
        <Arrow />
      </button>
    </form>
  );
}

function Field({ label, name, type = "text", autoComplete }: { label: string; name: string; type?: string; autoComplete?: string }) {
  return (
    <label className="c-field">
      <span className="c-label">{label}</span>
      <input name={name} type={type} required autoComplete={autoComplete} className="c-input" />
    </label>
  );
}

function Arrow() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}
