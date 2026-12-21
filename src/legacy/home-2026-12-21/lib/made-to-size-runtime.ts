/**
 * Bridge between the "Made to size" section's DOM controls and its 3D rig.
 * The UI writes here; the frame loop reads it (no React renders in between).
 */
export const madeRuntime = {
  /** the section's own switch-on, 0..1, eased by GSAP when it arrives */
  on: 0,
  shape: "ring" as "rectangle" | "curve" | "ring" | "honeycomb",
  /** Donut diameter in mm */
  diameter: 1800,
  pointer: { x: 0, y: 0, inside: false },
};
