"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CONTACT } from "@/legacy/home-2026-12-21/content/homepage";
import { ENQUIRE_EVENT, type EnquiryPrefill } from "@/legacy/home-2026-12-21/lib/enquire";
import { getLenis } from "@/legacy/home-2026-12-21/lib/scroll";
import { EnquiryForm } from "./EnquiryForm";

/**
 * The enquiry popup every Enquire button opens (see openEnquiry). The oxblood
 * side says what the enquiry is about; the white side is the same form as the
 * Contact section, pre-filled with what the visitor was looking at.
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
        d.showModal();
        getLenis()?.stop();
      }
      d.classList.remove("is-closing");
    };
    window.addEventListener(ENQUIRE_EVENT, onEnquire);
    return () => window.removeEventListener(ENQUIRE_EVENT, onEnquire);
  }, []);

  // start them on their name once the new form is in
  useEffect(() => {
    if (round === 0) return;
    const id = window.setTimeout(() => dialog.current?.querySelector<HTMLInputElement>("input[name=name]")?.focus({ preventScroll: true }), 60);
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

  return (
    <dialog
      ref={dialog}
      className="eq"
      aria-labelledby="eq-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClose={() => {
        // the spec sheet may still be open underneath and keeps the page held
        if (!document.querySelector("dialog[open]")) getLenis()?.start();
      }}
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <div className="eq__panel">
        <button type="button" className="eq__close" onClick={close} aria-label="Close enquiry">
          <svg viewBox="0 0 16 16" aria-hidden>
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        </button>

        <aside className="eq__side surface-brand">
          <p className="eq__eyebrow">Enquiry</p>
          <h2 id="eq-title" className="eq__title">
            Start a project with Aronix.
          </h2>
          {topic ? (
            <p className="eq__topic">
              <span>About</span>
              {topic}
            </p>
          ) : (
            <p className="eq__lede">Tell us about the space and what it needs. Ask for either catalogue while you’re here.</p>
          )}
          <dl className="eq__contact">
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
          </dl>
        </aside>

        <div className="eq__main surface-white" data-lenis-prevent>
          <EnquiryForm key={round} prefill={prefill} labelledBy="eq-title" className="eq__form" compact />
        </div>
      </div>
    </dialog>
  );
}
