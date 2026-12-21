import type { Mounting } from "@/legacy/home-2026-12-21/content/catalogue";

/**
 * Section-view pictograms for the mounting filter: the ceiling (or ground),
 * the fitting, and its light. The light (.f-ico__beam) is drawn faintly and
 * lights up when the filter is chosen.
 */
export function MountIcon({ id }: { id: Mounting | "all" }) {
  return (
    <svg viewBox="0 0 44 32" className="f-ico" aria-hidden>
      {id === "all" && (
        <>
          <rect x="11" y="5" width="9" height="9" rx="1.5" className="f-ico__line" />
          <rect x="24" y="5" width="9" height="9" rx="1.5" className="f-ico__line" />
          <rect x="11" y="18" width="9" height="9" rx="1.5" className="f-ico__line" />
          <rect x="24" y="18" width="9" height="9" rx="1.5" className="f-ico__beam f-ico__fill" />
        </>
      )}
      {id === "recessed" && (
        <>
          <polygon points="18,8 26,8 33,30 11,30" className="f-ico__beam" />
          <path d="M2 8H17M27 8H42" className="f-ico__line" />
          <path d="M17 8V3H27V8" className="f-ico__line" />
          <path d="M16 8H28" className="f-ico__line f-ico__trim" />
        </>
      )}
      {id === "surface" && (
        <>
          <polygon points="18,14 26,14 32,30 12,30" className="f-ico__beam" />
          <path d="M2 4H42" className="f-ico__line" />
          <rect x="17" y="4" width="10" height="10" rx="1" className="f-ico__line" />
        </>
      )}
      {id === "track" && (
        <>
          <polygon points="13.5,17 19.5,15 35,30 19,30" className="f-ico__beam" />
          <path d="M2 4H42" className="f-ico__line" />
          <rect x="6" y="4" width="32" height="3" rx="0.5" className="f-ico__line" />
          <path d="M15 7V10" className="f-ico__line" />
          <path d="M11.5 11.5L17 9.5L19.5 15L13.5 17Z" className="f-ico__line" />
        </>
      )}
      {id === "linear" && (
        <>
          <polygon points="7,8 37,8 42,30 2,30" className="f-ico__beam f-ico__beam--soft" />
          <path d="M2 4H42" className="f-ico__line" />
          <rect x="7" y="4" width="30" height="4" rx="0.5" className="f-ico__line" />
        </>
      )}
      {id === "decorative" && (
        <>
          <ellipse cx="22" cy="24" rx="15" ry="5.5" className="f-ico__beam f-ico__beam--soft" />
          <path d="M2 4H42M12 4V15M32 4V15" className="f-ico__line" />
          <ellipse cx="22" cy="16" rx="11" ry="3" className="f-ico__line f-ico__trim" />
        </>
      )}
      {id === "outdoor" && (
        <>
          <polygon points="18,11 26,11 37,28 7,28" className="f-ico__beam f-ico__beam--soft" />
          <path d="M2 28H42" className="f-ico__line" />
          <rect x="19.5" y="11" width="5" height="17" className="f-ico__line" />
          <rect x="17.5" y="8" width="9" height="3" rx="0.5" className="f-ico__line" />
        </>
      )}
    </svg>
  );
}
