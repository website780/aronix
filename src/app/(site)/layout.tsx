import type { Metadata, Viewport } from "next";
import { Montserrat } from "next/font/google";
import "lenis/dist/lenis.css";
import "./globals.css";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import { LampVars } from "@/components/providers/LampVars";
import { Stage } from "@/components/canvas/Stage";
import { Header } from "@/components/layout/Header";
import { HeaderTone } from "@/components/layout/HeaderTone";

// Montserrat — the catalogues' typeface, for continuity between print and web. Loaded
// as the variable font, so text can sit between the stock weights (see --w-text).
const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Aronix — Architectural lighting, made in Mumbai",
  description:
    "Architectural LED luminaires — COBs, linear, magnetic track, decorative and outdoor — designed and made in Mumbai.",
};

export const viewport: Viewport = {
  themeColor: "#0b0a09",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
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
