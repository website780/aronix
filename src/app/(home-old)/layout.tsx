import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Montserrat } from "next/font/google";
import "lenis/dist/lenis.css";
import "@/legacy/home-old/home-old.css";
import { SmoothScroll } from "@/legacy/home-old/components/providers/SmoothScroll";
import { LampVars } from "@/legacy/home-old/components/providers/LampVars";
import { Stage } from "@/legacy/home-old/components/canvas/Stage";
import { Header } from "@/legacy/home-old/components/layout/Header";
import { HeaderTone } from "@/legacy/home-old/components/layout/HeaderTone";

// Montserrat — the catalogues' typeface, for continuity between print and web. Loaded
// as the variable font: the brand book uses Thin, Light and Regular (see --w-thin on).
const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  display: "swap",
});

/** Root layout for the frozen homepage at /home-old (see its page.tsx). */
export const metadata: Metadata = {
  title: "Aronix — homepage as of 23 Dec 2026",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#37030c",
};

export default function HomeOldLayout({ children }: Readonly<{ children: ReactNode }>) {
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
