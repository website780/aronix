import { Logo } from "@/legacy/home-2026-12-09/components/brand/Logo";

export function Footer() {
  return (
    <footer className="relative z-10 border-t border-line bg-ink px-5 py-14 md:px-10">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-8 md:flex-row md:items-end md:justify-between">
        <div>
          <Logo className="h-5 w-auto text-bone" />
          <p className="mt-5 max-w-xs text-[13px] font-light leading-relaxed text-bone/50">
            Architectural lighting, designed and made in Mumbai since 2014.
          </p>
        </div>
        <p className="text-[11px] uppercase tracking-[0.28em] text-bone/35">
          Prototype · stock photography from Pexels
        </p>
      </div>
    </footer>
  );
}
