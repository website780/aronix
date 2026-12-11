import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Montserrat } from "next/font/google";
import "lenis/dist/lenis.css";
import "./old.css";
import { SmoothScroll } from "@/legacy/home-old/components/providers/SmoothScroll";
import { LampVars } from "@/legacy/home-old/components/providers/LampVars";
import { Stage } from "@/legacy/home-old/components/canvas/Stage";
import { Header } from "@/legacy/home-old/components/layout/Header";

/**
 * Frozen copy of the homepage as it stood on 2026-12-09 (chapters 01–06), kept
 * viewable at /home-old. It has its own root layout, stylesheet and component
 * copies in src/legacy/home-old, so changes to the live site never reach it.
 * Delete this folder, src/legacy/home-old and the (old) route group to remove it.
 */
const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["200", "300", "400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Aronix — homepage, previous version",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#0b0a09",
};

export default function OldRootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={`${montserrat.variable} antialiased`}>
      <body>
        <SmoothScroll />
        <LampVars />
        <Stage />
        <Header />
        {children}
      </body>
    </html>
  );
}
