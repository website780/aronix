import type { LayoutId, ModuleType } from "@/legacy/home-2026-12-21/content/track";

/**
 * Section-view pictograms for the four modules: ceiling, the 25 mm channel,
 * the module and its light. The light (.t-ico__beam) glows in the lamp colour.
 */
export function ModuleIcon({ type }: { type: ModuleType }) {
  return (
    <svg viewBox="0 0 44 32" className="t-ico" aria-hidden>
      {type === "spot" && (
        <>
          <polygon points="21,17.5 26.5,15 38,30 22,30" className="t-ico__beam" />
          <path d="M16 8V11.5" className="t-ico__line" />
          <path d="M14 13L19.5 10.5L23.5 17.5L18 20Z" className="t-ico__line" />
        </>
      )}
      {type === "laser" && (
        <>
          <polygon points="14,8 17,8 20,30 11,30" className="t-ico__beam" />
          <polygon points="27,8 30,8 33,30 24,30" className="t-ico__beam" />
          <path d="M12 8H32" className="t-ico__line t-ico__trim" />
        </>
      )}
      {type === "linear" && (
        <polygon points="8,8.5 36,8.5 42,30 2,30" className="t-ico__beam t-ico__beam--soft" />
      )}
      {type === "wallwasher" && (
        <>
          <polygon points="19,16 24,16 4,30 4,22" className="t-ico__beam t-ico__beam--soft" />
          <path d="M3 4V30" className="t-ico__line" />
          <rect x="18" y="7" width="7" height="9" rx="0.8" className="t-ico__line" />
        </>
      )}
      <path d="M2 4H42" className="t-ico__line" />
      <path d={type === "wallwasher" ? "M12 4V8H31V4" : "M8 4V8H36V4"} className="t-ico__line" />
      {(type === "linear" || type === "laser") && <path d="M12 8H32" className="t-ico__line t-ico__trim" />}
    </svg>
  );
}

/** Plan-view pictograms for the layouts, drawn to the same proportions. */
export function LayoutIcon({ id }: { id: LayoutId }) {
  return (
    <svg viewBox="0 0 48 30" className="t-ico t-ico--plan" aria-hidden>
      <path d="M2 3H46" className="t-ico__wall" />
      {id === "straight" && <path d="M6 9H42" className="t-ico__track" />}
      {id === "corner" && <path d="M8 9H30A5 5 0 0 1 35 14V26" className="t-ico__track" />}
      {id === "loop" && <rect x="7" y="9" width="34" height="18" rx="5" className="t-ico__track" />}
    </svg>
  );
}
