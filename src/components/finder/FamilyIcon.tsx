/**
 * Section-view pictograms for the range families, drawn like the mounting
 * icons: the ceiling, wall or ground in hairline, the fitting, and its light
 * (.f-ico__beam), which is faint until the tile is chosen.
 */
export function FamilyIcon({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 44 32" className="f-ico" aria-hidden>
      {ICONS[id] ?? ICONS.all}
    </svg>
  );
}

const ICONS: Record<string, React.ReactNode> = {
  all: (
    <>
      <rect x="11" y="5" width="9" height="9" rx="1.5" className="f-ico__line" />
      <rect x="24" y="5" width="9" height="9" rx="1.5" className="f-ico__line" />
      <rect x="11" y="18" width="9" height="9" rx="1.5" className="f-ico__line" />
      <rect x="24" y="18" width="9" height="9" rx="1.5" className="f-ico__beam f-ico__fill" />
    </>
  ),

  // ---- indoor ---------------------------------------------------------------
  "cob-downlights": (
    <>
      <polygon points="18,8 26,8 33,30 11,30" className="f-ico__beam" />
      <path d="M2 8H17M27 8H42" className="f-ico__line" />
      <path d="M17 8V3H27V8" className="f-ico__line" />
      <path d="M16 8H28" className="f-ico__line f-ico__trim" />
    </>
  ),
  "laser-linear": (
    <>
      <polygon points="14.5,8 17.5,8 19,30 13,30" className="f-ico__beam" />
      <polygon points="20.5,8 23.5,8 25,30 19,30" className="f-ico__beam" />
      <polygon points="26.5,8 29.5,8 31,30 25,30" className="f-ico__beam" />
      <path d="M2 8H12M32 8H42" className="f-ico__line" />
      <path d="M12 8V4H32V8" className="f-ico__line" />
      <path d="M12 8H32" className="f-ico__line f-ico__trim" />
    </>
  ),
  "wall-washers": (
    <>
      <polygon points="27,8 33,8 38,10 38,30 31,30" className="f-ico__beam f-ico__beam--soft" />
      <path d="M2 8H38M38 4V30" className="f-ico__line" />
      <path d="M26 8V5H33V8" className="f-ico__line" />
      <path d="M26 8H33" className="f-ico__line f-ico__trim" />
    </>
  ),
  "surface-cylinders": (
    <>
      <polygon points="18,17 26,17 31,30 13,30" className="f-ico__beam" />
      <path d="M2 4H42" className="f-ico__line" />
      <rect x="18" y="4" width="8" height="13" rx="0.5" className="f-ico__line" />
    </>
  ),
  track: (
    <>
      <polygon points="13.5,17 19.5,15 35,30 19,30" className="f-ico__beam" />
      <path d="M2 4H42" className="f-ico__line" />
      <rect x="6" y="4" width="32" height="3" rx="0.5" className="f-ico__line" />
      <path d="M15 7V10" className="f-ico__line" />
      <path d="M11.5 11.5L17 9.5L19.5 15L13.5 17Z" className="f-ico__line" />
    </>
  ),
  magnetic: (
    <>
      <polygon points="12,13 16,13 19,30 9,30" className="f-ico__beam" />
      <polygon points="23,9 37,9 41,30 19,30" className="f-ico__beam f-ico__beam--soft" />
      <path d="M2 7H6M38 7H42" className="f-ico__line" />
      <path d="M6 7V3H38V7Z" className="f-ico__line" />
      <rect x="12" y="7" width="4" height="6" className="f-ico__line" />
      <path d="M23 8.5H37" className="f-ico__line f-ico__trim" />
    </>
  ),
  "strip-neon": (
    <>
      <path d="M4 24C10 8 16 8 22 16S34 24 40 8" className="f-ico__glow" />
      <path d="M4 24C10 8 16 8 22 16S34 24 40 8" className="f-ico__line f-ico__trim" />
    </>
  ),
  profiles: (
    <>
      <polygon points="8,16 36,16 42,30 2,30" className="f-ico__beam f-ico__beam--soft" />
      <path d="M2 4H42M11 4V13M33 4V13" className="f-ico__line" />
      <rect x="8" y="13" width="28" height="3" rx="0.5" className="f-ico__line" />
    </>
  ),

  // ---- outdoor (the ground or a wall) ----------------------------------------
  sera: (
    <>
      <polygon points="12,12 15,12 19,2 12,2" className="f-ico__beam f-ico__beam--soft" />
      <polygon points="12,19 15,19 19,29 12,29" className="f-ico__beam f-ico__beam--soft" />
      <path d="M12 2V29M2 29H42" className="f-ico__line" />
      <rect x="12" y="12" width="4" height="7" rx="0.5" className="f-ico__line" />
    </>
  ),
  varco: (
    <>
      <polygon points="19.5,14 24.5,14 25.5,7 18.5,7" className="f-ico__beam" />
      <polygon points="19.5,19 24.5,19 26,29 18,29" className="f-ico__beam" />
      <path d="M2 29H42" className="f-ico__line" />
      <path d="M6 29V7H38V29" className="f-ico__line" />
      <rect x="19.5" y="14" width="5" height="5" rx="0.5" className="f-ico__line" />
    </>
  ),
  orto: (
    <>
      <polygon points="18,11 26,11 37,28 7,28" className="f-ico__beam f-ico__beam--soft" />
      <path d="M2 28H42" className="f-ico__line" />
      <rect x="19.5" y="11" width="5" height="17" className="f-ico__line" />
      <rect x="17.5" y="8" width="9" height="3" rx="0.5" className="f-ico__line" />
    </>
  ),
  acuta: (
    <>
      <polygon points="12,21 14,24 37,20 37,4" className="f-ico__beam" />
      <path d="M2 28H42M37 2V28" className="f-ico__line" />
      <path d="M10 28V24" className="f-ico__line" />
      <path d="M7 21.5L12 19.5L14 24L9 26Z" className="f-ico__line" />
    </>
  ),
  passo: (
    <>
      <polygon points="19,24 25,24 31,2 13,2" className="f-ico__beam f-ico__beam--soft" />
      <path d="M2 24H18M26 24H42" className="f-ico__line" />
      <path d="M18 24V29H26V24" className="f-ico__line" />
      <path d="M18 24H26" className="f-ico__line f-ico__trim" />
    </>
  ),
  acqua: (
    <>
      <polygon points="5,16 5,21 38,27 38,10" className="f-ico__beam f-ico__beam--soft" />
      <path d="M2 9C6 7 9 7 13 9S20 11 24 9 31 7 35 9 40 11 42 9" className="f-ico__line" />
      <path d="M2 6V29H42V6" className="f-ico__line" />
      <rect x="2" y="16" width="3" height="5" className="f-ico__line" />
    </>
  ),
  urbe: (
    <>
      <polygon points="16,9 28,9 39,28 5,28" className="f-ico__beam f-ico__beam--soft" />
      <path d="M2 28H42M22 28V9" className="f-ico__line" />
      <path d="M15 9H29L27 5H17Z" className="f-ico__line" />
    </>
  ),
};
