"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CONTACT } from "@/content/homepage";
import { ENQUIRE_EVENT, type EnquiryPrefill } from "@/lib/enquire";
import { holdPage, releasePage } from "@/lib/scroll";
import { CatalogueForm, EnquiryForm } from "./EnquiryForm";

/**
 * The enquiry popup every Enquire button opens (see openEnquiry). The oxblood
 * side says what the enquiry is about; the white side is the same form as the
 * Contact section, pre-filled with what the visitor was looking at. A catalogue
 * button opens the short catalogue form instead.
 */
export function EnquiryModal() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [prefill, setPrefill] = useState<EnquiryPrefill>({});
  // a new key per opening, so the form starts fresh with the new prefill
  const [round, setRound] = useState(0);
  const closing = useRef(false);

  useEffect(() => {
    const onEnquire = (e: Event) => {
      const d = dialog.current;
      if (!d) return;
      setPrefill((e as CustomEvent<EnquiryPrefill>).detail ?? {});
      setRound((r) => r + 1);
      if (!d.open) {
        holdPage();
        d.showModal();
      }
      d.classList.remove("is-closing");
    };
    window.addEventListener(ENQUIRE_EVENT, onEnquire);
    return () => window.removeEventListener(ENQUIRE_EVENT, onEnquire);
  }, []);

  // start them on the first field once the new form is in
  useEffect(() => {
    if (round === 0) return;
    const id = window.setTimeout(() => dialog.current?.querySelector<HTMLInputElement>(".c-form input.c-input")?.focus({ preventScroll: true }), 60);
    return () => window.clearTimeout(id);
  }, [round]);

  const close = useCallback(() => {
    const d = dialog.current;
    if (!d || !d.open || closing.current) return;
    closing.current = true;
    d.classList.add("is-closing");
    window.setTimeout(() => {
      closing.current = false;
      d.classList.remove("is-closing");
      d.close();
    }, 260);
  }, []);

  const { topic } = prefill;
  const catalogue = Boolean(prefill.catalogues?.length);

  return (
    <dialog
      ref={dialog}
      className={catalogue ? "eq eq--short" : "eq"}
      aria-labelledby="eq-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      // the spec sheet may still be open underneath and keeps the page held
      onClose={releasePage}
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <div className="eq__panel">
        <button type="button" className="eq__close" onClick={close} aria-label="Close enquiry">
          <svg viewBox="0 0 16 16" aria-hidden>
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        </button>

        <aside className="eq__side surface-brand">
          <p className="eq__eyebrow">{catalogue ? "Catalogue" : "Enquiry"}</p>
          <h2 id="eq-title" className="eq__title">
            {catalogue ? "Request a catalogue." : "Start a project with Aronix."}
          </h2>
          {catalogue ? (
            <p className="eq__lede">Landscape covers outdoor lighting, Architecture covers indoor.</p>
          ) : topic ? (
            <p className="eq__topic">
              <span>About</span>
              {topic}
            </p>
          ) : (
            <p className="eq__lede">Tell us about the space and what it needs.</p>
          )}
          <dl className="eq__contact">
            <div>
              <dt>Phone</dt>
              {CONTACT.phones.map((p) => (
                <dd key={p.href}>
                  <a href={p.href}>{p.label}</a>
                </dd>
              ))}
            </div>
            <div>
              <dt>Email</dt>
              {CONTACT.emails.map((e) => (
                <dd key={e}>
                  <a href={`mailto:${e}`}>{e}</a>
                </dd>
              ))}
            </div>
          </dl>
          {/* names and map links only: the full addresses are in the page's contact
              section. On a low screen they give way to the form (globals.css) */}
          {catalogue ? null : (
            <ul className="eq__places">
              {CONTACT.places.map((p) => (
                <li key={p.name}>
                  <p>{p.name}</p>
                  <a href={p.link} target="_blank" rel="noopener noreferrer" aria-label={`View on Google Maps: ${p.name}`}>
                    View on Google Maps
                  </a>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <div className="eq__main surface-white" data-lenis-prevent>
          {catalogue ? (
            <CatalogueForm key={round} prefill={prefill} labelledBy="eq-title" className="eq__form" />
          ) : (
            <EnquiryForm key={round} prefill={prefill} labelledBy="eq-title" className="eq__form" />
          )}
        </div>
      </div>
    </dialog>
  );
}
