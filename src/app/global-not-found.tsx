import type { Metadata } from "next";
import Link from "next/link";
import { Montserrat } from "next/font/google";
import "./(site)/globals.css";

const montserrat = Montserrat({ variable: "--font-montserrat", subsets: ["latin"], weight: ["300", "400"], display: "swap" });

export const metadata: Metadata = {
  title: "Page not found — Aronix",
};

export default function GlobalNotFound() {
  return (
    <html lang="en" className={`${montserrat.variable} antialiased`}>
      <body>
        <main className="grid min-h-svh place-items-center px-6 text-center">
          <div>
            <p className="eyebrow">404</p>
            <h1 className="display mt-5 text-[clamp(2rem,4vw,3.2rem)]">This page is off.</h1>
            <p className="mt-4 text-[15px] text-white/60">The address may have changed while the new site is being built.</p>
            <Link href="/" className="mt-8 inline-block border-b border-bone/40 pb-1 text-[14px] tracking-wide">
              Back to the homepage
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
