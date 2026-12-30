"use client";

import { useId, useRef } from "react";
import { useReveal } from "@/lib/useReveal";
import { CONTACT } from "@/content/homepage";
import { Places } from "@/components/ui/Places";
import { CatalogueForm, EnquiryForm } from "@/components/enquiry/EnquiryForm";

/** How to reach Aronix, the project form and the catalogue form: the page's close. The map is on the About page. */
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

            <dl className="c-details pre" data-reveal>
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

            <Places />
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
