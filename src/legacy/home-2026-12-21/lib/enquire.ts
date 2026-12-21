import type { CATALOGUES, PROJECT_TYPES } from "@/legacy/home-2026-12-21/content/homepage";

export type CatId = (typeof CATALOGUES)[number]["id"];
export type ProjectType = (typeof PROJECT_TYPES)[number];

/** What an enquire button already knows: the product, scheme or space it sits next to. */
export type EnquiryPrefill = {
  /** shown at the top of the popup and used in the email subject */
  topic?: string;
  /** written into "About the project" */
  message?: string;
  type?: ProjectType;
  catalogues?: CatId[];
};

export const ENQUIRE_EVENT = "aronix:enquire";

/** Opens the enquiry popup (EnquiryModal) from anywhere on the page. */
export function openEnquiry(prefill: EnquiryPrefill = {}) {
  window.dispatchEvent(new CustomEvent<EnquiryPrefill>(ENQUIRE_EVENT, { detail: prefill }));
}
