"use client";

import { useId, useRef } from "react";
import { useReveal } from "@/lib/useReveal";
import { CONTACT } from "@/content/homepage";
import { CatalogueForm, EnquiryForm } from "@/components/enquiry/EnquiryForm";

/** The showroom, the project form and the catalogue form: the page's close. */
export function Contact() {
  const root = useRef<HTMLElement>(null);
  const id = useId();
  useReveal(root);

  return (
    <section ref={root} id="contact" aria-labelledby="contact-title" className="contact surface-white">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <div className="c-grid">
          <div className="c-side">
            <h2 id="contact-title" className="c-title">
              <span className="ln"><span>Start a project</span></span>
              <span className="ln"><span>with Aronix.</span></span>
            </h2>
            <p className="c-lede pre" data-reveal>
              Tell us about the space and what it needs.
            </p>

            <div className="c-centre pre" data-reveal>
              <h3 className="c-sub">{CONTACT.centre.name}</h3>
              <address>
                {CONTACT.centre.address.map((l) => (
                  <span key={l} className="block">
                    {l}
                  </span>
                ))}
              </address>
              <a href={CONTACT.centre.map} target="_blank" rel="noopener noreferrer" className="link-arrow">
                Get directions on Google Maps
                <svg viewBox="0 0 16 16" aria-hidden>
                  <path d="M3 8h10M9 4l4 4-4 4" />
                </svg>
              </a>
            </div>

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
            </dl>
          </div>

          <div className="c-card pre" data-reveal>
            <h3 id={`${id}-project`} className="c-sub">
              Project enquiry
            </h3>
            <EnquiryForm labelledBy={`${id}-project`} />
            <h3 id={`${id}-catalogue`} className="c-sub c-sub--next">
              Catalogue request
            </h3>
            <CatalogueForm labelledBy={`${id}-catalogue`} quiet />
          </div>
        </div>
      </div>
    </section>
  );
}
