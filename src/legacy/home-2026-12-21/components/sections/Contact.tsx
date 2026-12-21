"use client";

import { useRef } from "react";
import { useReveal } from "@/legacy/home-2026-12-21/lib/useReveal";
import { CONTACT } from "@/legacy/home-2026-12-21/content/homepage";
import { EnquiryForm } from "@/legacy/home-2026-12-21/components/enquiry/EnquiryForm";

/** Catalogues and enquiry, the page's close. */
export function Contact() {
  const root = useRef<HTMLElement>(null);
  useReveal(root);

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

          <EnquiryForm className="pre" labelledBy="contact-title" reveal />
        </div>
      </div>
    </section>
  );
}
