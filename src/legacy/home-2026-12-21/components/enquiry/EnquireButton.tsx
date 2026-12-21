"use client";

import type { ReactNode } from "react";
import { openEnquiry, type EnquiryPrefill } from "@/legacy/home-2026-12-21/lib/enquire";

/** A button that opens the enquiry popup; usable from server components. */
export function EnquireButton({
  prefill,
  className,
  children,
}: {
  prefill?: EnquiryPrefill;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button type="button" className={className} data-enquire onClick={() => openEnquiry(prefill)}>
      {children}
    </button>
  );
}
