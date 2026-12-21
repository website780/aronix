import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Montserrat } from "next/font/google";
import "lenis/dist/lenis.css";
import "./snap.css";
import { SmoothScroll } from "@/legacy/home-2026-12-21/components/providers/SmoothScroll";
import { LampVars } from "@/legacy/home-2026-12-21/components/providers/LampVars";
import { Stage } from "@/legacy/home-2026-12-21/components/canvas/Stage";
import { Header } from "@/legacy/home-2026-12-21/components/layout/Header";
import { HeaderTone } from "@/legacy/home-2026-12-21/components/layout/HeaderTone";

// Montserrat — the catalogues' typeface, for continuity between print and web. Loaded
// as the variable font, so text can sit between the stock weights (see --w-text).
const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  display: "swap",
});

/**
 * Root layout for the frozen 2026-12-21 homepage at /home-2026-12-21 (see its page.tsx).
 * It has its own stylesheet copy and component copies, so live changes never reach it.
 */
export const metadata: Metadata = {
  title: "Aronix — homepage as of 21 Dec 2026",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#0b0a09",
};

export default function Snap20261221Layout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={`${montserrat.variable} antialiased`}>
      <body>
        <SmoothScroll />
        <LampVars />
        <Stage />
        <Header />
        {children}
        <HeaderTone />
      </body>
    </html>
  );
}
