import type { Metadata, Viewport } from "next";
import { Montserrat } from "next/font/google";
import "lenis/dist/lenis.css";
import "./globals.css";
import "./pages.css";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import { LampVars } from "@/components/providers/LampVars";
import { Stage } from "@/components/canvas/Stage";
import { Header } from "@/components/layout/Header";
import { HeaderTone } from "@/components/layout/HeaderTone";

// Montserrat — the catalogues' typeface, for continuity between print and web. Loaded
// as the variable font: the brand book uses Thin, Light and Regular (see --w-thin on).
const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  // italics: one word in some headlines (the client's approved preview)
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Aronix — Architectural lighting, made in Mumbai",
  description:
    "Architectural LED luminaires — COBs, linear, magnetic track, decorative and outdoor — designed and made in Mumbai.",
};

export const viewport: Viewport = {
  themeColor: "#37030c",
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
